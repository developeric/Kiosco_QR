import { conTransaccion, pool } from '../config/db.js'
import { asegurarEsquema } from '../config/esquema.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { MONTO_MAXIMO, redondear } from '../utils/dinero.js'
import { registrarAuditoria } from './auditoria.service.js'
import { turnoDelUsuario } from './turnos.service.js'

export interface ItemPedido {
  productoId: number
  cantidad: number
  precioVenta?: number // solo se usa en ventas hechas sin conexión (ver OpcionesVenta): es el precio final por unidad, envase incluido
  traeEnvase?: boolean // bebida retornable: el cliente trae su envase (no se cobra). Por defecto SÍ lo trae: solo se cobra el envase si llega false
  envaseCobrado?: number // sin conexión: cuánto de precioVenta era envase
}

// Datos extra de una venta:
//   - uuid: identificador único que pone el dispositivo. Si llega dos veces, la segunda devuelve la venta ya guardada.
//   - offline: la venta se hizo SIN conexión y se sube después. Entonces se respeta lo que se vivió en el mostrador:
//     el precio que vio el cliente, la hora real, y se acepta aunque el producto ya no esté activo o el turno se haya cerrado.
//   - fecha / turnoIdSugerido: cuándo ocurrió y en qué turno estaba (solo con offline).
export interface OpcionesVenta {
  uuid?: string
  offline?: boolean
  fecha?: Date | null
  turnoIdSugerido?: number | null
}

const CINCO_MINUTOS = 5 * 60_000
const TREINTA_DIAS = 30 * 24 * 3600_000

// Cómo se paga. Se mandan los montos y el servidor revisa que cierren con el total:
//   - Efectivo:       { efectivo: total }
//   - Transferencia:  { transferencia: total }
//   - Mixto:          { efectivo: 3000, transferencia: 4650 }
//   - Fiado:          { clienteId: 5 } (todo fiado) o { clienteId: 5, efectivo: 2000 } (entrega una parte)
//   - pagaCon: el billete que entregó, para calcular el vuelto (solo informativo)
export interface Pago {
  efectivo: number
  transferencia: number
  clienteId: number | null
  pagaCon: number | null
}

// Crea una venta. Los PRECIOS los busca el servidor en la base (nunca se confía en el navegador).
// Todo en una transacción: venta, ítems, stock y movimientos se guardan juntos o nada.
export async function crearVenta(usuarioId: number, items: ItemPedido[], pago: Pago, opciones: OpcionesVenta = {}) {
  await asegurarEsquema()
  try {
    return await guardarVenta(usuarioId, items, pago, opciones)
  } catch (error: any) {
    // Dos pedidos iguales a la vez: ganó uno, el otro devuelve la venta que ya quedó guardada (no se duplica)
    if (error.code === '23505' && opciones.uuid) {
      const existente = await ventaPorUuid(opciones.uuid)
      if (existente) return existente
    }
    throw error
  }
}

async function ventaPorUuid(uuid: string) {
  const { rows } = await pool.query(
    `SELECT id, fecha, total, medio_pago AS "medioPago", monto_fiado AS fiado, monto_efectivo, paga_con
     FROM ventas WHERE uuid_cliente = $1`,
    [uuid],
  )
  const v = rows[0]
  if (!v) return null
  return {
    id: v.id,
    fecha: v.fecha,
    total: v.total,
    medioPago: v.medioPago,
    fiado: v.fiado,
    vuelto: v.paga_con !== null ? redondear(v.paga_con - v.monto_efectivo) : null,
    yaExistia: true,
  }
}

