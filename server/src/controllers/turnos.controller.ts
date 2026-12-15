import type { Request, Response } from 'express'
import * as turnosService from '../services/turnos.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto, MENSAJE_MONTO_INVALIDO } from '../utils/dinero.js'

export async function actual(req: Request, res: Response) {
  res.json(await turnosService.turnoAbierto(req.usuario!.id))
}

export async function resumen(req: Request, res: Response) {
  res.json(await turnosService.resumenTurno(req.usuario!.id, req.usuario!.rol === 'dueno'))
}

export async function abrir(req: Request, res: Response) {
  const efectivoInicial = leerMonto(req.body.efectivoInicial)
  if (efectivoInicial === null) throw new ErrorHttp(400, MENSAJE_MONTO_INVALIDO)
  res.status(201).json(await turnosService.abrirTurno(req.usuario!.id, efectivoInicial))
}

export async function cerrar(req: Request, res: Response) {
  const efectivoContado = leerMonto(req.body.efectivoContado)
  if (efectivoContado === null) throw new ErrorHttp(400, MENSAJE_MONTO_INVALIDO)
  res.json(await turnosService.cerrarTurno(req.usuario!.id, efectivoContado, req.body.observaciones ?? null))
}
