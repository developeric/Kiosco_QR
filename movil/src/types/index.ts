// Formas de los datos que devuelven las funciones movil_* de db/supabase_movil.sql
export type MedioPago = 'efectivo' | 'transferencia' | 'mixto' | 'fiado'

export interface Estado {
  ultima_copia: string | null // cuándo la PC copió datos por última vez
  principal: boolean // true si el sistema guarda directo en la nube (no hay copia que se pueda atrasar)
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
  deberia_haber: number
  diferencia: number | null // null = el turno sigue abierto
}

export interface Fiados {
  total: number
  clientes: { nombre: string; telefono: string | null; saldo: number; ultimo_movimiento: string | null }[]
}
