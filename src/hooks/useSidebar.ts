// Si el menú lateral de la PC está abierto o oculto. Se recuerda en el aparato.
import { useSyncExternalStore } from 'react'

const CLAVE = 'kiosco_sidebar_oculto'
let oculto = typeof localStorage !== 'undefined' && localStorage.getItem(CLAVE) === '1'
const oyentes = new Set<() => void>()

export function alternarSidebar() {
  oculto = !oculto
  try {
    localStorage.setItem(CLAVE, oculto ? '1' : '0')
  } catch {
    /* sin almacenamiento: vale mientras la página siga abierta */
  }
  oyentes.forEach((o) => o())
}

export function useSidebar() {
  const estaOculto = useSyncExternalStore(
    (cb) => (oyentes.add(cb), () => oyentes.delete(cb)),
    () => oculto,
  )
  return { abierto: !estaOculto, alternar: alternarSidebar }
}
