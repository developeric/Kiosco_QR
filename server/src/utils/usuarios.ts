// Validaciones de nombre de usuario y PIN (las usan varias rutas).
import { ErrorHttp } from './ErrorHttp.js'

// PIN: solo números, de 4 a 6 dígitos.
export function validarPin(pin: unknown, etiqueta = 'El PIN'): string {
  const texto = String(pin ?? '')
  // Expresión regular: ^ inicio, \d{4,6} entre 4 y 6 dígitos, $ fin.
  if (!/^\d{4,6}$/.test(texto)) throw new ErrorHttp(400, `${etiqueta} tiene que tener de 4 a 6 números`)
  return texto
}

export function validarNombreUsuario(nombre: unknown): string {
  const texto = String(nombre ?? '').trim().replace(/\s+/g, ' ') // saca espacios de más
  if (texto.length < 2) throw new ErrorHttp(400, 'El nombre tiene que tener al menos 2 letras')
  if (texto.length > 40) throw new ErrorHttp(400, 'El nombre puede tener hasta 40 caracteres')
  return texto
}

// Traduce el error de nombre repetido de la base a un mensaje claro.
export function errorNombreRepetido(error: any): never {
  if (error.code === '23505' && String(error.constraint).includes('nombre')) {
    throw new ErrorHttp(409, 'Ya hay un usuario activo con ese nombre')
  }
  throw error
}
