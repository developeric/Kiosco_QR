import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

// Lista para la pantalla de login (solo id, nombre y rol: nunca el hash del PIN)
export async function listarUsuarios() {
  const { rows } = await pool.query('SELECT id, nombre, rol FROM usuarios WHERE activo ORDER BY nombre')
  return rows
}

export async function login(usuarioId: number, pin: string) {
  const { rows } = await pool.query(
    'SELECT id, nombre, rol, pin_hash FROM usuarios WHERE id = $1 AND activo',
    [usuarioId],
  )
  const usuario = rows[0]

  // bcrypt.compare compara el PIN escrito con el hash guardado.
  // Mismo mensaje en los dos casos para no dar pistas a quien intenta adivinar.
  if (!usuario || !(await bcrypt.compare(pin, usuario.pin_hash))) {
    throw new ErrorHttp(401, 'Usuario o PIN incorrecto')
  }

  const datosUsuario = { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol }
  // jwt.sign crea el token firmado con nuestro secreto. Dura un turno largo.
  const token = jwt.sign(datosUsuario, process.env.JWT_SECRET!, { expiresIn: '12h' })

  return { token, usuario: datosUsuario }
}
