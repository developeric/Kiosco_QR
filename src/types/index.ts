// "Barril" (barrel): junta todos los tipos para importarlos desde un solo lugar:
//   import type { Producto, Usuario } from '../types'
// en vez de un import por archivo.
export type * from './usuario'
export type * from './producto'
export type * from './venta'
export type * from './turno'
export type * from './cliente'
export type * from './sistema'
