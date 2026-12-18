// Columnas que se agregaron después del esquema inicial (db/supabase.sql ya las trae para bases nuevas).
// Se aplican solas, una vez por arranque del servidor, y no rompen nada si ya existen:
// así una base vieja se actualiza sin que nadie tenga que correr un script.
//   - uuid_cliente: el identificador único que le pone el dispositivo a cada venta/turno antes de enviarla.
//     Si el mismo pedido llega dos veces (corte de internet justo al responder, reintentos), se detecta y NO se duplica.
//   - por_kilo + cantidades con decimales (stock y cantidad vendida pasan de INTEGER a NUMERIC(12,3), para vender por peso).
//   - retornable / precio_envase / envase_cobrado: bebidas con envase retornable.
//   - historial_precios: cada cambio de precio (antes y después). Al crearse se rellena con lo que había en la auditoría.
//   - movimientos_caja: gastos y retiros de efectivo durante el turno.
//   - cargada_offline: la operación se hizo sin conexión y se subió después (queda a la vista del dueño).
import { conTransaccion, type Consultable } from './db.js'

let lista: Promise<void> | null = null

export function asegurarEsquema() {
  lista ??= conTransaccion(async (db) => {
    // Un candado para que, si arrancan varias copias del servidor a la vez, no se pisen entre ellas
    await db.query('SELECT pg_advisory_xact_lock(7001)')
    await db.query(`
      ALTER TABLE IF EXISTS configuracion ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(20);
      ALTER TABLE IF EXISTS configuracion ADD COLUMN IF NOT EXISTS pendientes VARCHAR(100) NOT NULL DEFAULT '';
      ALTER TABLE ventas ADD COLUMN IF NOT EXISTS uuid_cliente UUID;
      ALTER TABLE ventas ADD COLUMN IF NOT EXISTS cargada_offline BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS retornable BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS precio_envase NUMERIC(12,2) NOT NULL DEFAULT 0;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS por_kilo BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE venta_items ADD COLUMN IF NOT EXISTS envase_cobrado NUMERIC(12,2) NOT NULL DEFAULT 0;
      ALTER TABLE turnos ADD COLUMN IF NOT EXISTS uuid_cliente UUID;
      ALTER TABLE turnos ADD COLUMN IF NOT EXISTS cargada_offline BOOLEAN NOT NULL DEFAULT FALSE;
      CREATE TABLE IF NOT EXISTS movimientos_caja (
        id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        turno_id    INTEGER NOT NULL REFERENCES turnos(id),
        usuario_id  INTEGER NOT NULL REFERENCES usuarios(id),
        tipo        VARCHAR(10) NOT NULL CHECK (tipo IN ('gasto', 'retiro')),
        monto       NUMERIC(12,2) NOT NULL CHECK (monto > 0),
        motivo      VARCHAR(100) NOT NULL,
        fecha       TIMESTAMPTZ NOT NULL DEFAULT now(),
        anulado     BOOLEAN NOT NULL DEFAULT FALSE,
        anulado_por INTEGER REFERENCES usuarios(id),
        anulado_en  TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_movimientos_caja_turno ON movimientos_caja (turno_id);
      CREATE UNIQUE INDEX IF NOT EXISTS uq_ventas_uuid_cliente ON ventas (uuid_cliente) WHERE uuid_cliente IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_turnos_uuid_cliente ON turnos (uuid_cliente) WHERE uuid_cliente IS NOT NULL;
    `)
    await crearHistorialDePrecios(db)
    await pasarCantidadesADecimales(db)
    await pasarMinimoADecimales(db)
    await activarRls(db)
  }).catch((error) => {
    lista = null // si falló, se reintenta en el próximo pedido
    throw error
  })
  return lista
}

// Una sola vez: stock y cantidades de INTEGER a NUMERIC(12,3). Las vistas de reportes dependen de esas columnas,
// así que se sacan y se vuelven a crear idénticas. Todo dentro de la misma transacción: o queda completo o no cambia nada.
async function pasarCantidadesADecimales(db: Consultable) {
  const { rows } = await db.query(
    `SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'productos' AND column_name = 'stock'`,
  )
  if (rows[0]?.data_type !== 'integer') return // ya está hecho (o la base es nueva)
  await db.query(`
    DROP VIEW IF EXISTS v_ventas_por_dia;
    DROP VIEW IF EXISTS v_mas_vendidos;
    DROP VIEW IF EXISTS v_stock_bajo;

    ALTER TABLE productos        ALTER COLUMN stock    TYPE NUMERIC(12,3);
    ALTER TABLE venta_items      ALTER COLUMN cantidad TYPE NUMERIC(12,3);
    ALTER TABLE movimientos_stock ALTER COLUMN cantidad TYPE NUMERIC(12,3);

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

    CREATE VIEW v_stock_bajo AS
    SELECT id, codigo, nombre, stock, stock_minimo
    FROM productos
    WHERE activo AND stock <= stock_minimo
    ORDER BY stock ASC;
  `)
}

