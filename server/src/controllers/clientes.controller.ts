import type { Request, Response } from 'express'
import * as clientesService from '../services/clientes.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto } from '../utils/dinero.js'
import { leerId } from '../utils/numeros.js'

function idDeLaUrl(req: Request) {
  const id = leerId(req.params.id)
  if (!id) throw new ErrorHttp(400, 'Cliente inválido')
  return id
}

export async function listar(_req: Request, res: Response) {
  res.json(await clientesService.listarClientes())
}

export async function crear(req: Request, res: Response) {
  const nombre = String(req.body.nombre ?? '').trim().replace(/\s+/g, ' ')
  const telefono = String(req.body.telefono ?? '').trim() || null
  if (nombre.length < 2) throw new ErrorHttp(400, 'Escribí el nombre del cliente')
  if (nombre.length > 80) throw new ErrorHttp(400, 'El nombre puede tener hasta 80 caracteres')
  if (telefono && telefono.length > 30) throw new ErrorHttp(400, 'El teléfono es muy largo')
  res.status(201).json(await clientesService.crearCliente(nombre, telefono, req.usuario!.id))
}

export async function movimientos(req: Request, res: Response) {
  res.json(await clientesService.movimientos(idDeLaUrl(req)))
}

// body: { monto: 5000, medioPago: 'efectivo' | 'transferencia' }
export async function registrarPago(req: Request, res: Response) {
  const monto = leerMonto(req.body.monto)
  const { medioPago } = req.body
  if (!monto) throw new ErrorHttp(400, 'Escribí cuánto paga')
  if (medioPago !== 'efectivo' && medioPago !== 'transferencia') throw new ErrorHttp(400, 'Medio de pago inválido')
  res.status(201).json(await clientesService.registrarPago(idDeLaUrl(req), monto, medioPago, req.usuario!.id))
}
