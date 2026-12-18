// Los controllers leen la petición (req), validan los datos, llaman al service
// y mandan la respuesta (res). No tienen SQL: eso vive en los services.
import type { Request, Response } from 'express'
import * as authService from '../services/auth.service.js' // "* as" trae todas las funciones juntas
import * as configService from '../services/config.service.js'
import { validarLogo, validarNombreKiosco, validarWhatsapp } from './config.controller.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerId } from '../utils/numeros.js'
import { validarNombreUsuario, validarPin } from '../utils/usuarios.js'

export async function estado(_req: Request, res: Response) {
  res.json(await authService.estado())
}

export async function crearDueno(req: Request, res: Response) {
  const nombre = validarNombreUsuario(req.body.nombre)
  const pin = validarPin(req.body.pin)

  // Asistente de primer uso: opcionalmente trae los datos del local. Se valida TODO antes de crear nada.
  const kiosco = req.body.kiosco
  const datos =
    kiosco && typeof kiosco === 'object'
      ? {
          nombre: validarNombreKiosco(kiosco.nombre),
          logo: validarLogo(kiosco.logo),
          whatsapp: validarWhatsapp(kiosco.whatsapp),
        }
      : null

  const sesion = await authService.crearDueno(nombre, pin)
  if (datos) await configService.guardarConfig(sesion.usuario.id, datos.nombre, datos.logo, datos.whatsapp)
  res.status(201).json(sesion)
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
