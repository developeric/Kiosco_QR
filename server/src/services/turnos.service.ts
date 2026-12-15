import { pool } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { redondear } from '../utils/dinero.js'
import { registrarAuditoria } from './auditoria.service.js'

// Devuelve el turno abierto del usuario (o null si no tiene)
export async function turnoAbierto(usuarioId: number) {
  const { rows } = await pool.query(
    `SELECT id, inicio, efectivo_inicial AS "efectivoInicial"
     FROM turnos WHERE usuario_id = $1 AND fin IS NULL`,
    [usuarioId],
  )
  return rows[0] ?? null
}

// Igual que turnoAbierto, pero si no hay turno tira un error 404.
async function turnoAbiertoObligatorio(usuarioId: number) {
  const turno = await turnoAbierto(usuarioId)
  if (!turno) throw new ErrorHttp(404, 'No tenés un turno abierto')
  return turno
}

// Suma las ventas del turno (sin las anuladas): total, por medio de pago y ganancia.
async function totalesDelTurno(turnoId: number) {
  // FILTER (WHERE ...) suma solo las filas que cumplen la condición.
  const totales = await pool.query(
    `SELECT
       COUNT(*)                                                            AS cantidad,
       COALESCE(SUM(total), 0)                                             AS total,
       COALESCE(SUM(total) FILTER (WHERE medio_pago = 'efectivo'), 0)      AS efectivo,
       COALESCE(SUM(total) FILTER (WHERE medio_pago = 'transferencia'), 0) AS transferencia
     FROM ventas
     WHERE turno_id = $1 AND NOT anulada`,
    [turnoId],
  )
  // La ganancia sale de los ítems: (precio de venta - precio de compra) x cantidad
  const ganancia = await pool.query(
    `SELECT COALESCE(SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad), 0) AS ganancia
     FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id
     WHERE v.turno_id = $1 AND NOT v.anulada`,
    [turnoId],
  )
  return { ...totales.rows[0], ganancia: ganancia.rows[0].ganancia }
}

export async function resumenTurno(usuarioId: number, esDueno: boolean) {
  const turno = await turnoAbiertoObligatorio(usuarioId)
  const t = await totalesDelTurno(turno.id)

  return {
    turnoId: turno.id,
    inicio: turno.inicio,
    efectivoInicial: turno.efectivoInicial,
    cantidadVentas: t.cantidad,
    totalVendido: t.total,
    ventasEfectivo: t.efectivo,
    ventasTransferencia: t.transferencia,
    // Se cuenta todo (efectivo + transferencias): en el kiosco las transferencias se anotan y rinden igual.
    deberiaHaber: redondear(turno.efectivoInicial + t.total),
    // La ganancia solo la ve el dueño. "null" para el empleado.
    ganancia: esDueno ? t.ganancia : null,
  }
}

export async function abrirTurno(usuarioId: number, efectivoInicial: number) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO turnos (usuario_id, efectivo_inicial) VALUES ($1, $2)
       RETURNING id, inicio, efectivo_inicial AS "efectivoInicial"`,
      [usuarioId, efectivoInicial],
    )
    await registrarAuditoria({
      usuarioId,
      accion: 'turno_abierto',
      entidad: 'turnos',
      entidadId: rows[0].id,
      detalle: { efectivoInicial },
    })
    return rows[0]
  } catch (error: any) {
    // 23505 = violación de UNIQUE: el índice uq_turno_abierto no deja abrir dos turnos.
    if (error.code === '23505') throw new ErrorHttp(409, 'Ya tenés un turno abierto')
    throw error
  }
}

export async function cerrarTurno(usuarioId: number, efectivoContado: number, observaciones: string | null) {
  const turno = await turnoAbiertoObligatorio(usuarioId)
  const t = await totalesDelTurno(turno.id)

  // Arqueo: cuánto DEBERÍA haber = inicial + todas las ventas (efectivo y transferencias).
  const esperado = redondear(turno.efectivoInicial + t.total)
  const diferencia = redondear(efectivoContado - esperado) // negativo = falta plata

  await pool.query(`UPDATE turnos SET fin = now(), efectivo_contado = $1, observaciones = $2 WHERE id = $3`, [
    efectivoContado,
    observaciones,
    turno.id,
  ])
  await registrarAuditoria({
    usuarioId,
    accion: 'turno_cerrado',
    entidad: 'turnos',
    entidadId: turno.id,
    detalle: { esperado, contado: efectivoContado, diferencia },
  })
  return { turnoId: turno.id, esperado, contado: efectivoContado, diferencia }
}
