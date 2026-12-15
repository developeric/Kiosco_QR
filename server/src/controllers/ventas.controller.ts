import type { Request, Response } from 'express'
import * as ventasService from '../services/ventas.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto } from '../utils/dinero.js'
import { leerId } from '../utils/numeros.js'

// Lee un monto opcional del pago: vacío = 0 (o null si se pide), inválido = error
function montoOpcional(valor: unknown, nombre: string, vacio: number | null = 0) {
  if (valor === undefined || valor === null || valor === '') return vacio
  const monto = leerMonto(valor)
  if (monto === null) throw new ErrorHttp(400, `Monto inválido en ${nombre}`)
  return monto
}

// body: { items: [{ productoId, cantidad }], pago: { efectivo?, transferencia?, clienteId?, pagaCon? } }
export async function crear(req: Request, res: Response) {
  const { items } = req.body
  const pago = req.body.pago ?? {}

  if (!Array.isArray(items) || items.length === 0) throw new ErrorHttp(400, 'La venta no tiene productos')
  for (const item of items) {
    if (!leerId(item?.productoId)) throw new ErrorHttp(400, 'Producto inválido')
    // Number.isInteger: la cantidad tiene que ser un número entero (no 1.5 ni "dos")
    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0 || item.cantidad > 100_000) {
      throw new ErrorHttp(400, `Cantidad inválida (producto ${item.productoId})`)
    }
  }
  const clienteId = pago.clienteId == null ? null : leerId(pago.clienteId)
  if (pago.clienteId != null && clienteId === null) throw new ErrorHttp(400, 'Cliente inválido')

  const resultado = await ventasService.crearVenta(req.usuario!.id, items, {
    efectivo: montoOpcional(pago.efectivo, 'efectivo')!,
    transferencia: montoOpcional(pago.transferencia, 'transferencia')!,
    clienteId,
    pagaCon: montoOpcional(pago.pagaCon, 'paga con', null),
  })
  res.status(201).json(resultado)
}

// GET /api/ventas?limite=20 (req.query lee lo que va después del "?")
export async function listar(req: Request, res: Response) {
  const limite = Math.min(Number(req.query.limite) || 20, 200)
  res.json(await ventasService.listarVentas(limite))
}

// POST /api/ventas/:id/anular  body: { motivo: 'Reembolsado' }
export async function anular(req: Request, res: Response) {
  const id = leerId(req.params.id)
  if (!id) throw new ErrorHttp(400, 'Venta inválida')
  const motivo = String(req.body?.motivo ?? '').trim()
  if (motivo.length < 3) throw new ErrorHttp(400, 'Escribí el motivo de la anulación (ej: Reembolsado)')
  if (motivo.length > 200) throw new ErrorHttp(400, 'El motivo puede tener hasta 200 caracteres')
  res.json(await ventasService.anularVenta(id, req.usuario!, motivo))
}
