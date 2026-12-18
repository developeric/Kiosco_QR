import type { Request, Response } from 'express'
import * as panel from '../services/panel.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

// Lee ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD
function leerRango(req: Request) {
  const { desde, hasta } = req.query
  const valida = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  if (!valida(desde) || !valida(hasta)) throw new ErrorHttp(400, 'Falta el período (desde y hasta, formato AAAA-MM-DD)')
  return { desde, hasta }
}

const limite = (req: Request, porDefecto: number) => Number(req.query.limite) || porDefecto

// ?categoria=3 filtra por categoría; sin eso (o vacío) son todas
const categoriaDe = (req: Request) => {
  const id = Number(req.query.categoria)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const estado = async (_req: Request, res: Response) => {
  res.json(await panel.estado())
}

export const resumen = async (req: Request, res: Response) => {
  const { desde, hasta } = leerRango(req)
  res.json(await panel.resumen(desde, hasta))
}

export const ventas = async (req: Request, res: Response) => {
  const { desde, hasta } = leerRango(req)
  res.json(await panel.ventas(desde, hasta, limite(req, 100)))
}

export const masVendidos = async (req: Request, res: Response) => {
  const { desde, hasta } = leerRango(req)
  res.json(await panel.masVendidos(desde, hasta, limite(req, 15), categoriaDe(req)))
}

export const stockBajo = async (req: Request, res: Response) => {
  res.json(await panel.stockBajo(categoriaDe(req)))
}

export const turnos = async (req: Request, res: Response) => {
  // Con ?desde&hasta: los turnos que empezaron en ese período; sin eso, los últimos
  const { desde, hasta } = req.query
  if (desde === undefined && hasta === undefined) return res.json(await panel.turnos(limite(req, 30)))
  const rango = leerRango(req)
  res.json(await panel.turnos(limite(req, 200), rango.desde, rango.hasta))
}

export const precios = async (req: Request, res: Response) => {
  const { desde, hasta } = leerRango(req)
  res.json(await panel.cambiosDePrecio(desde, hasta))
}

export const fiados = async (_req: Request, res: Response) => {
  res.json(await panel.fiados())
}
