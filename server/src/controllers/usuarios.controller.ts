import type { Request, Response } from 'express'
import * as usuariosService from '../services/usuarios.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerId } from '../utils/numeros.js'
import { validarNombreUsuario, validarPin } from '../utils/usuarios.js'

function idDeLaUrl(req: Request) {
  const id = leerId(req.params.id)
  if (id === null) throw new ErrorHttp(400, 'Id de usuario inválido')
  return id
}

export async function listar(_req: Request, res: Response) {
  res.json(await usuariosService.listar())
}

export async function crearEmpleado(req: Request, res: Response) {
  const nombre = validarNombreUsuario(req.body.nombre)
  const pin = validarPin(req.body.pin)
  res.status(201).json(await usuariosService.crearEmpleado(nombre, pin, req.usuario!.id))
}

export async function resetearPin(req: Request, res: Response) {
  res.json(await usuariosService.resetearPin(idDeLaUrl(req), validarPin(req.body.pin), req.usuario!.id))
}

export async function desbloquear(req: Request, res: Response) {
  res.json(await usuariosService.desbloquear(idDeLaUrl(req), req.usuario!.id))
}

export async function darDeBaja(req: Request, res: Response) {
  res.json(await usuariosService.darDeBaja(idDeLaUrl(req), req.usuario!.id))
}

export async function entrarComo(req: Request, res: Response) {
  res.json(await usuariosService.entrarComo(idDeLaUrl(req), req.usuario!.id))
}
