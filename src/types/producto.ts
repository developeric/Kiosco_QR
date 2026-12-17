// Así llegan los productos desde la API (GET /api/productos)
export interface Producto {
  id: number
  codigo: string | null // null = producto sin código de barras (caramelos sueltos, etc.)
  nombre: string
  categoriaId: number | null
  precioCompra: number
  precioVenta: number
  stock: number
  stockMinimo: number
  ventaRapida: boolean
  retornable: boolean // bebida con envase: se cobra el envase si el cliente no trae el suyo
  precioEnvase: number
  porKilo: boolean // se vende por peso: precioVenta es el precio de 1 kg y la cantidad vendida son kilos
}

export interface Categoria {
  id: number
  nombre: string
}

// Lo que se manda al crear o editar un producto.
// Omit<Producto, 'id' | 'stock'> = todo lo de Producto menos id y stock.
// (El stock no se edita directo: se carga con ingresos/bajas para que quede historial.)
export type DatosProducto = Omit<Producto, 'id' | 'stock'>

export type TipoMovimientoStock = 'ingreso' | 'baja'

// Respuesta de la importación de Excel (vista previa o real)
export type AccionImportacion = 'nuevo' | 'actualizado' | 'reactivado' | 'sin cambios' | 'error'

export interface ResultadoImportacion {
  simulacion: boolean
  resumen: {
    filasLeidas: number
    nuevos: number
    actualizados: number
    reactivados: number
    sinCambios: number
    errores: number
  }
  filas: { fila: number; nombre: string; accion: AccionImportacion; detalle?: string }[]
}
