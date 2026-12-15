// Validaciones y cálculos de plata.
// El frontend ya valida, pero el servidor SIEMPRE tiene que volver a validar:
// cualquiera puede mandarle datos a la API sin pasar por nuestra pantalla.

// NUMERIC(12,2) en la base: hasta 9 999 999 999,99
export const MONTO_MAXIMO = 9_999_999_999.99

export const MENSAJE_MONTO_INVALIDO = 'Monto inválido: tiene que ser un número entre 0 y 9 999 999 999,99'

// Redondea a centavos. En JS 0.1 + 0.2 da 0.30000000000000004, así que siempre redondeamos.
export const redondear = (n: number) => Math.round(n * 100) / 100

// Devuelve el monto redondeado a 2 decimales, o null si no es válido.
// Acepta números (1500.5) o texto numérico ("1500.5").
export function leerMonto(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const n = typeof valor === 'number' ? valor : Number(valor)
  // Number.isFinite descarta NaN (texto que no es número) e Infinity.
  if (!Number.isFinite(n) || n < 0 || n > MONTO_MAXIMO) return null
  return redondear(n)
}
