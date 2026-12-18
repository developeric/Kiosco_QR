import { MODO_LOCAL } from '../config/db.js'
import { hacerCopiaAutomatica } from '../services/copiasAutomaticas.js'
import type { Request, Response } from 'express'
import * as turnosService from '../services/turnos.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto, MENSAJE_MONTO_INVALIDO } from '../utils/dinero.js'
import { UUID } from './ventas.controller.js'

// El turno abierto de la caja (de quien sea) o null
export async function actual(_req: Request, res: Response) {
  res.json(await turnosService.turnoAbierto())
}

export async function resumen(req: Request, res: Response) {
  res.json(await turnosService.resumenTurno(req.usuario!.rol === 'dueno'))
}

export async function abrir(req: Request, res: Response) {
  const efectivoInicial = leerMonto(req.body.efectivoInicial)
  if (efectivoInicial === null) throw new ErrorHttp(400, MENSAJE_MONTO_INVALIDO)
  const uuid = typeof req.body.uuid === 'string' && UUID.test(req.body.uuid) ? req.body.uuid : undefined
  res.status(201).json(await turnosService.abrirTurno(req.usuario!.id, efectivoInicial, { uuid }))
}

export async function cerrar(req: Request, res: Response) {
  const efectivoContado = leerMonto(req.body.efectivoContado)
  if (efectivoContado === null) throw new ErrorHttp(400, MENSAJE_MONTO_INVALIDO)
  const observaciones = String(req.body.observaciones ?? '').trim().slice(0, 300) || null
  const cierre = await turnosService.cerrarTurno(req.usuario!.id, efectivoContado, observaciones)
  if (MODO_LOCAL) void hacerCopiaAutomatica(true) // en el kiosco local, copia de seguridad nueva con el día ya cerrado (en segundo plano)
  res.json(cierre)
}
