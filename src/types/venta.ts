export type MedioPago = 'efectivo' | 'transferencia'

// Un ítem del carrito (todavía no cobrado)
export interface ItemCarrito {
  productoId: number
  nombre: string
  cantidad: number
  precioVenta: number
}

// Así llegan las ventas desde la API (GET /api/ventas)
export interface Venta {
  id: number
  fecha: string
  total: number
  medioPago: MedioPago
  anulada: boolean
  vendedor: string
  items: { nombre: string; cantidad: number; precioVenta: number }[]
}
