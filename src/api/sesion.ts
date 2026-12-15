// Guarda la sesión en el navegador.
// localStorage guarda datos que sobreviven a recargar la página: así no hay que
// poner el PIN cada vez que se recarga.
import type { Usuario } from '../types'

const CLAVE_TOKEN = 'kiosco_token'
const CLAVE_USUARIO = 'kiosco_usuario'

export function guardarSesion(token: string, usuario: Usuario) {
  localStorage.setItem(CLAVE_TOKEN, token)
  // localStorage solo guarda texto: JSON.stringify convierte el objeto en texto.
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario))
}

export function leerSesion(): Usuario | null {
  const usuario = localStorage.getItem(CLAVE_USUARIO)
  // JSON.parse hace lo inverso: de texto a objeto.
  return usuario && leerToken() ? JSON.parse(usuario) : null
}

export const leerToken = () => localStorage.getItem(CLAVE_TOKEN)

// Reemplaza solo el token (por ejemplo, después de cambiar el PIN)
export const guardarToken = (token: string) => localStorage.setItem(CLAVE_TOKEN, token)

export function borrarSesion() {
  localStorage.removeItem(CLAVE_TOKEN)
  localStorage.removeItem(CLAVE_USUARIO)
}
