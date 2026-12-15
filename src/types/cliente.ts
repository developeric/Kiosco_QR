// Clientes con cuenta corriente (fiado)
export interface Cliente {
  id: number
  nombre: string
  telefono: string | null
  saldo: number // > 0 debe | < 0 tiene a favor | 0 al día
  ultimoMovimiento: string | null
}

// Historial del cliente: ventas fiadas y pagos
export interface MovimientoCliente {
  tipo: 'venta' | 'pago'
  id: number
  fecha: string
  monto: number // venta: lo que quedó fiado | pago: lo que pagó
  total: number | null // total de la venta
  anulada: boolean
  detalle: string | null // venta: productos | pago: medio de pago
  usuario: string
}
