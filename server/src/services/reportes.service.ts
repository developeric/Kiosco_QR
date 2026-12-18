// Reportes para el dueño: usan las vistas que creamos en db/supabase.sql.
import { pool } from '../config/db.js'

export async function ventasPorDia() {
  const { rows } = await pool.query(
    `SELECT dia, cantidad_ventas AS "cantidadVentas", total_vendido AS "totalVendido", ganancia
     FROM v_ventas_por_dia LIMIT 30`,
  )
  return rows
}

export async function masVendidos() {
  const { rows } = await pool.query(
    `SELECT id, nombre, unidades_vendidas AS "unidadesVendidas", total_vendido AS "totalVendido", ganancia
     FROM v_mas_vendidos LIMIT 20`,
  )
  return rows
}

export async function stockBajo() {
  const { rows } = await pool.query(`SELECT id, codigo, nombre, stock, stock_minimo AS "stockMinimo" FROM v_stock_bajo`)
  return rows
}

// El log de auditoría: todo lo que pasó, del más nuevo al más viejo.
export async function auditoria() {
  // LEFT JOIN: trae el registro aunque no tenga usuario asociado.
  const { rows } = await pool.query(
    `SELECT a.id, a.fecha, a.accion, a.entidad, a.entidad_id AS "entidadId", a.detalle,
            u.nombre AS usuario
     FROM auditoria a
     LEFT JOIN usuarios u ON u.id = a.usuario_id
     ORDER BY a.fecha DESC
     LIMIT 100`,
  )
  return rows
}

// Turnos: quién trabajó, cuándo, y si le cerró la caja (presentismo + arqueo).
export async function turnos() {
  const { rows } = await pool.query(
    `SELECT t.id, u.nombre AS empleado, t.inicio, t.fin,
            t.efectivo_inicial AS "efectivoInicial", t.efectivo_contado AS "efectivoContado"
     FROM turnos t JOIN usuarios u ON u.id = t.usuario_id
     ORDER BY t.inicio DESC
     LIMIT 50`,
  )
  return rows
}
