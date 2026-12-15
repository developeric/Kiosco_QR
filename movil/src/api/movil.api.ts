// Todas las consultas del celular. Cada una llama a una función de la base (rpc) que SOLO lee
// y que verifica que quien pregunta sea el dueño.
import { supabase } from '../lib/supabase'
import type { Estado, Fiados, MasVendido, Resumen, StockBajo, Turno, Venta } from '../types'

// El dueño todavía no tiene permiso (el email no está en movil_acceso)
export class ErrorNoAutorizado extends Error {
  constructor() {
    super('Este email no tiene permiso para ver los datos del kiosco.')
    this.name = 'ErrorNoAutorizado'
  }
}

async function llamar<T>(funcion: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Falta configurar Supabase')
  const { data, error } = await supabase.rpc(funcion, args)
  if (error) {
    if (error.code === '42501') throw new ErrorNoAutorizado()
    if (/fetch|network|load failed/i.test(error.message)) throw new Error('Sin conexión a internet')
    if (error.code === 'PGRST202') throw new Error('Faltan las funciones en Supabase: ejecutá db/supabase_movil.sql')
    throw new Error(error.message)
  }
  return data as T
}

export const estado = () => llamar<Estado>('movil_estado')
export const resumen = (desde: string, hasta: string) => llamar<Resumen>('movil_resumen', { p_desde: desde, p_hasta: hasta })
export const ventas = (desde: string, hasta: string, limite = 100) =>
  llamar<Venta[]>('movil_ventas', { p_desde: desde, p_hasta: hasta, p_limite: limite })
export const masVendidos = (desde: string, hasta: string) =>
  llamar<MasVendido[]>('movil_mas_vendidos', { p_desde: desde, p_hasta: hasta, p_limite: 15 })
export const stockBajo = () => llamar<StockBajo[]>('movil_stock_bajo')
export const turnos = () => llamar<Turno[]>('movil_turnos', { p_limite: 30 })
export const fiados = () => llamar<Fiados>('movil_fiados')
