import type { Request, Response } from 'express'
import * as cajaService from '../services/caja.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto, MENSAJE_MONTO_INVALIDO } from '../utils/dinero.js'
import { leerId } from '../utils/numeros.js'

export async function listar(_req: Request, res: Response) {
  res.json(await cajaService.listarDelTurno())
}

// body: { tipo: 'gasto' | 'retiro', monto: 5000, motivo: 'Repartidor de gaseosas' }
export async function registrar(req: Request, res: Response) {
  const { tipo } = req.body
  const monto = leerMonto(req.body.monto)
  const motivo = String(req.body.motivo ?? '').trim()
  if (tipo !== 'gasto' && tipo !== 'retiro') throw new ErrorHttp(400, 'Elegí si es un gasto o un retiro')
  if (monto === null) throw new ErrorHttp(400, MENSAJE_MONTO_INVALIDO)
  if (monto <= 0) throw new ErrorHttp(400, 'El monto tiene que ser mayor que 0')
  if (motivo.length < 3) throw new ErrorHttp(400, 'Escribí en qué se gastó (mínimo 3 letras)')
  if (motivo.length > 100) throw new ErrorHttp(400, 'El motivo puede tener hasta 100 caracteres')
  if (tipo === 'retiro' && req.usuario!.rol !== 'dueno') throw new ErrorHttp(403, 'Los retiros los carga el dueño')
  res.status(201).json(await cajaService.registrar(req.usuario!, tipo, monto, motivo))
}

export async function anular(req: Request, res: Response) {
  const id = leerId(req.params.id)
  if (id === null) throw new ErrorHttp(400, 'Id inválido')
  res.json(await cajaService.anular(id, req.usuario!))
}
