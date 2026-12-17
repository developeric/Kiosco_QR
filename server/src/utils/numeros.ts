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

// Cantidad que puede llevar decimales (kilos): mayor que 0, hasta 3 decimales y un tope razonable. null si no es válida.
export const KILOS_MAXIMOS = 99_999
export function leerCantidadConDecimales(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const n = typeof valor === 'number' ? valor : Number(valor)
  if (!Number.isFinite(n) || n <= 0 || n > KILOS_MAXIMOS) return null
  const redondeado = Math.round(n * 1000) / 1000
  return redondeado > 0 ? redondeado : null // 0,0004 se redondea a 0: no vale
}
