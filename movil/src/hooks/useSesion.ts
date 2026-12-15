// Quién está logueado. Supabase guarda la sesión en el celular y la renueva sola.
import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useSesion() {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!supabase) return setCargando(false)
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session)
      setCargando(false)
    })
    // Se avisa cada vez que alguien entra, sale o se renueva el permiso
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva))
    return () => data.subscription.unsubscribe()
  }, [])

  const salir = () => supabase?.auth.signOut()
  return { sesion, cargando, salir }
}
