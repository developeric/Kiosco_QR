// UNA caja = UN turno abierto a la vez (lo garantiza el índice uq_un_turno_abierto).
// El que llega cuenta la caja, cierra el turno anterior y abre el suyo.
import type { PoolClient } from 'pg'
import { pool, type Consultable } from '../config/db.js'
import { asegurarEsquema } from '../config/esquema.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { redondear } from '../utils/dinero.js'
import { registrarAuditoria } from './auditoria.service.js'

// El turno abierto de la caja (sea de quien sea), o null
export async function turnoAbierto(db: Consultable = pool) {
  const { rows } = await db.query(
    `SELECT t.id, t.inicio, t.efectivo_inicial AS "efectivoInicial",
            t.usuario_id AS "usuarioId", u.nombre AS "usuarioNombre"
     FROM turnos t JOIN usuarios u ON u.id = t.usuario_id
     WHERE t.fin IS NULL`,
  )
  return rows[0] ?? null
}

async function turnoPorId(id: number) {
  const { rows } = await pool.query(
    `SELECT t.id, t.inicio, t.efectivo_inicial AS "efectivoInicial", t.usuario_id AS "usuarioId", u.nombre AS "usuarioNombre"
     FROM turnos t JOIN usuarios u ON u.id = t.usuario_id WHERE t.id = $1`,
    [id],
  )
  return rows[0]
}

// Para vender o cobrar un fiado: tiene que haber turno abierto Y tiene que ser del usuario.
// Recibe el cliente de la transacción y bloquea la fila (FOR UPDATE) para que nadie
// cierre el turno justo mientras se guarda la venta.
export async function turnoDelUsuario(db: PoolClient, usuarioId: number) {
  const { rows } = await db.query(
    `SELECT t.id, t.usuario_id, u.nombre FROM turnos t JOIN usuarios u ON u.id = t.usuario_id
     WHERE t.fin IS NULL FOR UPDATE OF t`,
  )
  const turno = rows[0]
  if (!turno) throw new ErrorHttp(409, 'No hay un turno abierto: abrí el turno para vender')
  if (turno.usuario_id !== usuarioId) throw new ErrorHttp(409, `El turno abierto es de ${turno.nombre}: primero hay que cerrarlo`)
  return turno.id as number
}

// Todo lo que entró en el turno (sin ventas anuladas)
export async function totalesDelTurno(turnoId: number) {
  // FILTER (WHERE ...) suma solo las filas que cumplen la condición.
  const ventas = await pool.query(
    `SELECT COUNT(*)                                AS cantidad,
            COALESCE(SUM(total), 0)                 AS total,
            COALESCE(SUM(monto_efectivo), 0)        AS efectivo,
            COALESCE(SUM(monto_transferencia), 0)   AS transferencia,
            COALESCE(SUM(monto_fiado), 0)           AS fiado
     FROM ventas WHERE turno_id = $1 AND NOT anulada`,
    [turnoId],
  )
  const ganancia = await pool.query(
    `SELECT COALESCE(SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad), 0) AS ganancia
     FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id
     WHERE v.turno_id = $1 AND NOT v.anulada`,
    [turnoId],
  )
  // Pagos de clientes que deben (fiados) cobrados en este turno: también entran a la caja
  const cobros = await pool.query(
    `SELECT COALESCE(SUM(monto) FILTER (WHERE medio_pago = 'efectivo'), 0)      AS efectivo,
            COALESCE(SUM(monto) FILTER (WHERE medio_pago = 'transferencia'), 0) AS transferencia
     FROM pagos_cliente WHERE turno_id = $1`,
    [turnoId],
  )
  // Devoluciones: ventas de OTROS turnos anuladas durante este turno. La plata que se cobró
  // en esas ventas (no lo fiado) se devolvió: lo que fue en efectivo sale del cajón y lo que fue
  // por transferencia se devuelve por transferencia.
  const devoluciones = await pool.query(
    `SELECT COALESCE(SUM(monto_efectivo), 0) AS efectivo, COALESCE(SUM(monto_transferencia), 0) AS transferencia
     FROM ventas WHERE anulada_turno_id = $1 AND turno_id <> $1`,
    [turnoId],
  )
  // Gastos y retiros: sale efectivo del cajón (los anulados no cuentan)
  const salidas = await pool.query(
    `SELECT COALESCE(SUM(monto) FILTER (WHERE tipo = 'gasto'), 0) AS gastos, COALESCE(SUM(monto) FILTER (WHERE tipo = 'retiro'), 0) AS retiros
     FROM movimientos_caja WHERE turno_id = $1 AND NOT anulado`,
    [turnoId],
  )
  const v = ventas.rows[0]
  const c = cobros.rows[0]
  return {
    cantidadVentas: v.cantidad,
    totalVendido: v.total,
    ventasEfectivo: v.efectivo,
    ventasTransferencia: v.transferencia,
    ventasFiado: v.fiado,
    cobrosFiadoEfectivo: c.efectivo,
    cobrosFiadoTransferencia: c.transferencia,
    devolucionesEfectivo: devoluciones.rows[0].efectivo,
    devolucionesTransferencia: devoluciones.rows[0].transferencia,
    devoluciones: redondear(devoluciones.rows[0].efectivo + devoluciones.rows[0].transferencia),
    gastos: salidas.rows[0].gastos,
    retiros: salidas.rows[0].retiros,
    ganancia: ganancia.rows[0].ganancia,
  }
}

