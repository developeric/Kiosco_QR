// Formas de los datos que devuelve la API del panel del dueño (/api/panel/...)
export type MedioPago = 'efectivo' | 'transferencia' | 'mixto' | 'fiado'

export interface Estado {
  hoy: string
  turno_abierto: { id: number; empleado: string; inicio: string; efectivo_inicial: number } | null
}

export interface Resumen {
  ventas: number
  total: number
  efectivo: number
  transferencia: number
  fiado: number
  ganancia: number
  cobros_fiado: number
  anuladas: number
  anuladas_monto: number
  por_dia: { dia: string; ventas: number; total: number; ganancia: number }[]
}

export interface Venta {
  id: number
  fecha: string
  total: number
  medio_pago: MedioPago
  monto_efectivo: number
  monto_transferencia: number
  monto_fiado: number
  cliente: string | null
  vendedor: string
  anulada: boolean
  anulada_por: string | null
  motivo_anulacion: string | null
  ganancia: number
  items: { nombre: string; cantidad: number; precio_venta: number }[]
}

export interface MasVendido {
  nombre: string
  unidades: number
  total: number
  ganancia: number
}

export interface StockBajo {
  nombre: string
  stock: number
  stock_minimo: number
}

export interface Turno {
  id: number
  empleado: string
  cerrado_por: string | null
  inicio: string
  fin: string | null
  efectivo_inicial: number
  efectivo_contado: number | null
  observaciones: string | null
  ventas: number
  total_vendido: number
  ganancia: number
  cobros_fiado: number
  devoluciones: number
  gastos: number
  retiros: number
  deberia_haber_efectivo: number
  deberia_haber_transferencia: number
  diferencia: number | null // null = el turno sigue abierto
}

export interface CambioPrecio {
  id: number
  fecha: string
  producto: string
  por_kilo: boolean
  usuario: string | null
  origen: 'edicion' | 'precio_rapido' | 'aumento' | 'excel'
  compra_antes: number
  compra_despues: number
  venta_antes: number
  venta_despues: number
}

export interface Fiados {
  total: number
  clientes: { nombre: string; telefono: string | null; saldo: number; ultimo_movimiento: string | null }[]
}
