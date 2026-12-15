// Backups y copia a la nube (solo el dueño)
import { pedir } from './cliente'
import type { EstadoSistema } from '../types'

export const estado = () => pedir<EstadoSistema>('/sistema/estado')

export const hacerBackup = () => pedir<{ ok: boolean; archivo: string; bytes: number }>('/sistema/backup', { method: 'POST' })

export const sincronizar = () => pedir<{ ok: boolean; filas: number }>('/sistema/sincronizar', { method: 'POST' })
