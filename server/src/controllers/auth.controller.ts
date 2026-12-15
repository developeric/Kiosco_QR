// Los controllers leen la petición (req), validan los datos, llaman al service
// y mandan la respuesta (res). No tienen SQL: eso vive en los services.
import type { Request, Response } from 'express'
import * as authService from '../services/auth.service.js' // "* as" trae todas las funciones juntas
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerId } from '../utils/numeros.js'
import { validarNombreUsuario, validarPin } from '../utils/usuarios.js'

export async function estado(_req: Request, res: Response) {
  res.json(await authService.estado())
}

export async function crearDueno(req: Request, res: Response) {
  const nombre = validarNombreUsuario(req.body.nombre)
  const pin = validarPin(req.body.pin)
  res.status(201).json(await authService.crearDueno(nombre, pin))
}

export async function listarUsuarios(_req: Request, res: Response) {
  res.json(await authService.listarUsuarios())
}

export async function login(req: Request, res: Response) {
  const usuarioId = leerId(req.body.usuarioId)
  if (!usuarioId || !req.body.pin) throw new ErrorHttp(400, 'Faltan usuario o PIN')
  res.json(await authService.login(usuarioId, String(req.body.pin)))
}

export async function cambiarMiPin(req: Request, res: Response) {
  const pinActual = String(req.body.pinActual ?? '')
  const pinNuevo = validarPin(req.body.pinNuevo, 'El PIN nuevo')
  res.json(await authService.cambiarMiPin(req.usuario!.id, pinActual, pinNuevo))
}
