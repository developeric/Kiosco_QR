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
    // El número de WhatsApp al que se manda el resumen del día (solo dígitos, con código de país: 5491123456789)
    await pool.query(`ALTER TABLE configuracion ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(20)`)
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

// El número NO va en obtenerConfig: esa respuesta es pública (la ve cualquiera en la pantalla de entrada).
// Este solo se entrega con la sesión iniciada.
export async function obtenerWhatsapp(): Promise<string | null> {
  await asegurarTabla()
  const { rows } = await pool.query(`SELECT whatsapp FROM configuracion WHERE id = 1`)
  return rows[0]?.whatsapp ?? null
}

// whatsapp: undefined = no se toca | null = borrar el número | texto = guardarlo
export async function guardarConfig(usuarioId: number, nombre: string, logo: string | null, whatsapp?: string | null) {
  await asegurarTabla()
  if (whatsapp === undefined) {
    await pool.query(`UPDATE configuracion SET nombre = $1, logo = $2, actualizado_en = now() WHERE id = 1`, [nombre, logo])
  } else {
    await pool.query(`UPDATE configuracion SET nombre = $1, logo = $2, whatsapp = $3, actualizado_en = now() WHERE id = 1`, [nombre, logo, whatsapp])
  }
  await registrarAuditoria({ usuarioId, accion: 'config_actualizada', entidad: 'configuracion', entidadId: 1, detalle: { nombre, conLogo: logo !== null, conWhatsapp: whatsapp ? true : whatsapp === null ? false : undefined } })
  return obtenerConfig()
}
