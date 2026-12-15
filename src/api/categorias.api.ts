import { pedir } from './cliente'
import type { Categoria } from '../types'

export const listar = () => pedir<Categoria[]>('/categorias')

// Si ya existe una categoría con ese nombre, el servidor devuelve la existente.
export const crear = (nombre: string) => pedir<Categoria>('/categorias', { method: 'POST', body: { nombre } })
