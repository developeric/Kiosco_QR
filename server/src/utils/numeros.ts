// Validación de cantidades enteras (stock, stock mínimo, unidades).

// La columna es INTEGER en Postgres (máximo ~2 100 millones). Ponemos un tope más bajo y redondo.
export const CANTIDAD_MAXIMA = 999_999_999

// Devuelve el número si es un entero entre 0 y CANTIDAD_MAXIMA, o null si no es válido.
export function leerCantidad(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const n = typeof valor === 'number' ? valor : Number(valor)
  // Number.isInteger descarta decimales (1.5), NaN e Infinity.
  if (!Number.isInteger(n) || n < 0 || n > CANTIDAD_MAXIMA) return null
  return n
}

// Para ids en la URL (/productos/5): tiene que ser un entero positivo.
export function leerId(valor: unknown): number | null {
  const n = Number(valor)
  return Number.isInteger(n) && n > 0 ? n : null
}
