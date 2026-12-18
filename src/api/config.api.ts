import { pedir } from './cliente'
import type { ConfigKiosco } from '../types'

export const obtener = () => pedir<ConfigKiosco>('/config')
// whatsapp: undefined = no se toca | '' = borrar el número | texto = guardarlo
export const guardar = (nombre: string, logo: string | null, whatsapp?: string) =>
  pedir<ConfigKiosco>('/config', { method: 'PUT', body: { nombre, logo, whatsapp } })
// El número no es público (no viene en obtener()): solo con la sesión iniciada
export const obtenerWhatsapp = () => pedir<{ whatsapp: string | null }>('/config/whatsapp')
