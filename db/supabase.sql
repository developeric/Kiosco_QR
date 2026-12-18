-- Le avisa a psql que este archivo está en UTF-8 (en Windows, si no, las tildes se rompen).
SET client_encoding = 'UTF8';

-- =====================================================================
--  Base de datos del sistema para kioscos (PostgreSQL)
--  VERSIÓN PARA SUPABASE (base nueva y vacía): pegalo en SQL Editor y ejecutá (Run) UNA SOLA VEZ.
--
--  Es igual a schema.sql pero sin los DROP (no borra nada) y con RLS activado.
--  Se genera a partir de schema.sql: si cambiás uno, actualizá el otro.
-- =====================================================================



-- ---------------------------------------------------------------------
-- Función de trigger: pone la fecha de "última modificación" en cada UPDATE.
-- La usa la copia a la nube para saber qué filas cambiaron desde la última vez.
-- Un TRIGGER es código que Postgres ejecuta solo cuando pasa algo (acá: antes de un UPDATE).
-- ---------------------------------------------------------------------
CREATE FUNCTION fn_actualizado_en() RETURNS trigger AS $$
BEGIN
  NEW.actualizado_en = now();   -- NEW = la fila con los valores nuevos
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ---------------------------------------------------------------------
-- USUARIOS: el dueño (uno solo) y los empleados
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  -- GENERATED ALWAYS AS IDENTITY: Postgres genera el id solo (1, 2, 3...).
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre             VARCHAR(40)  NOT NULL,
  rol                VARCHAR(10)  NOT NULL CHECK (rol IN ('dueno', 'empleado')),
  -- Nunca se guarda el PIN tal cual: se guarda el hash de bcrypt.
  pin_hash           VARCHAR(100) NOT NULL,
  activo             BOOLEAN      NOT NULL DEFAULT TRUE,
  -- Bloqueo por PIN incorrecto: cada 5 fallos sube el nivel (30 s, 1 min, 5 min, 10 min).
  intentos_fallidos  INTEGER      NOT NULL DEFAULT 0,
  nivel_bloqueo      INTEGER      NOT NULL DEFAULT 0,
  bloqueado_hasta    TIMESTAMPTZ,
  -- La sesión no vence sola. Si se cambia el PIN o se da de baja al usuario, este número
  -- sube y todas sus sesiones abiertas dejan de servir (el token guarda el número viejo).
  version_sesion     INTEGER      NOT NULL DEFAULT 1,
  creado_en          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  actualizado_en     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- Solo puede haber UN dueño activo (índice parcial: cuenta solo las filas del WHERE).
CREATE UNIQUE INDEX uq_un_solo_dueno ON usuarios (rol) WHERE rol = 'dueno' AND activo;
-- No puede haber dos usuarios activos con el mismo nombre (sin importar mayúsculas).
CREATE UNIQUE INDEX uq_usuario_nombre ON usuarios (lower(nombre)) WHERE activo;


