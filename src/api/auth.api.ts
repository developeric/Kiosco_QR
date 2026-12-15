import { pedir } from './cliente'
import type { Usuario } from '../types'

export const listarUsuarios = () => pedir<Usuario[]>('/auth/usuarios')

export const login = (usuarioId: number, pin: string) =>
  pedir<{ token: string; usuario: Usuario }>('/auth/login', { method: 'POST', body: { usuarioId, pin } })
