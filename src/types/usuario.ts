// "type" con "|" crea un tipo que solo acepta esos valores exactos.
export type Rol = 'dueno' | 'empleado'

export interface Usuario {
  id: number
  nombre: string
  rol: Rol
}