-- ---------------------------------------------------------------------
-- CATEGORÍAS: bebidas, golosinas, cigarrillos... (sirven para aumentos masivos)
-- ---------------------------------------------------------------------
CREATE TABLE categorias (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre          VARCHAR(50) NOT NULL UNIQUE,
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- CLIENTES: para las ventas fiadas (cuenta corriente)
-- La deuda NO se guarda: se calcula = fiado de ventas no anuladas - pagos.
-- ---------------------------------------------------------------------
CREATE TABLE clientes (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre          VARCHAR(80) NOT NULL,
  telefono        VARCHAR(30),
  activo          BOOLEAN     NOT NULL DEFAULT TRUE,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_cliente_nombre ON clientes (lower(nombre)) WHERE activo;


-- ---------------------------------------------------------------------
-- PRODUCTOS
-- ---------------------------------------------------------------------
CREATE TABLE productos (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo         VARCHAR(30) UNIQUE,                -- UNIQUE permite varios NULL (productos sueltos)
  nombre         VARCHAR(120) NOT NULL,
  categoria_id   INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
  -- NUMERIC(12,2): número exacto con 2 decimales. Para plata NUNCA se usa FLOAT.
  precio_compra  NUMERIC(12,2) NOT NULL CHECK (precio_compra >= 0),
  precio_venta   NUMERIC(12,2) NOT NULL CHECK (precio_venta >= 0),
  stock          NUMERIC(12,3) NOT NULL DEFAULT 0,  -- puede quedar negativo (se vendió algo no cargado). Con decimales: kilos
  stock_minimo   NUMERIC(12,3) NOT NULL DEFAULT 0,  -- con decimales si es por kilo
  venta_rapida   BOOLEAN NOT NULL DEFAULT FALSE,
  retornable     BOOLEAN NOT NULL DEFAULT FALSE,    -- bebida con envase: se cobra el envase si el cliente no trae el suyo
  precio_envase  NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (precio_envase >= 0),
  por_kilo       BOOLEAN NOT NULL DEFAULT FALSE,    -- se vende por peso: precio_venta es el precio de 1 kg y la cantidad vendida son los kilos
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- TURNOS: UNA caja = UN turno abierto a la vez (ver índice de abajo).
-- El que llega cuenta la caja y cierra el turno anterior antes de abrir el suyo.
-- ---------------------------------------------------------------------
CREATE TABLE turnos (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id         INTEGER NOT NULL REFERENCES usuarios(id),
  inicio             TIMESTAMPTZ NOT NULL DEFAULT now(),
  fin                TIMESTAMPTZ,                       -- NULL = el turno sigue abierto
  efectivo_inicial   NUMERIC(12,2) NOT NULL DEFAULT 0,
  efectivo_contado   NUMERIC(12,2),                     -- lo que se contó al cerrar (arqueo)
  cerrado_por        INTEGER REFERENCES usuarios(id),   -- puede cerrarlo otro (el que lo releva)
  observaciones      TEXT,
  uuid_cliente       UUID,                              -- ver ventas.uuid_cliente
  cargada_offline    BOOLEAN NOT NULL DEFAULT FALSE,
  actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Truco: un índice único sobre una expresión que siempre vale lo mismo ("fin IS NULL" = true)
-- y solo para las filas abiertas => como mucho puede haber UNA fila abierta en toda la tabla.
CREATE UNIQUE INDEX uq_un_turno_abierto ON turnos ((fin IS NULL)) WHERE fin IS NULL;


-- ---------------------------------------------------------------------
-- VENTAS: la cabecera de cada venta, con cuánto se pagó de cada forma
-- ---------------------------------------------------------------------
CREATE TABLE ventas (
  id                   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  turno_id             INTEGER NOT NULL REFERENCES turnos(id),
  usuario_id           INTEGER NOT NULL REFERENCES usuarios(id),
  fecha                TIMESTAMPTZ NOT NULL DEFAULT now(),
  total                NUMERIC(12,2) NOT NULL CHECK (total >= 0),
  -- Resumen para mostrar: efectivo, transferencia, mixto (las dos) o fiado (hay parte fiada)
  medio_pago           VARCHAR(15) NOT NULL CHECK (medio_pago IN ('efectivo', 'transferencia', 'mixto', 'fiado')),
  monto_efectivo       NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monto_efectivo >= 0),
  monto_transferencia  NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monto_transferencia >= 0),
  monto_fiado          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monto_fiado >= 0),
  cliente_id           INTEGER REFERENCES clientes(id),      -- solo si hay parte fiada
  paga_con             NUMERIC(12,2),                         -- billete que entregó (para el vuelto)
  -- Las ventas no se borran: se anulan, con quién, cuándo y por qué.
  anulada              BOOLEAN NOT NULL DEFAULT FALSE,
  anulada_por          INTEGER REFERENCES usuarios(id),
  anulada_en           TIMESTAMPTZ,
  motivo_anulacion     TEXT,
  -- Turno que estaba abierto cuando se anuló. Si es OTRO turno (ej.: hoy se devuelve una venta
  -- de ayer), la plata devuelta sale de la caja de ese turno y se descuenta en su arqueo.
  anulada_turno_id     INTEGER REFERENCES turnos(id),
  -- Identificador que pone el dispositivo antes de enviar la venta: evita guardarla dos veces si el pedido se repite.
  uuid_cliente         UUID,
  cargada_offline      BOOLEAN NOT NULL DEFAULT FALSE,        -- se hizo sin conexión y se subió después
  actualizado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Las tres partes tienen que sumar exactamente el total
  CONSTRAINT ck_partes_suman_total CHECK (monto_efectivo + monto_transferencia + monto_fiado = total),
  -- Si hay parte fiada, tiene que haber un cliente
  CONSTRAINT ck_fiado_con_cliente CHECK (monto_fiado = 0 OR cliente_id IS NOT NULL)
);


-- ---------------------------------------------------------------------
-- VENTA_ITEMS: el detalle de cada venta (con copia de nombre y precios del momento)
-- ---------------------------------------------------------------------
CREATE TABLE venta_items (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  venta_id        INTEGER NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id     INTEGER NOT NULL REFERENCES productos(id),
  nombre          VARCHAR(120)  NOT NULL,
  cantidad        NUMERIC(12,3) NOT NULL CHECK (cantidad > 0),   -- unidades (o kilos si el producto es por kilo)
  precio_compra   NUMERIC(12,2) NOT NULL,
  precio_venta    NUMERIC(12,2) NOT NULL,                -- lo que se cobró por unidad (incluye el envase si se cobró)
  envase_cobrado  NUMERIC(12,2) NOT NULL DEFAULT 0,      -- la parte de precio_venta que es envase (0 = no corresponde o lo trajo)
  actualizado_en  TIMESTAMPTZ   NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- PAGOS_CLIENTE: cuando un cliente paga (todo o parte) lo que debe.
-- Entra a la caja del turno en el que se cobra.
-- ---------------------------------------------------------------------
CREATE TABLE pagos_cliente (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cliente_id      INTEGER NOT NULL REFERENCES clientes(id),
  turno_id        INTEGER NOT NULL REFERENCES turnos(id),
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  monto           NUMERIC(12,2) NOT NULL CHECK (monto > 0),
  medio_pago      VARCHAR(15) NOT NULL CHECK (medio_pago IN ('efectivo', 'transferencia')),
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- MOVIMIENTOS_CAJA: gastos (pagar al repartidor, comprar pan...) y retiros del dueño. Bajan el efectivo que tiene que haber.
-- ---------------------------------------------------------------------
CREATE TABLE movimientos_caja (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  turno_id        INTEGER NOT NULL REFERENCES turnos(id),
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  tipo            VARCHAR(10) NOT NULL CHECK (tipo IN ('gasto', 'retiro')),   -- gasto = se pagó algo; retiro = el dueño sacó plata
  monto           NUMERIC(12,2) NOT NULL CHECK (monto > 0),                   -- siempre sale EFECTIVO del cajón
  motivo          VARCHAR(100) NOT NULL,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  anulado         BOOLEAN NOT NULL DEFAULT FALSE,                             -- se cargó por error: no cuenta
  anulado_por     INTEGER REFERENCES usuarios(id),
  anulado_en      TIMESTAMPTZ
);
CREATE INDEX idx_movimientos_caja_turno ON movimientos_caja(turno_id);

-- ---------------------------------------------------------------------
-- HISTORIAL_PRECIOS: cada vez que cambia el precio de compra o de venta de un producto (antes y después)
-- ---------------------------------------------------------------------
CREATE TABLE historial_precios (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  producto_id     INTEGER NOT NULL REFERENCES productos(id),
  usuario_id      INTEGER REFERENCES usuarios(id),
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  compra_antes    NUMERIC(12,2) NOT NULL,
  compra_despues  NUMERIC(12,2) NOT NULL,
  venta_antes     NUMERIC(12,2) NOT NULL,
  venta_despues   NUMERIC(12,2) NOT NULL,
  origen          VARCHAR(20) NOT NULL                          -- edicion | precio_rapido | aumento | excel
);
CREATE INDEX idx_historial_precios_fecha ON historial_precios(fecha);
CREATE INDEX idx_historial_precios_producto ON historial_precios(producto_id);

-- ---------------------------------------------------------------------
-- MOVIMIENTOS_STOCK: cada entrada o salida de mercadería y por qué
-- ---------------------------------------------------------------------
CREATE TABLE movimientos_stock (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  producto_id     INTEGER NOT NULL REFERENCES productos(id),
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  tipo            VARCHAR(15) NOT NULL CHECK (tipo IN ('venta', 'compra', 'ajuste', 'anulacion')),
  cantidad        NUMERIC(12,3) NOT NULL,            -- positivo = entra, negativo = sale
  venta_id        INTEGER REFERENCES ventas(id),
  motivo          TEXT,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- AUDITORIA: el log de todo lo que pasa (lo que el dueño mira cuando no está)
-- ---------------------------------------------------------------------
CREATE TABLE auditoria (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id      INTEGER REFERENCES usuarios(id),
  accion          VARCHAR(40) NOT NULL,
  entidad         VARCHAR(30),
  entidad_id      INTEGER,
  detalle         JSONB,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- BACKUPS y SINCRONIZACIONES: registro local (no se copian a la nube)
-- ---------------------------------------------------------------------
CREATE TABLE backups (
  id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha    TIMESTAMPTZ NOT NULL DEFAULT now(),
  archivo  TEXT,
  bytes    BIGINT,
  ok       BOOLEAN NOT NULL,
  mensaje  TEXT
);

CREATE TABLE sincronizaciones (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ok         BOOLEAN NOT NULL,
  filas      INTEGER NOT NULL DEFAULT 0,          -- cuántas filas se copiaron
  hasta      TIMESTAMPTZ,                          -- hasta qué momento quedó copiado
  mensaje    TEXT
);


-- ---------------------------------------------------------------------
-- Triggers de "última modificación" en todas las tablas que se copian a la nube
-- ---------------------------------------------------------------------
CREATE TRIGGER tg_usuarios_act          BEFORE UPDATE ON usuarios          FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_categorias_act        BEFORE UPDATE ON categorias        FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_clientes_act          BEFORE UPDATE ON clientes          FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_productos_act         BEFORE UPDATE ON productos         FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_turnos_act            BEFORE UPDATE ON turnos            FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_ventas_act            BEFORE UPDATE ON ventas            FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_venta_items_act       BEFORE UPDATE ON venta_items       FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_pagos_cliente_act     BEFORE UPDATE ON pagos_cliente     FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_movimientos_act       BEFORE UPDATE ON movimientos_stock FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();
CREATE TRIGGER tg_auditoria_act         BEFORE UPDATE ON auditoria         FOR EACH ROW EXECUTE FUNCTION fn_actualizado_en();


-- ---------------------------------------------------------------------
-- ÍNDICES: hacen que las búsquedas frecuentes sean rápidas
-- ---------------------------------------------------------------------
CREATE INDEX idx_ventas_fecha         ON ventas(fecha);
CREATE INDEX idx_ventas_turno         ON ventas(turno_id);
CREATE INDEX idx_ventas_anulada_turno ON ventas(anulada_turno_id) WHERE anulada_turno_id IS NOT NULL;
CREATE INDEX idx_ventas_cliente       ON ventas(cliente_id) WHERE cliente_id IS NOT NULL;
CREATE INDEX idx_venta_items_venta    ON venta_items(venta_id);
CREATE INDEX idx_venta_items_producto ON venta_items(producto_id);
CREATE INDEX idx_pagos_cliente        ON pagos_cliente(cliente_id);
CREATE INDEX idx_pagos_turno          ON pagos_cliente(turno_id);
CREATE INDEX idx_movimientos_producto ON movimientos_stock(producto_id);
CREATE INDEX idx_auditoria_fecha      ON auditoria(fecha);
-- Para la copia a la nube: buscar rápido "lo que cambió desde..."
CREATE INDEX idx_usuarios_act    ON usuarios(actualizado_en);
CREATE INDEX idx_productos_act   ON productos(actualizado_en);
CREATE INDEX idx_ventas_act      ON ventas(actualizado_en);
CREATE INDEX idx_items_act       ON venta_items(actualizado_en);
CREATE INDEX idx_movimientos_act ON movimientos_stock(actualizado_en);
CREATE INDEX idx_auditoria_act   ON auditoria(actualizado_en);


-- ---------------------------------------------------------------------
-- VISTAS para los reportes del dueño
-- ---------------------------------------------------------------------

-- Ventas y ganancia por día (sin contar las anuladas)
CREATE VIEW v_ventas_por_dia AS
SELECT
  (v.fecha AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS dia,
  COUNT(DISTINCT v.id)                                    AS cantidad_ventas,
  SUM(vi.precio_venta * vi.cantidad)                      AS total_vendido,
  SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
FROM ventas v
JOIN venta_items vi ON vi.venta_id = v.id
WHERE NOT v.anulada
GROUP BY dia
ORDER BY dia DESC;

-- Ranking de productos más vendidos
CREATE VIEW v_mas_vendidos AS
SELECT
  p.id,
  p.nombre,
  SUM(vi.cantidad)                                        AS unidades_vendidas,
  SUM(vi.precio_venta * vi.cantidad)                      AS total_vendido,
  SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
FROM venta_items vi
JOIN ventas v    ON v.id = vi.venta_id
JOIN productos p ON p.id = vi.producto_id
WHERE NOT v.anulada
GROUP BY p.id, p.nombre
ORDER BY unidades_vendidas DESC;

-- Productos con poco stock
CREATE VIEW v_stock_bajo AS
SELECT id, codigo, nombre, stock, stock_minimo
FROM productos
WHERE activo AND stock <= stock_minimo
ORDER BY stock ASC;

-- Saldo de cada cliente: lo que se le fió (ventas no anuladas) menos lo que pagó
CREATE VIEW v_saldo_clientes AS
SELECT
  c.id,
  c.nombre,
  c.telefono,
  c.activo,
  COALESCE((SELECT SUM(v.monto_fiado) FROM ventas v WHERE v.cliente_id = c.id AND NOT v.anulada), 0)
  - COALESCE((SELECT SUM(p.monto) FROM pagos_cliente p WHERE p.cliente_id = c.id), 0) AS saldo,
  (SELECT MAX(f) FROM (
     SELECT MAX(v.fecha) AS f FROM ventas v WHERE v.cliente_id = c.id
     UNION ALL
     SELECT MAX(p.fecha) FROM pagos_cliente p WHERE p.cliente_id = c.id
   ) AS fechas) AS ultimo_movimiento
FROM clientes c;

-- Datos propios de este kiosco (nombre y logo). Una sola fila. La app también la crea sola si falta.
CREATE TABLE IF NOT EXISTS configuracion (
  id             SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nombre         VARCHAR(40) NOT NULL DEFAULT 'Mi kiosco',
  logo           TEXT,
  whatsapp       VARCHAR(20),                       -- a dónde se manda el resumen del día (solo dígitos, con código de país)
  pendientes     VARCHAR(100) NOT NULL DEFAULT '',  -- pasos del asistente de primer uso que se omitieron (separados por coma)
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO configuracion (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Un mismo identificador no puede repetirse (así un pedido repetido no duplica ventas ni turnos)
CREATE UNIQUE INDEX IF NOT EXISTS uq_ventas_uuid_cliente ON ventas (uuid_cliente) WHERE uuid_cliente IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_turnos_uuid_cliente ON turnos (uuid_cliente) WHERE uuid_cliente IS NOT NULL;


-- ---------------------------------------------------------------------
-- SEGURIDAD EN SUPABASE: Row Level Security (RLS)
-- Supabase publica una API web para cada tabla. Activando RLS SIN políticas, nadie puede leer ni escribir
-- por esa API. El servidor entra con el usuario "postgres" (dueño de las tablas, no afectado por RLS).
-- ---------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Las vistas también se exponen por la API: que respeten los permisos de quien consulta.
ALTER VIEW v_ventas_por_dia  SET (security_invoker = true);
ALTER VIEW v_mas_vendidos    SET (security_invoker = true);
ALTER VIEW v_stock_bajo      SET (security_invoker = true);
ALTER VIEW v_saldo_clientes  SET (security_invoker = true);
