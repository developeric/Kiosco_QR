-- Le avisa a psql que este archivo está en UTF-8 (en Windows, si no, las tildes se rompen).
SET client_encoding = 'UTF8';

-- =====================================================================
--  Base de datos del sistema para kioscos (PostgreSQL)
--  Ejecutar con:  psql -U postgres -d kiosco -f db/schema.sql
-- =====================================================================

-- Si las tablas ya existen, las borra para empezar de cero (útil mientras desarrollamos).
-- CASCADE también borra lo que depende de ellas (claves foráneas, vistas).
DROP TABLE IF EXISTS auditoria, movimientos_stock, venta_items, ventas, turnos, productos, categorias, usuarios CASCADE;


-- ---------------------------------------------------------------------
-- USUARIOS: el dueño y los empleados
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  -- GENERATED ALWAYS AS IDENTITY: Postgres genera el id solo (1, 2, 3...).
  -- Es la forma moderna de lo que antes se hacía con SERIAL.
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre      VARCHAR(80)  NOT NULL,                -- NOT NULL = obligatorio
  -- CHECK valida el dato: solo acepta 'dueno' o 'empleado'.
  rol         VARCHAR(10)  NOT NULL CHECK (rol IN ('dueno', 'empleado')),
  -- Nunca se guarda el PIN tal cual: se guarda el hash de bcrypt (lo genera el backend).
  pin_hash    VARCHAR(100) NOT NULL,
  -- En vez de borrar un empleado, se lo desactiva: así su historial sigue apuntando a él.
  activo      BOOLEAN      NOT NULL DEFAULT TRUE,   -- DEFAULT = valor si no se indica otro
  -- TIMESTAMPTZ = fecha y hora con zona horaria. now() es "ahora".
  creado_en   TIMESTAMPTZ  NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- CATEGORÍAS: bebidas, golosinas, cigarrillos... (sirven para aumentos masivos)
-- ---------------------------------------------------------------------
CREATE TABLE categorias (
  id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre  VARCHAR(50) NOT NULL UNIQUE               -- UNIQUE = no puede repetirse
);


-- ---------------------------------------------------------------------
-- PRODUCTOS
-- ---------------------------------------------------------------------
CREATE TABLE productos (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- UNIQUE permite varios NULL: muchos productos sueltos no tienen código.
  codigo         VARCHAR(30) UNIQUE,
  nombre         VARCHAR(120) NOT NULL,
  -- REFERENCES crea una clave foránea: categoria_id tiene que existir en categorias.id.
  -- ON DELETE SET NULL: si se borra la categoría, el producto queda sin categoría.
  categoria_id   INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
  -- NUMERIC(12,2): número exacto con 2 decimales. Para plata NUNCA se usa FLOAT,
  -- porque redondea mal (0.1 + 0.2 = 0.30000000000000004).
  precio_compra  NUMERIC(12,2) NOT NULL CHECK (precio_compra >= 0),
  precio_venta   NUMERIC(12,2) NOT NULL CHECK (precio_venta >= 0),
  -- El stock puede quedar negativo: en el kiosco a veces se vende algo que no se cargó.
  stock          INTEGER NOT NULL DEFAULT 0,
  stock_minimo   INTEGER NOT NULL DEFAULT 0,        -- para avisar "queda poco"
  venta_rapida   BOOLEAN NOT NULL DEFAULT FALSE,
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- TURNOS: presentismo + caja. Un empleado abre turno al llegar y lo cierra al irse.
-- ---------------------------------------------------------------------
CREATE TABLE turnos (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id         INTEGER NOT NULL REFERENCES usuarios(id),
  inicio             TIMESTAMPTZ NOT NULL DEFAULT now(),
  fin                TIMESTAMPTZ,                   -- NULL = el turno sigue abierto
  efectivo_inicial   NUMERIC(12,2) NOT NULL DEFAULT 0,  -- con cuánto cambio arrancó la caja
  efectivo_contado   NUMERIC(12,2),                 -- lo que contó al cerrar (arqueo)
  observaciones      TEXT                           -- TEXT = texto sin límite de largo
);


-- ---------------------------------------------------------------------
-- VENTAS: la cabecera de cada venta
-- ---------------------------------------------------------------------
CREATE TABLE ventas (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  turno_id     INTEGER NOT NULL REFERENCES turnos(id),
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id),
  fecha        TIMESTAMPTZ NOT NULL DEFAULT now(),
  total        NUMERIC(12,2) NOT NULL CHECK (total >= 0),
  medio_pago   VARCHAR(15) NOT NULL CHECK (medio_pago IN ('efectivo', 'transferencia')),
  -- Las ventas no se borran: se anulan, y queda registrado quién y cuándo.
  anulada      BOOLEAN NOT NULL DEFAULT FALSE,
  anulada_por  INTEGER REFERENCES usuarios(id),
  anulada_en   TIMESTAMPTZ
);


