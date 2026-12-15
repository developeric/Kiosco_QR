// Un middleware es una función que se ejecuta ANTES del controller.
// Puede dejar pasar la petición (next()) o cortarla con un error.
import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { pool } from '../config/db.js'

export interface UsuarioToken {
  id: number
  nombre: string
  rol: 'dueno' | 'empleado'
}

// "declare global" agrega la propiedad "usuario" al Request de Express,
// así en los controllers podemos usar req.usuario con autocompletado.
declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioToken
    }
  }
}

// Verifica el token (header "Authorization: Bearer <token>") y que la sesión siga valiendo.
// Como la sesión NO vence sola, en cada petición miramos en la base que el usuario
// siga activo y que no le hayan cambiado el PIN (version_sesion).
export async function requiereLogin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Falta iniciar sesión' })
  }

  let datos: UsuarioToken & { v: number }
  try {
    datos = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as UsuarioToken & { v: number }
  } catch {
    return res.status(401).json({ error: 'Sesión inválida' })
  }

  const { rows } = await pool.query('SELECT nombre, rol, activo, version_sesion FROM usuarios WHERE id = $1', [datos.id])
  const u = rows[0]
  if (!u || !u.activo || u.version_sesion !== datos.v) {
    return res.status(401).json({ error: 'Tu sesión se cerró (cambio de PIN o usuario dado de baja). Volvé a entrar.' })
  }

  // Usamos los datos ACTUALES de la base, no los del token (por si cambió el nombre o el rol).
  req.usuario = { id: datos.id, nombre: u.nombre, rol: u.rol }
  next()
}

// Se usa DESPUÉS de requiereLogin: solo deja pasar al dueño.
export function soloDueno(req: Request, res: Response, next: NextFunction) {
  if (req.usuario?.rol !== 'dueno') {
    return res.status(403).json({ error: 'Solo el dueño puede hacer esto' })
  }
  next()
}
