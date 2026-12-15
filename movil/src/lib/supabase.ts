// Conexión con Supabase. Usa la "publishable key" (pública): no da acceso a nada por sí sola,
// los datos se leen con funciones que exigen estar logueado como el dueño (db/supabase_movil.sql).
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const configurado = Boolean(url && clave)

// Si falta el .env, "supabase" queda en null y App muestra un aviso en vez de romperse.
export const supabase = configurado
  ? createClient(url!, clave!, {
      auth: {
        persistSession: true, // la sesión queda guardada en el celular: no pide la contraseña cada vez
        autoRefreshToken: true, // renueva el permiso solo, sin que el dueño haga nada
      },
    })
  : null
