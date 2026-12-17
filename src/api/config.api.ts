import { pedir } from './cliente'
import type { ConfigKiosco } from '../types'

export const obtener = () => pedir<ConfigKiosco>('/config')
export const guardar = (nombre: string, logo: string | null) => pedir<ConfigKiosco>('/config', { method: 'PUT', body: { nombre, logo } })
