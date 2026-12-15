import { pedir } from './cliente'
import type { Pago, Venta, VentaCreada } from '../types'

export const listar = (limite = 5) => pedir<Venta[]>(`/ventas?limite=${limite}`)

// Solo se mandan id y cantidad: el precio lo pone el servidor.
export const crear = (items: { productoId: number; cantidad: number }[], pago: Pago) =>
  pedir<VentaCreada>('/ventas', { method: 'POST', body: { items, pago } })

export const anular = (id: number, motivo: string) => pedir<{ ok: boolean }>(`/ventas/${id}/anular`, { method: 'POST', body: { motivo } })
