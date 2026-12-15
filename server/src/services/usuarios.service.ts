// Gestión de empleados (solo el dueño).
import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { errorNombreRepetido } from '../utils/usuarios.js'
import { registrarAuditoria } from './auditoria.service.js'
import { crearToken } from './auth.service.js'

// Todos los usuarios (activos y dados de baja), con su estado de bloqueo
export async function listar() {
  const { rows } = await pool.query(
    `SELECT id, nombre, rol, activo, creado_en AS "creadoEn",
            intentos_fallidos AS "intentosFallidos",
            GREATEST(CEIL(EXTRACT(EPOCH FROM (bloqueado_hasta - now()))), 0) AS "segundosBloqueo"
     FROM usuarios
     ORDER BY activo DESC, rol = 'dueno' DESC, nombre`,
  )
  return rows.map((r) => ({ ...r, segundosBloqueo: Number(r.segundosBloqueo) }))
}

// Busca un empleado activo (no deja tocar al dueño por estas rutas)
async function empleadoActivo(id: number) {
  const { rows } = await pool.query(`SELECT id, nombre, rol, version_sesion FROM usuarios WHERE id = $1 AND activo`, [id])
  if (!rows[0]) throw new ErrorHttp(404, 'Empleado no encontrado')
  if (rows[0].rol === 'dueno') throw new ErrorHttp(400, 'Esta acción es solo para empleados')
  return rows[0]
}

export async function crearEmpleado(nombre: string, pin: string, duenoId: number) {
  const pinHash = await bcrypt.hash(pin, 10)
  const { rows } = await pool
    .query(
      `INSERT INTO usuarios (nombre, rol, pin_hash) VALUES ($1, 'empleado', $2) RETURNING id, nombre, rol, activo`,
      [nombre, pinHash],
    )
    .catch(errorNombreRepetido)
  await registrarAuditoria({ usuarioId: duenoId, accion: 'empleado_creado', entidad: 'usuarios', entidadId: rows[0].id, detalle: { nombre } })
  return rows[0]
}

// El dueño le pone un PIN nuevo a un empleado (por ejemplo, si se lo olvidó).
// Sube la versión de sesión: si el empleado tenía sesión abierta, se le cierra.
export async function resetearPin(id: number, pin: string, duenoId: number) {
  const empleado = await empleadoActivo(id)
  const pinHash = await bcrypt.hash(pin, 10)
  await pool.query(
    `UPDATE usuarios SET pin_hash = $1, version_sesion = version_sesion + 1, intentos_fallidos = 0, nivel_bloqueo = 0, bloqueado_hasta = NULL
     WHERE id = $2`,
    [pinHash, id],
  )
  await registrarAuditoria({ usuarioId: duenoId, accion: 'pin_reseteado', entidad: 'usuarios', entidadId: id, detalle: { nombre: empleado.nombre } })
  return { ok: true }
}

export async function desbloquear(id: number, duenoId: number) {
  const { rows } = await pool.query(
    `UPDATE usuarios SET intentos_fallidos = 0, nivel_bloqueo = 0, bloqueado_hasta = NULL
     WHERE id = $1 AND activo RETURNING nombre`,
    [id],
  )
  if (!rows[0]) throw new ErrorHttp(404, 'Usuario no encontrado')
  await registrarAuditoria({ usuarioId: duenoId, accion: 'usuario_desbloqueado', entidad: 'usuarios', entidadId: id, detalle: { nombre: rows[0].nombre } })
  return { ok: true }
}

// Dar de baja: no se borra (sus ventas lo siguen nombrando), se desactiva y se le cierra la sesión.
export async function darDeBaja(id: number, duenoId: number) {
  const empleado = await empleadoActivo(id)
  const turno = await pool.query('SELECT id FROM turnos WHERE usuario_id = $1 AND fin IS NULL', [id])
  if (turno.rows.length > 0) throw new ErrorHttp(409, `${empleado.nombre} tiene el turno abierto: primero hay que cerrarlo (contar la caja)`)

  await pool.query('UPDATE usuarios SET activo = FALSE, version_sesion = version_sesion + 1 WHERE id = $1', [id])
  await registrarAuditoria({ usuarioId: duenoId, accion: 'empleado_dado_de_baja', entidad: 'usuarios', entidadId: id, detalle: { nombre: empleado.nombre } })
  return { ok: true }
}

// "Entrar como": el dueño obtiene una sesión de ese empleado sin saber su PIN.
// Queda registrado en la auditoría.
export async function entrarComo(id: number, duenoId: number) {
  const empleado = await empleadoActivo(id)
  await registrarAuditoria({ usuarioId: duenoId, accion: 'entro_como_empleado', entidad: 'usuarios', entidadId: id, detalle: { nombre: empleado.nombre } })
  return {
    token: crearToken({ id: empleado.id, nombre: empleado.nombre, rol: empleado.rol }, empleado.version_sesion),
    usuario: { id: empleado.id, nombre: empleado.nombre, rol: empleado.rol },
  }
}
