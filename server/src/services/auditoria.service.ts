// Deja registro de lo que pasa en la tabla auditoria (el log que mira el dueño).
import { pool, type Consultable } from '../config/db.js'

export async function registrarAuditoria(
  datos: {
    usuarioId: number
    accion: string
    entidad?: string
    entidadId?: number
    detalle?: Record<string, unknown> // un objeto con cualquier contenido
  },
  // Si se llama dentro de una transacción, se le pasa ese cliente; si no, usa el pool.
  db: Consultable = pool,
) {
  // $1, $2... son parámetros: pg los reemplaza de forma segura (evita inyección SQL).
  await db.query(
    `INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, detalle)
     VALUES ($1, $2, $3, $4, $5)`,
    [datos.usuarioId, datos.accion, datos.entidad ?? null, datos.entidadId ?? null, datos.detalle ?? null],
  )
}