function guardarVenta(usuarioId: number, items: ItemPedido[], pago: Pago, opciones: OpcionesVenta) {
  return conTransaccion(async (db) => {
    if (opciones.uuid) {
      const existente = await ventaPorUuid(opciones.uuid)
      if (existente) return existente
    }

    // Una venta hecha sin conexión puede subirse cuando el turno ya se cerró: en ese caso va al turno en que se hizo.
    let turnoId: number
    try {
      turnoId = await turnoDelUsuario(db, usuarioId)
    } catch (error) {
      if (!opciones.offline || !opciones.turnoIdSugerido) throw error
      const sugerido = await db.query('SELECT id FROM turnos WHERE id = $1 AND usuario_id = $2', [opciones.turnoIdSugerido, usuarioId])
      if (!sugerido.rows[0]) throw error
      turnoId = sugerido.rows[0].id
    }

    // Sin conexión no se descarta un producto dado de baja después: la venta ya ocurrió.
    const productos = await db.query(
      `SELECT id, nombre, precio_compra, precio_venta, retornable, precio_envase, por_kilo FROM productos WHERE id = ANY($1) ${opciones.offline ? '' : 'AND activo'}`,
      [items.map((i) => i.productoId)],
    )
    const porId = new Map(productos.rows.map((p) => [p.id, p]))

    // Precio final por unidad de cada ítem (no se toca el objeto del producto: puede repetirse en la venta)
    const lineas = items.map((item) => {
      const producto = porId.get(item.productoId)
      if (!producto) throw new ErrorHttp(400, `Producto inválido (id ${item.productoId})`)
      if (!producto.por_kilo && !Number.isInteger(item.cantidad)) {
        throw new ErrorHttp(400, `"${producto.nombre}" no se vende por kilo: la cantidad tiene que ser entera`)
      }
      let precio = Number(producto.precio_venta)
      let envase = 0
      if (opciones.offline && item.precioVenta !== undefined) {
        // Sin conexión: el precio que vio y pagó el cliente (ya trae el envase sumado si se cobró)
        precio = item.precioVenta
        envase = Math.min(item.envaseCobrado ?? 0, item.precioVenta)
      } else if (producto.retornable && item.traeEnvase === false) {
        // Bebida retornable y el cliente no trae su envase: se le cobra
        envase = Number(producto.precio_envase)
        precio = redondear(precio + envase)
      }
      return { item, producto, precio, envase }
    })
    // Cada renglón se redondea a centavos (1,234 kg × $8 333 no da un número redondo)
    let total = lineas.reduce((suma, l) => suma + redondear(l.precio * l.item.cantidad), 0)
    total = redondear(total)
    if (total > MONTO_MAXIMO) throw new ErrorHttp(400, 'El total de la venta es demasiado alto')

    // ----- Revisar el pago -----
    const pagado = redondear(pago.efectivo + pago.transferencia)
    let fiado = 0
    if (pago.clienteId) {
      const cliente = await db.query(`SELECT id FROM clientes WHERE id = $1 ${opciones.offline ? '' : 'AND activo'}`, [pago.clienteId])
      if (!cliente.rows[0]) throw new ErrorHttp(400, 'El cliente no existe')
      fiado = redondear(total - pagado)
      if (fiado <= 0) throw new ErrorHttp(400, 'Para anotar como fiado tiene que quedar algo a deber')
    } else if (pagado !== total) {
      throw new ErrorHttp(400, `Lo pagado (${pagado}) no coincide con el total (${total})`)
    }
    if (pago.pagaCon !== null && pago.pagaCon < pago.efectivo) {
      throw new ErrorHttp(400, 'El billete entregado es menor que lo que paga en efectivo')
    }

    // Resumen del medio de pago para mostrar en listas
    const medioPago =
      fiado > 0 ? 'fiado' : pago.efectivo > 0 && pago.transferencia > 0 ? 'mixto' : pago.transferencia > 0 ? 'transferencia' : 'efectivo'

    // La hora real de la venta (sin conexión), siempre que sea creíble: no del futuro ni de hace más de 30 días.
    const ahora = Date.now()
    const fechaReal =
      opciones.offline && opciones.fecha && opciones.fecha.getTime() <= ahora + CINCO_MINUTOS && opciones.fecha.getTime() >= ahora - TREINTA_DIAS
        ? opciones.fecha
        : null

    const venta = await db.query(
      `INSERT INTO ventas (turno_id, usuario_id, total, medio_pago, monto_efectivo, monto_transferencia, monto_fiado, cliente_id, paga_con,
                           uuid_cliente, cargada_offline, fecha)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, COALESCE($12::timestamptz, now())) RETURNING id, fecha`,
      [turnoId, usuarioId, total, medioPago, pago.efectivo, pago.transferencia, fiado, pago.clienteId, pago.pagaCon,
       opciones.uuid ?? null, opciones.offline === true, fechaReal],
    )
    const ventaId = venta.rows[0].id
    if (opciones.offline) {
      await registrarAuditoria({ usuarioId, accion: 'venta_cargada_offline', entidad: 'ventas', entidadId: ventaId, detalle: { total, fecha: venta.rows[0].fecha } }, db)
    }

    for (const { item, producto: p, precio, envase } of lineas) {
      await db.query(
        `INSERT INTO venta_items (venta_id, producto_id, nombre, cantidad, precio_compra, precio_venta, envase_cobrado)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [ventaId, p.id, p.nombre, item.cantidad, p.precio_compra, precio, envase],
      )
      await db.query('UPDATE productos SET stock = stock - $1 WHERE id = $2', [item.cantidad, p.id])
      await db.query(
        `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, venta_id) VALUES ($1, $2, 'venta', $3, $4)`,
        [p.id, usuarioId, -item.cantidad, ventaId],
      )
    }

    return {
      id: ventaId,
      fecha: venta.rows[0].fecha,
      total,
      medioPago,
      fiado,
      vuelto: pago.pagaCon !== null ? redondear(pago.pagaCon - pago.efectivo) : null,
    }
  })
}

// Últimas ventas con su detalle
export async function listarVentas(limite: number) {
  // json_agg junta los ítems de cada venta en un array JSON dentro de la misma fila.
  const { rows } = await pool.query(
    `SELECT v.id, v.fecha, v.total, v.medio_pago AS "medioPago", v.turno_id AS "turnoId",
            v.monto_efectivo AS "montoEfectivo", v.monto_transferencia AS "montoTransferencia",
            v.monto_fiado AS "montoFiado", c.nombre AS cliente,
            v.anulada, v.motivo_anulacion AS "motivoAnulacion", ua.nombre AS "anuladaPor",
            u.nombre AS vendedor,
            json_agg(json_build_object(
              'nombre', vi.nombre, 'cantidad', vi.cantidad, 'precioVenta', vi.precio_venta
            ) ORDER BY vi.id) AS items
     FROM ventas v
     JOIN usuarios u       ON u.id = v.usuario_id
     LEFT JOIN usuarios ua ON ua.id = v.anulada_por
     LEFT JOIN clientes c  ON c.id = v.cliente_id
     JOIN venta_items vi   ON vi.venta_id = v.id
     GROUP BY v.id, u.nombre, ua.nombre, c.nombre
     ORDER BY v.fecha DESC
     LIMIT $1`,
    [limite],
  )
  return rows
}

// Anula una venta: no se borra, se marca como anulada (con motivo) y se devuelve el stock.
// Pueden anular el dueño (cualquier venta) y los empleados (solo ventas del turno abierto).
export function anularVenta(ventaId: number, usuario: { id: number; rol: string }, motivo: string) {
  return conTransaccion(async (db) => {
    // FOR UPDATE bloquea la fila hasta el COMMIT: evita que dos personas anulen a la vez.
    const venta = await db.query(
      `SELECT v.id, v.anulada, v.total, v.monto_fiado, t.fin IS NULL AS turno_abierto
       FROM ventas v JOIN turnos t ON t.id = v.turno_id WHERE v.id = $1 FOR UPDATE OF v`,
      [ventaId],
    )
    const v = venta.rows[0]
    if (!v) throw new ErrorHttp(404, 'La venta no existe')
    if (v.anulada) throw new ErrorHttp(400, 'La venta ya está anulada')
    if (usuario.rol !== 'dueno' && !v.turno_abierto) {
      throw new ErrorHttp(403, 'Solo se pueden anular ventas del turno actual. Para ventas anteriores, pedíselo al dueño.')
    }

    // Guardamos qué turno estaba abierto: si la venta era de otro turno, la devolución
    // se descuenta del arqueo de este (la plata sale de la caja de hoy).
    const abierto = await db.query('SELECT id FROM turnos WHERE fin IS NULL')
    await db.query(
      `UPDATE ventas SET anulada = TRUE, anulada_por = $1, anulada_en = now(), motivo_anulacion = $2, anulada_turno_id = $3
       WHERE id = $4`,
      [usuario.id, motivo, abierto.rows[0]?.id ?? null, ventaId],
    )
    const items = await db.query('SELECT producto_id, cantidad FROM venta_items WHERE venta_id = $1', [ventaId])
    for (const item of items.rows) {
      await db.query('UPDATE productos SET stock = stock + $1 WHERE id = $2', [item.cantidad, item.producto_id])
      await db.query(
        `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, venta_id, motivo)
         VALUES ($1, $2, 'anulacion', $3, $4, $5)`,
        [item.producto_id, usuario.id, item.cantidad, ventaId, motivo],
      )
    }
    // Si tenía parte fiada, la deuda del cliente baja sola (el saldo se calcula sin ventas anuladas).
    await registrarAuditoria(
      { usuarioId: usuario.id, accion: 'venta_anulada', entidad: 'ventas', entidadId: ventaId, detalle: { total: v.total, motivo } },
      db,
    )
    return { ok: true }
  })
}
