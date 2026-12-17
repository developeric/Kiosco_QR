import type { Request, Response } from 'express'
import * as ventasService from '../services/ventas.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto } from '../utils/dinero.js'
import { leerCantidadConDecimales, leerId } from '../utils/numeros.js'

// Lee un monto opcional del pago: vacío = 0 (o null si se pide), inválido = error
function montoOpcional(valor: unknown, nombre: string, vacio: number | null = 0) {
  if (valor === undefined || valor === null || valor === '') return vacio
  const monto = leerMonto(valor)
  if (monto === null) throw new ErrorHttp(400, `Monto inválido en ${nombre}`)
  return monto
}

// Revisa y ordena lo que manda el navegador: { items: [{ productoId, cantidad, precioVenta? }], pago: {...} }.
// Lo usan la venta normal y la sincronización de ventas hechas sin conexión.
export function leerPedidoVenta(body: any, conPrecios = false) {
  const { items } = body
  const pago = body.pago ?? {}

  if (!Array.isArray(items) || items.length === 0) throw new ErrorHttp(400, 'La venta no tiene productos')
  for (const item of items) {
    if (!leerId(item?.productoId)) throw new ErrorHttp(400, 'Producto inválido')
    // Cantidad: número mayor que 0 (con hasta 3 decimales). Que sea entera si el producto no es por kilo lo revisa el servicio.
    if (leerCantidadConDecimales(item.cantidad) === null || leerCantidadConDecimales(item.cantidad) !== item.cantidad) {
      throw new ErrorHttp(400, `Cantidad inválida (producto ${item.productoId})`)
    }
    if (conPrecios) {
      const precio = leerMonto(item.precioVenta)
      if (precio === null) throw new ErrorHttp(400, `Precio inválido (producto ${item.productoId})`)
    }
  }
  const clienteId = pago.clienteId == null ? null : leerId(pago.clienteId)
  if (pago.clienteId != null && clienteId === null) throw new ErrorHttp(400, 'Cliente inválido')

  return {
    items: items.map((i: any) => ({
      productoId: i.productoId,
      cantidad: i.cantidad,
      traeEnvase: i.traeEnvase !== false,
      ...(conPrecios ? { precioVenta: leerMonto(i.precioVenta)!, envaseCobrado: leerMonto(i.envaseCobrado) ?? 0 } : {}),
    })),
    pago: {
      efectivo: montoOpcional(pago.efectivo, 'efectivo')!,
      transferencia: montoOpcional(pago.transferencia, 'transferencia')!,
      clienteId,
      pagaCon: montoOpcional(pago.pagaCon, 'paga con', null),
    },
  }
}

// El identificador que pone el dispositivo (opcional): evita guardar dos veces la misma venta
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function crear(req: Request, res: Response) {
  const { items, pago } = leerPedidoVenta(req.body)
  const uuid = typeof req.body.uuid === 'string' && UUID.test(req.body.uuid) ? req.body.uuid : undefined
  res.status(201).json(await ventasService.crearVenta(req.usuario!.id, items, pago, { uuid }))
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
