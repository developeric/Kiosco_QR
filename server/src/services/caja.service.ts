// Gastos y retiros de efectivo durante un turno.
//   gasto  = se pagó algo con plata del cajón (repartidor, pan, hielo...)
//   retiro = el dueño sacó plata
// Los dos bajan el efectivo que tiene que haber en el cajón (ver calcularDeberiaHaber), así el arqueo no "falta".
import { pool } from '../config/db.js'
import { conTransaccion } from '../config/db.js'
import { asegurarEsquema } from '../config/esquema.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { redondear } from '../utils/dinero.js'
import { registrarAuditoria } from './auditoria.service.js'
import { calcularDeberiaHaber, totalesDelTurno, turnoAbierto } from './turnos.service.js'

// 10700 -> "10 700" (como se ve en la app)
const enPesos = (n: number) => n.toLocaleString('es-AR').replace(/\./g, ' ')

export type TipoMovimientoCaja = 'gasto' | 'retiro'

const CAMPOS = `m.id, m.tipo, m.monto, m.motivo, m.fecha, m.anulado, u.nombre AS "usuarioNombre", m.usuario_id AS "usuarioId"`

// Los movimientos del turno abierto (los anulados también, tachados, para que se vea qué pasó)
export async function listarDelTurno() {
  await asegurarEsquema()
  const turno = await turnoAbierto()
  if (!turno) return []
  const { rows } = await pool.query(
    `SELECT ${CAMPOS} FROM movimientos_caja m JOIN usuarios u ON u.id = m.usuario_id WHERE m.turno_id = $1 ORDER BY m.fecha DESC, m.id DESC`,
    [turno.id],
  )
  return rows
}

// El dueño puede cargarlo en el turno abierto sea de quien sea (retira plata de la caja del empleado);
// un empleado, solo en el suyo.
export async function registrar(usuario: { id: number; rol: string }, tipo: TipoMovimientoCaja, monto: number, motivo: string) {
  await asegurarEsquema()
  return conTransaccion(async (db) => {
    // Bloqueamos el turno para que dos movimientos a la vez no gasten la misma plata dos veces
    const { rows: turnos } = await db.query(
      `SELECT t.id, t.usuario_id, t.efectivo_inicial, u.nombre FROM turnos t JOIN usuarios u ON u.id = t.usuario_id WHERE t.fin IS NULL FOR UPDATE OF t`,
    )
    const turno = turnos[0]
    if (!turno) throw new ErrorHttp(409, 'No hay un turno abierto')
    if (usuario.rol !== 'dueno' && turno.usuario_id !== usuario.id) {
      throw new ErrorHttp(409, `El turno abierto es de ${turno.nombre}: solo él puede cargar gastos`)
    }

    // No se puede sacar más efectivo del que tiene que haber (casi siempre es un cero de más al tipear)
    const t = await totalesDelTurno(turno.id)
    const hay = calcularDeberiaHaber(turno.efectivo_inicial, t).efectivo
    if (monto > hay) {
      throw new ErrorHttp(409, `En la caja tendría que haber $ ${enPesos(hay)} en efectivo: no se pueden sacar $ ${enPesos(monto)}`)
    }

    const { rows } = await db.query(
      `INSERT INTO movimientos_caja (turno_id, usuario_id, tipo, monto, motivo) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [turno.id, usuario.id, tipo, monto, motivo],
    )
    await registrarAuditoria(
      { usuarioId: usuario.id, accion: tipo === 'gasto' ? 'caja_gasto' : 'caja_retiro', entidad: 'movimientos_caja', entidadId: rows[0].id, detalle: { monto, motivo, turnoId: turno.id } },
      db,
    )
    return { id: rows[0].id, efectivoRestante: redondear(hay - monto) }
  })
}

// Se cargó por error: se anula (no se borra). Lo puede hacer quien lo cargó o el dueño, y solo mientras el turno sigue abierto.
export function anular(id: number, usuario: { id: number; rol: string }) {
  return conTransaccion(async (db) => {
    const { rows } = await db.query(
      `SELECT m.id, m.usuario_id, m.anulado, m.monto, m.tipo, t.fin IS NULL AS turno_abierto
       FROM movimientos_caja m JOIN turnos t ON t.id = m.turno_id WHERE m.id = $1 FOR UPDATE OF m`,
      [id],
    )
    const m = rows[0]
    if (!m) throw new ErrorHttp(404, 'El movimiento no existe')
    if (m.anulado) throw new ErrorHttp(400, 'Ya está anulado')
    if (!m.turno_abierto) throw new ErrorHttp(409, 'El turno ya se cerró: no se puede anular')
    if (usuario.rol !== 'dueno' && m.usuario_id !== usuario.id) throw new ErrorHttp(403, 'Solo lo puede anular quien lo cargó o el dueño')
    await db.query(`UPDATE movimientos_caja SET anulado = TRUE, anulado_por = $1, anulado_en = now() WHERE id = $2`, [usuario.id, id])
    await registrarAuditoria({ usuarioId: usuario.id, accion: 'caja_anulado', entidad: 'movimientos_caja', entidadId: id, detalle: { monto: m.monto, tipo: m.tipo } }, db)
    return { ok: true }
  })
}
