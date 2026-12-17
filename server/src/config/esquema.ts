// Columnas que se agregaron después del esquema inicial (db/schema.sql ya las trae para bases nuevas).
// Se aplican solas, una vez por arranque del servidor, y no rompen nada si ya existen:
// así una base vieja se actualiza sin que nadie tenga que correr un script.
//   - uuid_cliente: el identificador único que le pone el dispositivo a cada venta/turno antes de enviarla.
//     Si el mismo pedido llega dos veces (corte de internet justo al responder, reintentos), se detecta y NO se duplica.
//   - retornable / precio_envase / envase_cobrado: bebidas con envase retornable.
//   - cargada_offline: la operación se hizo sin conexión y se subió después (queda a la vista del dueño).
import { conTransaccion } from './db.js'

let lista: Promise<void> | null = null

export function asegurarEsquema() {
  lista ??= conTransaccion(async (db) => {
    // Un candado para que, si arrancan varias copias del servidor a la vez, no se pisen entre ellas
    await db.query('SELECT pg_advisory_xact_lock(7001)')
    await db.query(`
      ALTER TABLE ventas ADD COLUMN IF NOT EXISTS uuid_cliente UUID;
      ALTER TABLE ventas ADD COLUMN IF NOT EXISTS cargada_offline BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS retornable BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS precio_envase NUMERIC(12,2) NOT NULL DEFAULT 0;
      ALTER TABLE venta_items ADD COLUMN IF NOT EXISTS envase_cobrado NUMERIC(12,2) NOT NULL DEFAULT 0;
      ALTER TABLE turnos ADD COLUMN IF NOT EXISTS uuid_cliente UUID;
      ALTER TABLE turnos ADD COLUMN IF NOT EXISTS cargada_offline BOOLEAN NOT NULL DEFAULT FALSE;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_ventas_uuid_cliente ON ventas (uuid_cliente) WHERE uuid_cliente IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_turnos_uuid_cliente ON turnos (uuid_cliente) WHERE uuid_cliente IS NOT NULL;
    `)
  }).catch((error) => {
    lista = null // si falló, se reintenta en el próximo pedido
    throw error
  })
  return lista
}
