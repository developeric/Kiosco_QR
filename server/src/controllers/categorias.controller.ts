import type { Request, Response } from 'express'
import * as categoriasService from '../services/categorias.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

export async function listar(_req: Request, res: Response) {
  res.json(await categoriasService.listarCategorias())
}

export async function crear(req: Request, res: Response) {
  const nombre = String(req.body.nombre ?? '').trim()
  if (!nombre) throw new ErrorHttp(400, 'El nombre de la categoría es obligatorio')
  if (nombre.length > 50) throw new ErrorHttp(400, 'El nombre puede tener hasta 50 caracteres')
  res.status(201).json(await categoriasService.crearCategoria(nombre))
}
