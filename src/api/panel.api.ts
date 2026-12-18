// Consultas del panel del dueño (solo lectura). Cada una llama a /api/panel/...
import { pedir } from './cliente'
import type { CambioPrecio, Estado, Fiados, MasVendido, Resumen, StockBajo, Turno, Venta } from '../types/panel'

const periodo = (desde: string, hasta: string) => `desde=${desde}&hasta=${hasta}`

export const estado = () => pedir<Estado>('/panel/estado')
export const resumen = (desde: string, hasta: string) => pedir<Resumen>(`/panel/resumen?${periodo(desde, hasta)}`)
export const ventas = (desde: string, hasta: string, limite = 100) =>
  pedir<Venta[]>(`/panel/ventas?${periodo(desde, hasta)}&limite=${limite}`)
export const masVendidos = (desde: string, hasta: string, categoriaId?: number) =>
  pedir<MasVendido[]>(`/panel/mas-vendidos?${periodo(desde, hasta)}&limite=100${categoriaId ? `&categoria=${categoriaId}` : ''}`)
export const stockBajo = (categoriaId?: number) => pedir<StockBajo[]>(`/panel/stock-bajo${categoriaId ? `?categoria=${categoriaId}` : ''}`)
export const turnos = (desde: string, hasta: string) => pedir<Turno[]>(`/panel/turnos?${periodo(desde, hasta)}&limite=200`)
export const precios = (desde: string, hasta: string) => pedir<CambioPrecio[]>(`/panel/precios?${periodo(desde, hasta)}`)
export const fiados = () => pedir<Fiados>('/panel/fiados')
