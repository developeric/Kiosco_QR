export interface Backup {
  id: number
  fecha: string
  archivo: string | null
  bytes: number | null
  ok: boolean
  mensaje: string | null
}

export interface EstadoSistema {
  backups: { carpeta: string; aGuardar: number; ultimoOk: Backup | null; recientes: Backup[] }
  nube: {
    configurada: boolean
    cadaMinutos: number
    ultimoIntento: { fecha: string; ok: boolean; filas: number; mensaje: string | null } | null
    ultimaExitosa: { fecha: string; filas: number } | null
  }
}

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
