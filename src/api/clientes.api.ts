// Fiados: clientes con cuenta corriente
import { pedir } from './cliente'
import type { Cliente, MovimientoCliente } from '../types'

export const listar = () => pedir<Cliente[]>('/clientes')

export const crear = (nombre: string, telefono: string) => pedir<Cliente>('/clientes', { method: 'POST', body: { nombre, telefono } })

export const movimientos = (id: number) =>
  pedir<{ cliente: { id: number; nombre: string; saldo: number }; movimientos: MovimientoCliente[] }>(`/clientes/${id}/movimientos`)

export const registrarPago = (id: number, monto: number, medioPago: 'efectivo' | 'transferencia') =>
  pedir<{ saldo: number }>(`/clientes/${id}/pagos`, { method: 'POST', body: { monto, medioPago } })
