// Gestión de empleados (solo el dueño)
import { pedir } from './cliente'
import type { Usuario, UsuarioAdmin } from '../types'

export const listar = () => pedir<UsuarioAdmin[]>('/usuarios')

export const crearEmpleado = (nombre: string, pin: string) =>
  pedir<Usuario>('/usuarios', { method: 'POST', body: { nombre, pin } })

export const resetearPin = (id: number, pin: string) => pedir<{ ok: boolean }>(`/usuarios/${id}/pin`, { method: 'PATCH', body: { pin } })

export const desbloquear = (id: number) => pedir<{ ok: boolean }>(`/usuarios/${id}/desbloquear`, { method: 'POST' })

export const darDeBaja = (id: number) => pedir<{ ok: boolean }>(`/usuarios/${id}`, { method: 'DELETE' })

// El dueño entra con la sesión del empleado (sin saber su PIN)
export const entrarComo = (id: number) => pedir<{ token: string; usuario: Usuario }>(`/usuarios/${id}/entrar`, { method: 'POST' })
