// Cómo quedó pagada una venta (lo calcula el servidor a partir de los montos)
export type MedioPago = 'efectivo' | 'transferencia' | 'mixto' | 'fiado'

// Un ítem del carrito (todavía no cobrado)
export interface ItemCarrito {
  productoId: number
  nombre: string
  cantidad: number
  porKilo?: boolean // la cantidad son kilos (puede tener decimales) y precioVenta es el precio de 1 kg
  precioVenta: number // precio de la bebida SIN el envase
  retornable?: boolean
  precioEnvase?: number
  traeEnvase?: boolean // el cliente trae su envase: no se le cobra. Por defecto SÍ (casi todos lo traen); solo se cobra si se destilda
}

// Lo que se manda al cobrar. Los montos tienen que sumar el total (salvo que haya cliente: fiado).
export interface Pago {
  efectivo?: number
  transferencia?: number
  clienteId?: number // si hay cliente, lo que falta pagar queda fiado
  pagaCon?: number // billete que entregó, para el vuelto
}

export interface VentaCreada {
  id: number
  total: number
  medioPago: MedioPago
  fiado: number
  vuelto: number | null
}

// Así llegan las ventas desde la API (GET /api/ventas)
export interface Venta {
  id: number
  fecha: string
  turnoId: number
  total: number
  medioPago: MedioPago
  montoEfectivo: number
  montoTransferencia: number
  montoFiado: number
  cliente: string | null
  anulada: boolean
  motivoAnulacion: string | null
  anuladaPor: string | null
  vendedor: string
  items: { nombre: string; cantidad: number; precioVenta: number }[]
  pendiente?: boolean // hecha sin conexión y todavía sin subir al servidor
}
