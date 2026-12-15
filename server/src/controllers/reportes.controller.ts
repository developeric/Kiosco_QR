import type { Request, Response } from 'express'
import * as reportesService from '../services/reportes.service.js'

export const ventasPorDia = async (_req: Request, res: Response) => {
  res.json(await reportesService.ventasPorDia())
}

export const masVendidos = async (_req: Request, res: Response) => {
  res.json(await reportesService.masVendidos())
}

export const stockBajo = async (_req: Request, res: Response) => {
  res.json(await reportesService.stockBajo())
}

export const auditoria = async (_req: Request, res: Response) => {
  res.json(await reportesService.auditoria())
}

export const turnos = async (_req: Request, res: Response) => {
  res.json(await reportesService.turnos())
}
