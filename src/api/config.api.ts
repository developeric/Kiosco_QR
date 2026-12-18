import { pedir } from './cliente'
import type { ConfigKiosco } from '../types'
import type { PasoPendiente } from './auth.api'

export const obtener = () => pedir<ConfigKiosco>('/config')
// whatsapp: undefined = no se toca | '' = borrar el número | texto = guardarlo
export const guardar = (nombre: string, logo: string | null, whatsapp?: string) =>
  pedir<ConfigKiosco>('/config', { method: 'PUT', body: { nombre, logo, whatsapp } })
// El número no es público (no viene en obtener()): solo con la sesión iniciada
export const obtenerWhatsapp = () => pedir<{ whatsapp: string | null }>('/config/whatsapp')

// Pasos del asistente de primer uso que el dueño dejó para después y todavía no hizo
export const pendientes = () => pedir<{ pendientes: PasoPendiente[] }>('/config/pendientes')
export const descartarPendiente = (clave: PasoPendiente) =>
  pedir<{ pendientes: PasoPendiente[] }>('/config/pendientes/descartar', { method: 'POST', body: { clave } })
