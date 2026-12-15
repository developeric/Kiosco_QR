import type { Request, Response } from 'express'
import * as ventasService from '../services/ventas.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

const MEDIOS_DE_PAGO = ['efectivo', 'transferencia']

// body: { medioPago: 'efectivo', items: [{ productoId: 1, cantidad: 2 }, ...] }
export async function crear(req: Request, res: Response) {
  const { medioPago, items } = req.body

  if (!MEDIOS_DE_PAGO.includes(medioPago)) throw new ErrorHttp(400, 'Medio de pago inválido')
  if (!Array.isArray(items) || items.length === 0) throw new ErrorHttp(400, 'La venta no tiene productos')
  for (const item of items) {
    // Number.isInteger: la cantidad tiene que ser un número entero (no 1.5 ni "dos")
    if (!Number.isInteger(item?.cantidad) || item.cantidad <= 0) {
      throw new ErrorHttp(400, `Cantidad inválida (producto ${item?.productoId})`)
    }
  }

  res.status(201).json(await ventasService.crearVenta(req.usuario!.id, medioPago, items))
}

// GET /api/ventas?limite=20 (req.query lee lo que va después del "?")
export async function listar(req: Request, res: Response) {
  const limite = Math.min(Number(req.query.limite) || 20, 200)
  res.json(await ventasService.listarVentas(limite))
}

export async function anular(req: Request, res: Response) {
  res.json(await ventasService.anularVenta(Number(req.params.id), req.usuario!.id, req.body?.motivo ?? null))
}
