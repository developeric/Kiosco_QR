import { pedir } from './cliente'
import type { Usuario } from '../types'

type Sesion = { token: string; usuario: Usuario }

// ¿Hay que crear el dueño? (primera vez que se abre la app)
export const estado = () => pedir<{ necesitaDueno: boolean }>('/auth/estado')

export interface DatosKiosco {
  nombre: string
  logo: string | null
  whatsapp: string
}

// "kiosco" (opcional): los datos del local que carga el asistente de primer uso
export const crearDueno = (nombre: string, pin: string, kiosco?: DatosKiosco) =>
  pedir<Sesion>('/auth/crear-dueno', { method: 'POST', body: { nombre, pin, kiosco } })

export const listarUsuarios = () => pedir<Usuario[]>('/auth/usuarios')

export const login = (usuarioId: number, pin: string) =>
  pedir<Sesion>('/auth/login', { method: 'POST', body: { usuarioId, pin } })

// Devuelve un token nuevo (las otras sesiones abiertas de este usuario se cierran)
export const cambiarMiPin = (pinActual: string, pinNuevo: string) =>
  pedir<{ token: string }>('/auth/mi-pin', { method: 'PATCH', body: { pinActual, pinNuevo } })