// Una sola vez: el aviso de stock bajo (stock_minimo) también pasa a decimales, para productos por kilo ("avisar si baja de 0,5 kg").
// v_stock_bajo depende de esa columna: se saca y se vuelve a crear igual.
async function pasarMinimoADecimales(db: Consultable) {
  const { rows } = await db.query(
    `SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'productos' AND column_name = 'stock_minimo'`,
  )
  if (rows[0]?.data_type !== 'integer') return
  await db.query(`
    DROP VIEW IF EXISTS v_stock_bajo;
    ALTER TABLE productos ALTER COLUMN stock_minimo TYPE NUMERIC(12,3);
    CREATE VIEW v_stock_bajo AS
    SELECT id, codigo, nombre, stock, stock_minimo
    FROM productos
    WHERE activo AND stock <= stock_minimo
    ORDER BY stock ASC;
  `)
}

// Historial de cambios de precio. Cuando la tabla se crea por primera vez se recupera lo que sí había quedado anotado en la
// auditoría (ediciones de producto y cambios con el lápiz de venta rápida). Los aumentos masivos y las importaciones de Excel
// solo guardaban un resumen, sin el detalle de cada producto: de esos no se puede recuperar nada.
async function crearHistorialDePrecios(db: Consultable) {
  const { rows } = await db.query(`SELECT to_regclass('historial_precios') IS NOT NULL AS existe`)
  if (rows[0].existe) return
  await db.query(`
    CREATE TABLE historial_precios (
      id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      producto_id    INTEGER NOT NULL REFERENCES productos(id),
      usuario_id     INTEGER REFERENCES usuarios(id),
      fecha          TIMESTAMPTZ NOT NULL DEFAULT now(),
      compra_antes   NUMERIC(12,2) NOT NULL,
      compra_despues NUMERIC(12,2) NOT NULL,
      venta_antes    NUMERIC(12,2) NOT NULL,
      venta_despues  NUMERIC(12,2) NOT NULL,
      origen         VARCHAR(20) NOT NULL
    );
    CREATE INDEX idx_historial_precios_fecha ON historial_precios (fecha);
    CREATE INDEX idx_historial_precios_producto ON historial_precios (producto_id);

    -- Lápiz de venta rápida: la auditoría guarda { antes: {compra, venta}, despues: {compra, venta} }
    INSERT INTO historial_precios (producto_id, usuario_id, fecha, compra_antes, compra_despues, venta_antes, venta_despues, origen)
    SELECT a.entidad_id, a.usuario_id, a.fecha,
           (a.detalle->'antes'->>'compra')::numeric, (a.detalle->'despues'->>'compra')::numeric,
           (a.detalle->'antes'->>'venta')::numeric,  (a.detalle->'despues'->>'venta')::numeric, 'precio_rapido'
    FROM auditoria a
    WHERE a.accion = 'precio_modificado'
      AND a.entidad_id IN (SELECT id FROM productos)
      AND (a.detalle->'antes'->>'compra') IS NOT NULL AND (a.detalle->'despues'->>'compra') IS NOT NULL
      AND (a.detalle->'antes'->>'venta')  IS NOT NULL AND (a.detalle->'despues'->>'venta')  IS NOT NULL
      AND ((a.detalle->'antes'->>'compra')::numeric <> (a.detalle->'despues'->>'compra')::numeric
        OR (a.detalle->'antes'->>'venta')::numeric  <> (a.detalle->'despues'->>'venta')::numeric);

    -- Edición del producto: la auditoría guarda { cambios: { precioVenta: {antes, despues}, ... } } (solo lo que cambió)
    INSERT INTO historial_precios (producto_id, usuario_id, fecha, compra_antes, compra_despues, venta_antes, venta_despues, origen)
    SELECT a.entidad_id, a.usuario_id, a.fecha,
           COALESCE((a.detalle->'cambios'->'precioCompra'->>'antes')::numeric, p.precio_compra),
           COALESCE((a.detalle->'cambios'->'precioCompra'->>'despues')::numeric, p.precio_compra),
           COALESCE((a.detalle->'cambios'->'precioVenta'->>'antes')::numeric, p.precio_venta),
           COALESCE((a.detalle->'cambios'->'precioVenta'->>'despues')::numeric, p.precio_venta), 'edicion'
    FROM auditoria a JOIN productos p ON p.id = a.entidad_id
    WHERE a.accion = 'producto_editado'
      AND (a.detalle->'cambios'->'precioCompra' IS NOT NULL OR a.detalle->'cambios'->'precioVenta' IS NOT NULL);
  `)
}

// Seguridad en Supabase: la API pública de Supabase publica cada tabla del esquema "public". Con RLS activado y sin políticas
// nadie puede leer ni escribir por ahí; el servidor entra como dueño de las tablas (postgres), al que RLS no le afecta.
// Las tablas que crea esta migración (configuracion, movimientos_caja, historial_precios) nacieron sin eso. Es idempotente y
// solo actúa si la base es de Supabase (existe el rol "anon"); en una base común no hace nada.
async function activarRls(db: Consultable) {
  await db.query(`
    DO $$
    DECLARE t text;
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity LOOP
          EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
        END LOOP;
      END IF;
    END $$;
  `)
}
