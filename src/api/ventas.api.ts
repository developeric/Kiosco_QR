import { pedir } from './cliente'
import type { MedioPago, Venta } from '../types'

export const listar = (limite = 5) => pedir<Venta[]>(`/ventas?limite=${limite}`)

// Solo se mandan id y cantidad: el precio lo pone el servidor.
export const crear = (medioPago: MedioPago, items: { productoId: number; cantidad: number }[]) =>
  pedir<{ id: number; total: number }>('/ventas', { method: 'POST', body: { medioPago, items } })
