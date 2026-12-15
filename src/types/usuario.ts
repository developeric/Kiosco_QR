// "type" con "|" crea un tipo que solo acepta esos valores exactos.
export type Rol = 'dueno' | 'empleado'

export interface Usuario {
  id: number
  nombre: string
  rol: Rol
}

// Lo que ve el dueño en Administración > Empleados
export interface UsuarioAdmin extends Usuario {
  activo: boolean
  creadoEn: string
  intentosFallidos: number
  segundosBloqueo: number // > 0 = está bloqueado por PIN incorrecto
}
