// Pasos del asistente de primer uso que el dueño omitió y todavía no completó (para avisarle con un tilde rojo).
// Una sola lista compartida: el aviso del panel, los puntos rojos del menú y Ajustes leen lo mismo.
import { useEffect, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import * as configApi from '../api/config.api'
import type { PasoPendiente } from '../api/auth.api'

let actual: PasoPendiente[] = []
const oyentes = new Set<() => void>()

function poner(lista: PasoPendiente[]) {
  if (lista.join() === actual.join()) return
  actual = lista
  oyentes.forEach((o) => o())
}

// Vuelve a preguntar al servidor (se llama sola al cambiar de pantalla, y a mano después de guardar algo)
export async function refrescarPendientes() {
  try {
    poner((await configApi.pendientes()).pendientes)
  } catch {
    /* sin conexión o sin permiso: se deja lo que había */
  }
}

export async function descartarPendiente(clave: PasoPendiente) {
  try {
    poner((await configApi.descartarPendiente(clave)).pendientes)
  } catch {
    /* igual: se vuelve a intentar al tocar de nuevo */
  }
}

// Solo el dueño los ve. Con "activo" en false no pregunta nada.
export function usePendientes(activo: boolean): PasoPendiente[] {
  const { pathname } = useLocation()
  useEffect(() => {
    if (activo) void refrescarPendientes()
  }, [activo, pathname])
  const lista = useSyncExternalStore(
    (cb) => (oyentes.add(cb), () => oyentes.delete(cb)),
    () => actual,
  )
  return activo ? lista : []
}
