// Los controllers leen la petición (req), validan los datos, llaman al service
// y mandan la respuesta (res). No tienen SQL: eso vive en los services.
import type { Request, Response } from 'express'
import * as authService from '../services/auth.service.js' // "* as" trae todas las funciones juntas
import { ErrorHttp } from '../utils/ErrorHttp.js'

export async function listarUsuarios(_req: Request, res: Response) {
  res.json(await authService.listarUsuarios())
}

export async function login(req: Request, res: Response) {
  const { usuarioId, pin } = req.body
  if (!usuarioId || !pin) throw new ErrorHttp(400, 'Faltan usuario o PIN')
  res.json(await authService.login(Number(usuarioId), String(pin)))
}
