import { conTransaccion, pool } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { MONTO_MAXIMO, redondear } from '../utils/dinero.js'
import { registrarAuditoria } from './auditoria.service.js'

export type MedioPago = 'efectivo' | 'transferencia'
export interface ItemPedido {
  productoId: number
  cantidad: number
}

// Crea una venta. Solo se reciben id y cantidad: los PRECIOS los busca el servidor en la base
// (nunca hay que confiar en precios que manda el navegador).
//
// Todo va en una transacción: venta, ítems, stock y movimientos se guardan juntos o no se guarda nada.
export function crearVenta(usuarioId: number, medioPago: MedioPago, items: ItemPedido[]) {
  return conTransaccion(async (db) => {
    const turno = await db.query('SELECT id FROM turnos WHERE usuario_id = $1 AND fin IS NULL', [usuarioId])
    if (turno.rows.length === 0) throw new ErrorHttp(409, 'Tenés que abrir un turno antes de vender')

    // "= ANY($1)" busca todos los ids del array en una sola consulta.
    const productos = await db.query(
      'SELECT id, nombre, precio_compra, precio_venta FROM productos WHERE id = ANY($1) AND activo',
      [items.map((i) => i.productoId)],
    )
    // new Map crea un "diccionario" id -> producto para buscarlos rápido.
    const porId = new Map(productos.rows.map((p) => [p.id, p]))

    let total = 0
    for (const item of items) {
      const producto = porId.get(item.productoId)
      if (!producto) throw new ErrorHttp(400, `Producto inválido (id ${item.productoId})`)
      total += producto.precio_venta * item.cantidad
    }
    total = redondear(total)
    if (total > MONTO_MAXIMO) throw new ErrorHttp(400, 'El total de la venta es demasiado alto')

    const venta = await db.query(
      `INSERT INTO ventas (turno_id, usuario_id, total, medio_pago)
       VALUES ($1, $2, $3, $4) RETURNING id, fecha, total`,
      [turno.rows[0].id, usuarioId, total, medioPago],
    )
    const ventaId = venta.rows[0].id

    for (const item of items) {
      const p = porId.get(item.productoId)
      // Guardamos una copia de nombre y precios del momento de la venta.
      await db.query(
        `INSERT INTO venta_items (venta_id, producto_id, nombre, cantidad, precio_compra, precio_venta)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [ventaId, p.id, p.nombre, item.cantidad, p.precio_compra, p.precio_venta],
      )
      await db.query('UPDATE productos SET stock = stock - $1 WHERE id = $2', [item.cantidad, p.id])
      await db.query(
        `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, venta_id)
         VALUES ($1, $2, 'venta', $3, $4)`,
        [p.id, usuarioId, -item.cantidad, ventaId],
      )
    }

    return { id: ventaId, fecha: venta.rows[0].fecha, total: venta.rows[0].total, medioPago }
  })
}

// Últimas ventas con su detalle
export async function listarVentas(limite: number) {
  // json_agg junta los ítems de cada venta en un array JSON dentro de la misma fila.
  const { rows } = await pool.query(
    `SELECT v.id, v.fecha, v.total, v.medio_pago AS "medioPago", v.anulada,
            u.nombre AS vendedor,
            json_agg(json_build_object(
              'nombre', vi.nombre, 'cantidad', vi.cantidad, 'precioVenta', vi.precio_venta
            )) AS items
     FROM ventas v
     JOIN usuarios u     ON u.id = v.usuario_id
     JOIN venta_items vi ON vi.venta_id = v.id
     GROUP BY v.id, u.nombre
     ORDER BY v.fecha DESC
     LIMIT $1`,
    [limite],
  )
  return rows
}

// Anula una venta: no se borra, se marca como anulada y se devuelve el stock.
export function anularVenta(ventaId: number, usuarioId: number, motivo: string | null) {
  return conTransaccion(async (db) => {
    // FOR UPDATE bloquea la fila hasta el COMMIT: evita que dos personas anulen a la vez.
    const venta = await db.query('SELECT id, anulada, total FROM ventas WHERE id = $1 FOR UPDATE', [ventaId])
    if (venta.rows.length === 0 || venta.rows[0].anulada) {
      throw new ErrorHttp(400, 'La venta no existe o ya está anulada')
    }

    await db.query('UPDATE ventas SET anulada = TRUE, anulada_por = $1, anulada_en = now() WHERE id = $2', [
      usuarioId,
      ventaId,
    ])
    const items = await db.query('SELECT producto_id, cantidad FROM venta_items WHERE venta_id = $1', [ventaId])
    for (const item of items.rows) {
      await db.query('UPDATE productos SET stock = stock + $1 WHERE id = $2', [item.cantidad, item.producto_id])
      await db.query(
        `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, venta_id, motivo)
         VALUES ($1, $2, 'anulacion', $3, $4, $5)`,
        [item.producto_id, usuarioId, item.cantidad, ventaId, motivo],
      )
    }
    await registrarAuditoria(
      {
        usuarioId,
        accion: 'venta_anulada',
        entidad: 'ventas',
        entidadId: ventaId,
        detalle: { total: venta.rows[0].total, motivo },
      },
      db, // dentro de la misma transacción
    )
    return { ok: true }
  })
}
