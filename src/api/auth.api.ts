import { pedir } from './cliente'
import type { Usuario } from '../types'

type Sesion = { token: string; usuario: Usuario }

// ¿Hay que crear el dueño? (primera vez que se abre la app)
export const estado = () => pedir<{ necesitaDueno: boolean }>('/auth/estado')

export interface DatosKiosco {
  nombre: string // vacío si se omitió el paso (queda "Mi kiosco")
  logo: string | null
  whatsapp: string
}

// Lo que se puede dejar para después en el asistente de primer uso
export type PasoPendiente = 'local' | 'whatsapp' | 'logo' | 'categorias'

// "kiosco", "categorias" y "omitidos" (opcionales): lo que carga el asistente de primer uso
export const crearDueno = (nombre: string, pin: string, kiosco?: DatosKiosco, categorias?: string[], omitidos?: PasoPendiente[]) =>
  pedir<Sesion>('/auth/crear-dueno', { method: 'POST', body: { nombre, pin, kiosco, categorias, omitidos } })

export const listarUsuarios = () => pedir<Usuario[]>('/auth/usuarios')

export const login = (usuarioId: number, pin: string) =>
  pedir<Sesion>('/auth/login', { method: 'POST', body: { usuarioId, pin } })

// Devuelve un token nuevo (las otras sesiones abiertas de este usuario se cierran)
export const cambiarMiPin = (pinActual: string, pinNuevo: string) =>
  pedir<{ token: string }>('/auth/mi-pin', { method: 'PATCH', body: { pinActual, pinNuevo } })
