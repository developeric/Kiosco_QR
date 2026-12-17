// Recibe, UNA POR UNA y en orden, las operaciones que un dispositivo hizo sin conexión (abrir turno, vender, deshacer una venta).
// Cada operación trae su identificador único, así que repetirla (por un corte justo al responder) no la duplica.
// Cada operación trae además la sesión de quien la hizo: así queda a nombre de esa persona aunque la suba otra
// (por ejemplo, el empleado que releva en el turno) y nadie puede cargar ventas a nombre de otro.
import jwt from 'jsonwebtoken'
import { pool } from '../config/db.js'
import type { UsuarioToken } from '../middlewares/auth.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { anularVenta, crearVenta } from './ventas.service.js'
import { abrirTurno, turnoAbierto } from './turnos.service.js'
import { leerPedidoVenta, UUID } from '../controllers/ventas.controller.js'
import { leerMonto, MENSAJE_MONTO_INVALIDO } from '../utils/dinero.js'
import { leerId } from '../utils/numeros.js'

export interface Operacion {
  tipo: 'abrir_turno' | 'venta' | 'anular_venta'
  uuid: string
  ocurridoEn: string
  usuarioId: number
  token?: string
  datos: any
}

// ¿Quién hizo realmente la operación?
async function autor(quienSube: UsuarioToken, op: Operacion): Promise<UsuarioToken> {
  if (quienSube.id === op.usuarioId) return quienSube

  // 1) Su propia sesión, guardada junto a la operación
  if (op.token) {
    try {
      const datos = jwt.verify(op.token, process.env.JWT_SECRET!) as UsuarioToken & { v: number }
      const { rows } = await pool.query('SELECT nombre, rol, activo, version_sesion FROM usuarios WHERE id = $1', [datos.id])
      const u = rows[0]
      if (u && u.activo && u.version_sesion === datos.v && datos.id === op.usuarioId) return { id: datos.id, nombre: u.nombre, rol: u.rol }
    } catch {
      /* sesión vencida o inválida: sigue el punto 2 */
    }
  }
  // 2) El dueño puede subir lo de cualquiera (ya puede hacer todo en el sistema)
  if (quienSube.rol === 'dueno') {
    const { rows } = await pool.query('SELECT id, nombre, rol FROM usuarios WHERE id = $1', [op.usuarioId])
    if (rows[0]) return rows[0]
    throw new ErrorHttp(404, 'El usuario que hizo esta operación ya no existe')
  }
  throw new ErrorHttp(403, 'La sesión de quien hizo esto se cerró (cambió el PIN o lo dieron de baja). Lo tiene que subir el dueño.')
}

function leerFecha(valor: unknown) {
  const f = new Date(String(valor))
  return Number.isNaN(f.getTime()) ? null : f
}

export async function aplicarOperacion(quienSube: UsuarioToken, op: Operacion) {
  if (!op || !UUID.test(String(op.uuid)) || !['abrir_turno', 'venta', 'anular_venta'].includes(op.tipo)) {
    throw new ErrorHttp(400, 'Operación inválida')
  }
  const usuario = await autor(quienSube, op)
  const fecha = leerFecha(op.ocurridoEn)

  if (op.tipo === 'abrir_turno') {
    const efectivoInicial = leerMonto(op.datos?.efectivoInicial)
    if (efectivoInicial === null) throw new ErrorHttp(400, MENSAJE_MONTO_INVALIDO)
    // Si esa persona ya tiene un turno abierto (lo abrió desde otro aparato), no hay nada más que hacer: las ventas van a ese.
    const abierto = await turnoAbierto()
    if (abierto && abierto.usuarioId === usuario.id) return { ok: true, yaAbierto: true, turnoId: abierto.id }
    const turno = await abrirTurno(usuario.id, efectivoInicial, { uuid: op.uuid, inicio: fecha, offline: true })
    return { ok: true, turnoId: turno?.id ?? null }
  }

  if (op.tipo === 'venta') {
    const { items, pago } = leerPedidoVenta(op.datos, true)
    const turnoIdSugerido = leerId(op.datos?.turnoId)
    const venta = await crearVenta(usuario.id, items, pago, { uuid: op.uuid, offline: true, fecha, turnoIdSugerido })
    return { ok: true, ventaId: venta.id }
  }

  // anular_venta: deshacer una venta que se hizo sin conexión (se anula la que tiene ese identificador)
  const ventaUuid = String(op.datos?.ventaUuid ?? '')
  if (!UUID.test(ventaUuid)) throw new ErrorHttp(400, 'Venta inválida')
  const motivo = String(op.datos?.motivo ?? '').trim().slice(0, 200)
  if (motivo.length < 3) throw new ErrorHttp(400, 'Falta el motivo de la anulación')
  const { rows } = await pool.query('SELECT id, anulada FROM ventas WHERE uuid_cliente = $1', [ventaUuid])
  if (!rows[0]) throw new ErrorHttp(404, 'La venta a deshacer no se encontró (¿se subió antes?)')
  if (rows[0].anulada) return { ok: true, yaAnulada: true }
  await anularVenta(rows[0].id, usuario, motivo)
  return { ok: true }
}
