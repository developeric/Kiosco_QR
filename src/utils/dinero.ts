// Todo lo relacionado con mostrar y leer montos de plata vive acá,
// así toda la app usa el mismo formato: $ 1 000 000,50

// Separador de miles: espacio "duro" ( ). Es un espacio que no deja cortar
// el número en dos renglones. Si algún día preferís puntos (1.000.000), cambialo acá.
export const SEPARADOR_MILES = ' '
export const SEPARADOR_DECIMAL = ','

// La base guarda NUMERIC(12,2): hasta 10 dígitos enteros y 2 decimales.
export const MAX_DIGITOS_ENTEROS = 10
export const MONTO_MAXIMO = 9_999_999_999.99 // en JS el "_" solo ayuda a leer el número

// Agrega el separador cada 3 dígitos: "1000000" -> "1 000 000".
// La expresión regular busca posiciones (\B = no al principio) que tengan
// detrás grupos exactos de 3 dígitos hasta el final.
function agruparMiles(enteros: string): string {
  return enteros.replace(/\B(?=(\d{3})+(?!\d))/g, SEPARADOR_MILES)
}

// Número -> texto: 1234567.5 -> "1 234 567,50" | 1400 -> "1 400"
// Si no tiene centavos, no los muestra.
export function formatearNumero(n: number): string {
  // toFixed(2) redondea a 2 decimales y devuelve texto: "1234567.50"
  const [enteros, decimales] = Math.abs(n).toFixed(2).split('.')
  const signo = n < 0 ? '-' : ''
  return signo + agruparMiles(enteros) + (decimales === '00' ? '' : SEPARADOR_DECIMAL + decimales)
}

// Cantidades: hasta 3 decimales y sin ceros de más. 12 -> "12" | 1.2 -> "1,2" | 0.125 -> "0,125"
export function formatearCantidad(n: number): string {
  const [enteros, decimales] = Math.abs(n).toFixed(3).split('.')
  const resto = decimales.replace(/0+$/, '')
  return (n < 0 ? '-' : '') + agruparMiles(enteros) + (resto ? SEPARADOR_DECIMAL + resto : '')
}

// Igual que formatearNumero pero con el "$" adelante.
export function formatearPesos(n: number): string {
  const signo = n < 0 ? '-' : ''
  return `${signo}$${SEPARADOR_MILES}${formatearNumero(Math.abs(n))}`
}

// ---------------------------------------------------------------------
// Lectura de lo que escribe el usuario
// ---------------------------------------------------------------------

// Recibe lo que hay en el input y devuelve la versión "limpia" ("1000000,5"),
// o null si no es un número válido (letras, demasiados decimales, demasiado grande).
//
// Sirve para montos (2 decimales) y para cantidades enteras (decimales: 0).
//
// Acepta tanto "," como "." para los decimales, porque el "." del teclado numérico
// es lo más cómodo. Si se pega un número como "1.000.000,50", entiende que los
// puntos son de miles.
export function normalizarMonto(
  texto: string,
  // Parámetro con valores por defecto: si no se pasa nada, se comporta como monto de plata.
  { decimales: maxDecimales = 2, digitosEnteros = MAX_DIGITOS_ENTEROS } = {},
): string | null {
  const s = texto.replace(/[\s$]/g, '') // \s incluye espacios comunes y duros
  if (s === '') return ''
  if (/[^\d.,]/.test(s)) return null // solo dígitos, puntos y comas

  const comas = (s.match(/,/g) ?? []).length
  const puntos = (s.match(/\./g) ?? []).length
  if (comas > 1) return null

  let posDecimal = -1
  if (comas === 1) {
    posDecimal = s.indexOf(',') // con coma, los puntos son de miles
  } else if (puntos === 1) {
    const digitosDespues = s.length - s.indexOf('.') - 1
    // "1.000" pegado = mil. "1.5" o "1." = decimal.
    posDecimal = digitosDespues === 3 ? -1 : s.indexOf('.')
  } else if (puntos > 1) {
    const ultimo = s.lastIndexOf('.')
    posDecimal = s.length - ultimo - 1 <= 2 ? ultimo : -1
  }

  const tieneDecimal = posDecimal !== -1
  let enteros = (tieneDecimal ? s.slice(0, posDecimal) : s).replace(/\D/g, '') // \D = no dígito
  const decimales = tieneDecimal ? s.slice(posDecimal + 1).replace(/\D/g, '') : ''

  if (tieneDecimal && maxDecimales === 0) return null // cantidades enteras: no se aceptan decimales
  if (decimales.length > maxDecimales) return null
  enteros = enteros.replace(/^0+(?=\d)/, '') // saca ceros a la izquierda: "007" -> "7"
  if (enteros === '' && tieneDecimal) enteros = '0' // ",5" -> "0,5"
  if (enteros.length > digitosEnteros) return null

  return enteros + (tieneDecimal ? ',' + decimales : '')
}

// "1000000,5" -> "1 000 000,5" (para mostrar dentro del input mientras se escribe)
export function formatearEntrada(limpio: string): string {
  if (limpio === '') return ''
  const [enteros, decimales] = limpio.split(',')
  return agruparMiles(enteros) + (decimales !== undefined ? SEPARADOR_DECIMAL + decimales : '')
}

// Para cantidades enteras (stock): INTEGER en la base, con un tope redondo.
export const MAX_DIGITOS_CANTIDAD = 9 // hasta 999 999 999

// "1000000,5" -> 1000000.5 | "" -> null
export function textoANumero(limpio: string): number | null {
  if (limpio === '') return null
  return parseFloat(limpio.replace(',', '.'))
}

// 1000000.5 -> "1 000 000,5" (para cargar un valor que ya existe en un input)
export function numeroAEntrada(n: number | null, decimales = 2): string {
  if (n === null) return ''
  return decimales > 2 ? formatearCantidad(n) : formatearNumero(n)
}
