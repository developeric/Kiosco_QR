// Gastos y retiros de efectivo del turno. Necesitan conexión: sacan plata de la caja y tienen que quedar registrados en el momento.
import { pedir } from './cliente'
import type { MovimientoCaja } from '../types'

export const listar = () => pedir<MovimientoCaja[]>('/caja/movimientos')

export const registrar = (tipo: 'gasto' | 'retiro', monto: number, motivo: string) =>
  pedir<{ id: number; efectivoRestante: number }>('/caja/movimientos', { method: 'POST', body: { tipo, monto, motivo } })

export const anular = (id: number) => pedir<{ ok: true }>(`/caja/movimientos/${id}/anular`, { method: 'POST' })
