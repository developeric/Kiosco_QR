// Aumento masivo de precios
export interface OpcionesAumento {
  porcentaje: number
  categoriaId: number | null
  aplicarA: 'venta' | 'compra' | 'ambos'
  redondeo: 0 | 10 | 50 | 100
}

export interface ResultadoAumento {
  simulacion: boolean
  cantidad: number
  cambios: { id: number; nombre: string; antes: { compra: number; venta: number }; despues: { compra: number; venta: number } }[]
}