// Lo que tendría que haber, separado por medio de pago. Lo fiado NO suma: todavía no se cobró.
//  - EFECTIVO (el que se cuenta en el cajón): lo inicial + ventas y cobros en efectivo - devoluciones en efectivo - gastos y retiros.
//  - TRANSFERENCIAS (lo que tendría que haber llegado al banco o billetera): ventas y cobros por transferencia - devoluciones.
// El arqueo (contar la caja) compara SOLO el efectivo; las transferencias se controlan mirando la cuenta.
// "Awaited<ReturnType<...>>" = el tipo de lo que devuelve totalesDelTurno (sin escribirlo de nuevo).
export const calcularDeberiaHaber = (inicial: number, t: Awaited<ReturnType<typeof totalesDelTurno>>) => ({
  efectivo: redondear(inicial + t.ventasEfectivo + t.cobrosFiadoEfectivo - t.devolucionesEfectivo - t.gastos - t.retiros),
  transferencia: redondear(t.ventasTransferencia + t.cobrosFiadoTransferencia - t.devolucionesTransferencia),
})

export async function resumenTurno(esDueno: boolean) {
  const turno = await turnoAbierto()
  if (!turno) throw new ErrorHttp(404, 'No hay un turno abierto')
  const t = await totalesDelTurno(turno.id)
  const { ganancia, ...resto } = t // separamos la ganancia: solo la ve el dueño

  return {
    turnoId: turno.id,
    inicio: turno.inicio,
    usuarioNombre: turno.usuarioNombre,
    efectivoInicial: turno.efectivoInicial,
    ...resto,
    deberiaHaberEfectivo: calcularDeberiaHaber(turno.efectivoInicial, t).efectivo,
    deberiaHaberTransferencia: calcularDeberiaHaber(turno.efectivoInicial, t).transferencia,
    ganancia: esDueno ? ganancia : null,
  }
}

// uuid / inicio / offline: lo manda un dispositivo que abrió el turno sin conexión (ver ventas.service.ts: OpcionesVenta).
export async function abrirTurno(
  usuarioId: number,
  efectivoInicial: number,
  opciones: { uuid?: string; inicio?: Date | null; offline?: boolean } = {},
) {
  await asegurarEsquema()
  try {
    if (opciones.uuid) {
      // Si este mismo pedido ya se guardó (reintento), no se abre otro turno
      const previo = await pool.query('SELECT id FROM turnos WHERE uuid_cliente = $1', [opciones.uuid])
      if (previo.rows[0]) return turnoPorId(previo.rows[0].id)
    }
    const ahora = Date.now()
    const inicio =
      opciones.offline && opciones.inicio && opciones.inicio.getTime() <= ahora + 5 * 60_000 && opciones.inicio.getTime() >= ahora - 30 * 24 * 3600_000
        ? opciones.inicio
        : null
    const { rows } = await pool.query(
      `INSERT INTO turnos (usuario_id, efectivo_inicial, uuid_cliente, cargada_offline, inicio)
       VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, now())) RETURNING id`,
      [usuarioId, efectivoInicial, opciones.uuid ?? null, opciones.offline === true, inicio],
    )
    await registrarAuditoria({
      usuarioId,
      accion: opciones.offline ? 'turno_abierto_offline' : 'turno_abierto',
      entidad: 'turnos',
      entidadId: rows[0].id,
      detalle: { efectivoInicial },
    })
    return turnoAbierto()
  } catch (error: any) {
    // 23505 = el índice uq_un_turno_abierto no deja abrir un segundo turno
    if (error.code === '23505') {
      const abierto = await turnoAbierto()
      throw new ErrorHttp(409, `Ya hay un turno abierto${abierto ? ` (de ${abierto.usuarioNombre})` : ''}: primero hay que cerrarlo`)
    }
    throw error
  }
}

// Cierra el turno abierto de la caja. Lo puede cerrar cualquiera: por ejemplo, el empleado
// que llega cuenta la caja y cierra el turno del anterior. Queda registrado quién lo cerró.
export async function cerrarTurno(usuarioId: number, efectivoContado: number, observaciones: string | null) {
  const turno = await turnoAbierto()
  if (!turno) throw new ErrorHttp(404, 'No hay un turno abierto')
  const t = await totalesDelTurno(turno.id)
  const { efectivo: esperado, transferencia: esperadoTransferencia } = calcularDeberiaHaber(turno.efectivoInicial, t)
  const diferencia = redondear(efectivoContado - esperado) // negativo = falta plata (solo efectivo)

  // "AND fin IS NULL": si dos personas cierran a la vez, solo uno lo logra.
  const { rowCount } = await pool.query(
    `UPDATE turnos SET fin = now(), efectivo_contado = $1, observaciones = $2, cerrado_por = $3
     WHERE id = $4 AND fin IS NULL`,
    [efectivoContado, observaciones, usuarioId, turno.id],
  )
  if (rowCount === 0) throw new ErrorHttp(409, 'El turno ya fue cerrado')

  await registrarAuditoria({
    usuarioId,
    accion: 'turno_cerrado',
    entidad: 'turnos',
    entidadId: turno.id,
    detalle: { de: turno.usuarioNombre, esperado, esperadoTransferencia, contado: efectivoContado, diferencia },
  })
  return { turnoId: turno.id, de: turno.usuarioNombre, efectivoInicial: turno.efectivoInicial, esperado, esperadoTransferencia, contado: efectivoContado, diferencia }
}