-- ---------------------------------------------------------------------
-- VENTA_ITEMS: el detalle de cada venta (qué productos y cuántos)
-- ---------------------------------------------------------------------
CREATE TABLE venta_items (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- ON DELETE CASCADE: si se borrara la venta, se borran sus ítems (no quedan huérfanos).
  venta_id       INTEGER NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id    INTEGER NOT NULL REFERENCES productos(id),
  -- Copias del momento de la venta: si el producto cambia de nombre o precio,
  -- la venta vieja sigue mostrando lo que realmente se cobró.
  nombre         VARCHAR(120)  NOT NULL,
  cantidad       INTEGER       NOT NULL CHECK (cantidad > 0),
  precio_compra  NUMERIC(12,2) NOT NULL,
  precio_venta   NUMERIC(12,2) NOT NULL
);


-- ---------------------------------------------------------------------
-- MOVIMIENTOS_STOCK: cada entrada o salida de mercadería.
-- Sirve para saber POR QUÉ cambió el stock (venta, llegó el proveedor, se rompió algo...).
-- ---------------------------------------------------------------------
CREATE TABLE movimientos_stock (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  producto_id  INTEGER NOT NULL REFERENCES productos(id),
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id),
  tipo         VARCHAR(15) NOT NULL CHECK (tipo IN ('venta', 'compra', 'ajuste', 'anulacion')),
  cantidad     INTEGER NOT NULL,          -- positivo = entra, negativo = sale
  venta_id     INTEGER REFERENCES ventas(id),   -- solo si el movimiento viene de una venta
  motivo       TEXT,                      -- ej.: "se rompió una botella"
  fecha        TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- AUDITORIA: el log de todo lo que pasa (lo que el dueño mira cuando no está)
-- ---------------------------------------------------------------------
CREATE TABLE auditoria (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id  INTEGER REFERENCES usuarios(id),
  accion      VARCHAR(40) NOT NULL,   -- ej.: 'venta_anulada', 'precio_modificado', 'turno_abierto'
  entidad     VARCHAR(30),            -- sobre qué tabla: 'productos', 'ventas'...
  entidad_id  INTEGER,                -- el id del registro afectado
  -- JSONB guarda un objeto JSON flexible, ej.: {"antes": 1400, "despues": 1600}
  detalle     JSONB,
  fecha       TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- ÍNDICES: hacen que las búsquedas frecuentes sean rápidas
-- (como el índice de un libro: no hace falta leer todas las páginas).
-- ---------------------------------------------------------------------
CREATE INDEX idx_ventas_fecha         ON ventas(fecha);
CREATE INDEX idx_venta_items_venta    ON venta_items(venta_id);
CREATE INDEX idx_venta_items_producto ON venta_items(producto_id);
CREATE INDEX idx_movimientos_producto ON movimientos_stock(producto_id);
CREATE INDEX idx_auditoria_fecha      ON auditoria(fecha);

-- Índice parcial: garantiza que un empleado no tenga DOS turnos abiertos a la vez.
CREATE UNIQUE INDEX uq_turno_abierto ON turnos(usuario_id) WHERE fin IS NULL;


-- ---------------------------------------------------------------------
-- VISTAS: consultas guardadas con nombre. Se usan como si fueran tablas.
-- Las vamos a usar para los reportes del dueño.
-- ---------------------------------------------------------------------

-- Ventas y ganancia por día (sin contar las anuladas)
CREATE VIEW v_ventas_por_dia AS
SELECT
  -- Convierte la fecha a la hora de Argentina y se queda solo con el día.
  (v.fecha AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS dia,
  COUNT(DISTINCT v.id)                                  AS cantidad_ventas,
  SUM(vi.precio_venta * vi.cantidad)                    AS total_vendido,
  SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
FROM ventas v
JOIN venta_items vi ON vi.venta_id = v.id   -- JOIN une cada venta con sus ítems
WHERE NOT v.anulada
GROUP BY dia                                -- agrupa las filas por día para sumarlas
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
