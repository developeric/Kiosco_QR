// Bebidas retornables: si el cliente no trae su envase, se le cobra aparte.
import type { ItemCarrito } from '../types'

// Cuánto se cobra por cada unidad: el precio, más el envase si corresponde
export const precioFinal = (i: Pick<ItemCarrito, 'precioVenta' | 'retornable' | 'precioEnvase' | 'traeEnvase'>) =>
  i.precioVenta + envaseCobrado(i)

// La parte de ese precio que es envase (0 si no es retornable o trae el suyo)
export const envaseCobrado = (i: Pick<ItemCarrito, 'retornable' | 'precioEnvase' | 'traeEnvase'>) =>
  i.retornable && i.traeEnvase === false ? (i.precioEnvase ?? 0) : 0

// Lo que cuesta la línea entera (cantidad × precio), redondeado a centavos: 1,234 kg × $8 333 no da un número redondo
export const subtotal = (i: Pick<ItemCarrito, 'precioVenta' | 'retornable' | 'precioEnvase' | 'traeEnvase' | 'cantidad'>) =>
  Math.round(precioFinal(i) * i.cantidad * 100) / 100
