// Un middleware es una función que se ejecuta ANTES del controller.
// Puede dejar pasar la petición (next()) o cortarla con un error.
import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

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

// Verifica que la petición traiga un token válido en el header:
// Authorization: Bearer <token>
export function requiereLogin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Falta iniciar sesión' })
  }

  try {
    const token = header.slice(7) // saca "Bearer " (7 caracteres)
    // jwt.verify comprueba la firma y que no esté vencido; si falla, tira un error.
    req.usuario = jwt.verify(token, process.env.JWT_SECRET!) as UsuarioToken
    next()
  } catch {
    res.status(401).json({ error: 'Sesión vencida o inválida' })
  }
}

// Se usa DESPUÉS de requiereLogin: solo deja pasar al dueño.
export function soloDueno(req: Request, res: Response, next: NextFunction) {
  if (req.usuario?.rol !== 'dueno') {
    return res.status(403).json({ error: 'Solo el dueño puede hacer esto' })
  }
  next()
}
