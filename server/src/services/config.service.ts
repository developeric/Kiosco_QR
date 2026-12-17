// Datos propios de ESTE kiosco: su nombre y su logo (una sola fila por instalación).
// La tabla se crea sola la primera vez, así cada copia del proyecto no necesita un paso manual en la base.
import { pool } from '../config/db.js'
import { registrarAuditoria } from './auditoria.service.js'

export const NOMBRE_POR_DEFECTO = 'Mi kiosco'

let tablaLista: Promise<void> | null = null
function asegurarTabla() {
  tablaLista ??= (async () => {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS configuracion (
         id            SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
         nombre        VARCHAR(40) NOT NULL DEFAULT '${NOMBRE_POR_DEFECTO}',
         logo          TEXT,
         actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    )
    await pool.query(`INSERT INTO configuracion (id) VALUES (1) ON CONFLICT DO NOTHING`)
  })().catch((e) => {
    tablaLista = null // si falló, que se reintente en el próximo pedido
    throw e
  })
  return tablaLista
}

export async function obtenerConfig(): Promise<{ nombre: string; logo: string | null }> {
  await asegurarTabla()
  const { rows } = await pool.query(`SELECT nombre, logo FROM configuracion WHERE id = 1`)
  return rows[0]
}

export async function guardarConfig(usuarioId: number, nombre: string, logo: string | null) {
  await asegurarTabla()
  await pool.query(`UPDATE configuracion SET nombre = $1, logo = $2, actualizado_en = now() WHERE id = 1`, [nombre, logo])
  await registrarAuditoria({ usuarioId, accion: 'config_actualizada', entidad: 'configuracion', entidadId: 1, detalle: { nombre, conLogo: logo !== null } })
  return obtenerConfig()
}
