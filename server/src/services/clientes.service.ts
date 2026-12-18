// Clientes con cuenta corriente (fiado).
// La deuda se calcula con la vista v_saldo_clientes: fiado de ventas no anuladas - pagos.
import { conTransaccion, pool, type Consultable } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { redondear } from '../utils/dinero.js'
import { registrarAuditoria } from './auditoria.service.js'
import { turnoDelUsuario } from './turnos.service.js'

export async function listarClientes() {
  const { rows } = await pool.query(
    `SELECT id, nombre, telefono, saldo, ultimo_movimiento AS "ultimoMovimiento"
     FROM v_saldo_clientes WHERE activo
     ORDER BY saldo DESC, nombre`, // primero los que más deben
  )
  return rows
}

export async function crearCliente(nombre: string, telefono: string | null, usuarioId: number) {
  // Mismo teléfono (sin importar espacios o guiones) = es la misma persona
  const digitos = (telefono ?? '').replace(/\D/g, '')
  if (digitos.length >= 6) {
    const { rows } = await pool.query("SELECT nombre FROM clientes WHERE activo AND regexp_replace(coalesce(telefono, ''), '\\D', '', 'g') = $1 LIMIT 1", [digitos])
    if (rows[0]) throw new ErrorHttp(409, `Ya hay un cliente con ese teléfono: ${rows[0].nombre}`)
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO clientes (nombre, telefono) VALUES ($1, $2) RETURNING id, nombre, telefono`,
      [nombre, telefono],
    )
    await registrarAuditoria({ usuarioId, accion: 'cliente_creado', entidad: 'clientes', entidadId: rows[0].id, detalle: { nombre } })
    return { ...rows[0], saldo: 0, ultimoMovimiento: null }
  } catch (error: any) {
    if (error.code === '23505') throw new ErrorHttp(409, 'Ya hay un cliente con ese nombre')
    throw error
  }
}

async function saldoDe(clienteId: number, db: Consultable = pool) {
  const { rows } = await db.query('SELECT nombre, saldo FROM v_saldo_clientes WHERE id = $1 AND activo', [clienteId])
  if (!rows[0]) throw new ErrorHttp(404, 'Cliente no encontrado')
  return rows[0] as { nombre: string; saldo: number }
}

// Historial: ventas fiadas y pagos, del más nuevo al más viejo.
// UNION ALL junta los resultados de dos consultas con las mismas columnas en una sola lista.
export async function movimientos(clienteId: number) {
  const cliente = await saldoDe(clienteId)
  const { rows } = await pool.query(
    `SELECT 'venta' AS tipo, v.id, v.fecha, v.monto_fiado AS monto, v.total, v.anulada,
            (SELECT string_agg(replace(trim_scale(vi.cantidad)::text, '.', ',') || ' x ' || vi.nombre, ', ') FROM venta_items vi WHERE vi.venta_id = v.id) AS detalle,
            u.nombre AS usuario
     FROM ventas v JOIN usuarios u ON u.id = v.usuario_id
     WHERE v.cliente_id = $1
     UNION ALL
     SELECT 'pago', p.id, p.fecha, p.monto, NULL, FALSE, p.medio_pago, u.nombre
     FROM pagos_cliente p JOIN usuarios u ON u.id = p.usuario_id
     WHERE p.cliente_id = $1
     ORDER BY fecha DESC
     LIMIT 200`,
    [clienteId],
  )
  return { cliente: { id: clienteId, ...cliente }, movimientos: rows }
}

// El cliente paga (todo o una parte). La plata entra a la caja del turno abierto.
export function registrarPago(clienteId: number, monto: number, medioPago: string, usuarioId: number) {
  return conTransaccion(async (db) => {
    const turnoId = await turnoDelUsuario(db, usuarioId)
    // Bloqueamos al cliente para que dos pagos simultáneos no pasen el saldo
    await db.query('SELECT id FROM clientes WHERE id = $1 FOR UPDATE', [clienteId])
    const { nombre, saldo } = await saldoDe(clienteId, db)
    if (saldo <= 0) throw new ErrorHttp(400, `${nombre} no debe nada`)
    if (monto > saldo) throw new ErrorHttp(400, `${nombre} debe ${saldo}: no puede pagar más que eso`)

    await db.query(
      `INSERT INTO pagos_cliente (cliente_id, turno_id, usuario_id, monto, medio_pago) VALUES ($1, $2, $3, $4, $5)`,
      [clienteId, turnoId, usuarioId, monto, medioPago],
    )
    const saldoNuevo = redondear(saldo - monto)
    await registrarAuditoria(
      { usuarioId, accion: 'pago_fiado', entidad: 'clientes', entidadId: clienteId, detalle: { nombre, monto, medioPago, saldoNuevo } },
      db,
    )
    return { saldo: saldoNuevo }
  })
}
