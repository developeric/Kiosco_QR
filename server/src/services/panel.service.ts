// Datos del panel del dueño (resumen, ventas, turnos...). Son las mismas cuentas que antes hacían
// las funciones movil_* de Supabase, ahora pasan por la API. Los días se cortan en hora de Argentina.
// Los nombres de los campos van en snake_case porque así los espera el panel.
import { pool } from '../config/db.js'

const TZ = 'America/Argentina/Buenos_Aires'
const DIA = `(v.fecha AT TIME ZONE '${TZ}')::date`

const acotar = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

export async function estado() {
  const { rows } = await pool.query(
    `SELECT t.id, u.nombre AS empleado, t.inicio, t.efectivo_inicial
     FROM turnos t JOIN usuarios u ON u.id = t.usuario_id
     WHERE t.fin IS NULL`,
  )
  return {
    hoy: new Date().toLocaleDateString('en-CA', { timeZone: TZ }),
    turno_abierto: rows[0] ?? null,
  }
}

export async function resumen(desde: string, hasta: string) {
  const [totales, ganancia, cobros] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE NOT v.anulada) AS ventas,
              COALESCE(SUM(v.total) FILTER (WHERE NOT v.anulada), 0) AS total,
              COALESCE(SUM(v.monto_efectivo) FILTER (WHERE NOT v.anulada), 0) AS efectivo,
              COALESCE(SUM(v.monto_transferencia) FILTER (WHERE NOT v.anulada), 0) AS transferencia,
              COALESCE(SUM(v.monto_fiado) FILTER (WHERE NOT v.anulada), 0) AS fiado,
              COUNT(*) FILTER (WHERE v.anulada) AS anuladas,
              COALESCE(SUM(v.total) FILTER (WHERE v.anulada), 0) AS anuladas_monto
       FROM ventas v WHERE ${DIA} BETWEEN $1 AND $2`,
      [desde, hasta],
    ),
    pool.query(
      `SELECT COALESCE(SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad), 0) AS ganancia
       FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id
       WHERE NOT v.anulada AND ${DIA} BETWEEN $1 AND $2`,
      [desde, hasta],
    ),
    // Lo que los clientes pagaron de sus deudas en el período
    pool.query(
      `SELECT COALESCE(SUM(monto), 0) AS cobros FROM pagos_cliente
       WHERE (fecha AT TIME ZONE '${TZ}')::date BETWEEN $1 AND $2`,
      [desde, hasta],
    ),
  ])
  // Por día: se calcula en dos consultas simples para no multiplicar el total por cada producto de la venta
  const [ventasDia, gananciaDia] = await Promise.all([
    pool.query(
      `SELECT ${DIA}::text AS dia, COUNT(*) AS ventas, SUM(v.total) AS total
       FROM ventas v WHERE NOT v.anulada AND ${DIA} BETWEEN $1 AND $2 GROUP BY 1 ORDER BY 1`,
      [desde, hasta],
    ),
    pool.query(
      `SELECT ${DIA}::text AS dia, SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
       FROM ventas v JOIN venta_items vi ON vi.venta_id = v.id
       WHERE NOT v.anulada AND ${DIA} BETWEEN $1 AND $2 GROUP BY 1`,
      [desde, hasta],
    ),
  ])
  const gananciaPorDia = new Map<string, number>(gananciaDia.rows.map((r) => [r.dia, r.ganancia]))
  return {
    ...totales.rows[0],
    ganancia: ganancia.rows[0].ganancia,
    cobros_fiado: cobros.rows[0].cobros,
    por_dia: ventasDia.rows.map((r) => ({ ...r, ganancia: gananciaPorDia.get(r.dia) ?? 0 })),
  }
}

export async function ventas(desde: string, hasta: string, limite: number) {
  const { rows } = await pool.query(
    `SELECT v.id, v.fecha, v.total, v.medio_pago, v.monto_efectivo, v.monto_transferencia, v.monto_fiado,
            c.nombre AS cliente, u.nombre AS vendedor, v.anulada, ua.nombre AS anulada_por, v.motivo_anulacion,
            (SELECT SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) FROM venta_items vi WHERE vi.venta_id = v.id) AS ganancia,
            COALESCE((SELECT json_agg(json_build_object('nombre', vi.nombre, 'cantidad', vi.cantidad, 'precio_venta', vi.precio_venta) ORDER BY vi.id)
                      FROM venta_items vi WHERE vi.venta_id = v.id), '[]'::json) AS items
     FROM ventas v
     JOIN usuarios u       ON u.id = v.usuario_id
     LEFT JOIN usuarios ua ON ua.id = v.anulada_por
     LEFT JOIN clientes c  ON c.id = v.cliente_id
     WHERE ${DIA} BETWEEN $1 AND $2
     ORDER BY v.fecha DESC
     LIMIT $3`,
    [desde, hasta, acotar(limite, 1, 1000)],
  )
  return rows
}

export async function masVendidos(desde: string, hasta: string, limite: number, categoriaId: number | null = null) {
  const { rows } = await pool.query(
    `SELECT MAX(vi.nombre) AS nombre, SUM(vi.cantidad) AS unidades,
            SUM(vi.precio_venta * vi.cantidad) AS total,
            SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
     FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id JOIN productos p ON p.id = vi.producto_id
     WHERE NOT v.anulada AND ${DIA} BETWEEN $1 AND $2 AND ($4::int IS NULL OR p.categoria_id = $4)
     GROUP BY vi.producto_id
     ORDER BY SUM(vi.cantidad) DESC, SUM(vi.precio_venta * vi.cantidad) DESC
     LIMIT $3`,
    [desde, hasta, acotar(limite, 1, 100), categoriaId],
  )
  return rows
}

export async function stockBajo(categoriaId: number | null = null) {
  const { rows } = await pool.query(
    `SELECT nombre, stock, stock_minimo FROM productos WHERE activo AND stock <= stock_minimo AND ($1::int IS NULL OR categoria_id = $1) ORDER BY stock, nombre`,
    [categoriaId],
  )
  return rows
}

// Turnos recientes con el arqueo (misma cuenta que la caja):
// Efectivo que debía haber = inicial + ventas y cobros de fiados en efectivo - devoluciones en efectivo - gastos y retiros.
// Transferencias que tenían que llegar = ventas y cobros de fiados por transferencia - devoluciones por transferencia.
export async function turnos(limite: number, desde: string | null = null, hasta: string | null = null) {
  const { rows } = await pool.query(
    `SELECT t.id, u.nombre AS empleado, uc.nombre AS cerrado_por, t.inicio, t.fin,
            t.efectivo_inicial, t.efectivo_contado, t.observaciones,
            s.cantidad AS ventas, s.total AS total_vendido, COALESCE(g.ganancia, 0) AS ganancia,
            c.efectivo + c.transferencia AS cobros_fiado, d.efectivo + d.transferencia AS devoluciones,
            m.gastos, m.retiros,
            round(t.efectivo_inicial + s.efectivo + c.efectivo - d.efectivo - m.gastos - m.retiros, 2) AS deberia_haber_efectivo,
            round(s.transferencia + c.transferencia - d.transferencia, 2) AS deberia_haber_transferencia,
            CASE WHEN t.efectivo_contado IS NULL THEN NULL
                 ELSE round(t.efectivo_contado - (t.efectivo_inicial + s.efectivo + c.efectivo - d.efectivo - m.gastos - m.retiros), 2) END AS diferencia
     FROM turnos t
     JOIN usuarios u       ON u.id = t.usuario_id
     LEFT JOIN usuarios uc ON uc.id = t.cerrado_por
     CROSS JOIN LATERAL (
       SELECT COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total,
              COALESCE(SUM(monto_efectivo), 0) AS efectivo, COALESCE(SUM(monto_transferencia), 0) AS transferencia
       FROM ventas WHERE turno_id = t.id AND NOT anulada
     ) s
     CROSS JOIN LATERAL (
       SELECT COALESCE(SUM(monto) FILTER (WHERE medio_pago = 'efectivo'), 0) AS efectivo,
              COALESCE(SUM(monto) FILTER (WHERE medio_pago = 'transferencia'), 0) AS transferencia
       FROM pagos_cliente WHERE turno_id = t.id
     ) c
     CROSS JOIN LATERAL (
       SELECT COALESCE(SUM(monto_efectivo), 0) AS efectivo, COALESCE(SUM(monto_transferencia), 0) AS transferencia
       FROM ventas WHERE anulada_turno_id = t.id AND turno_id <> t.id
     ) d
     CROSS JOIN LATERAL (
       SELECT COALESCE(SUM(monto) FILTER (WHERE tipo = 'gasto'), 0) AS gastos, COALESCE(SUM(monto) FILTER (WHERE tipo = 'retiro'), 0) AS retiros
       FROM movimientos_caja WHERE turno_id = t.id AND NOT anulado
     ) m
     CROSS JOIN LATERAL (
       SELECT SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
       FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id WHERE v.turno_id = t.id AND NOT v.anulada
     ) g
     WHERE ($2::date IS NULL OR (t.inicio AT TIME ZONE '${TZ}')::date BETWEEN $2::date AND $3::date)
     ORDER BY t.inicio DESC
     LIMIT $1`,
    [acotar(limite, 1, 200), desde, hasta],
  )
  return rows
}

// Clientes que deben plata
export async function fiados() {
  const { rows } = await pool.query(
    `SELECT nombre, telefono, saldo, ultimo_movimiento
     FROM v_saldo_clientes WHERE activo AND saldo > 0 ORDER BY saldo DESC`,
  )
  return {
    total: rows.reduce((suma, c) => suma + Number(c.saldo), 0),
    clientes: rows,
  }
}

// Cambios de precio del período (de más nuevo a más viejo). El nombre es el actual del producto.
export async function cambiosDePrecio(desde: string, hasta: string) {
  const { rows } = await pool.query(
    `SELECT h.id, h.fecha, p.nombre AS producto, p.por_kilo, u.nombre AS usuario, h.origen,
            h.compra_antes, h.compra_despues, h.venta_antes, h.venta_despues
     FROM historial_precios h
     JOIN productos p      ON p.id = h.producto_id
     LEFT JOIN usuarios u  ON u.id = h.usuario_id
     WHERE (h.fecha AT TIME ZONE '${TZ}')::date BETWEEN $1 AND $2
     ORDER BY h.fecha DESC, h.id DESC
     LIMIT 2000`,
    [desde, hasta],
  )
  return rows
}
