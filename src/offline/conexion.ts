// ¿Hay internet? El navegador a veces dice "conectado" estando sin señal real (wifi sin salida), por eso
// se confía más en lo que pasa con los pedidos: si uno falla por red, estamos sin conexión; si uno funciona, volvió.
import { useSyncExternalStore } from 'react'

// Kiosco instalado en una PC (se abre en localhost): el servidor está en la MISMA PC, así que "no hay internet" no
// significa nada para el sistema. Ahí se ignora lo que diga el navegador sobre la red y solo cuenta si el servidor contesta.
const esLocal = typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

let enLinea = esLocal || typeof navigator === 'undefined' ? true : navigator.onLine
const oyentes = new Set<() => void>()

export function marcarConexion(valor: boolean) {
  if (enLinea === valor) return
  enLinea = valor
  oyentes.forEach((o) => o())
}

export const hayConexion = () => enLinea

if (typeof window !== 'undefined' && !esLocal) {
  window.addEventListener('online', () => marcarConexion(true))
  window.addEventListener('offline', () => marcarConexion(false))
}

export function useConexion() {
  return useSyncExternalStore(
    (cb) => (oyentes.add(cb), () => oyentes.delete(cb)),
    () => enLinea,
  )
}

// Pregunta al servidor si responde (liviano). Se usa para detectar cuándo volvió internet.
export async function probarConexion(): Promise<boolean> {
  try {
    const c = new AbortController()
    const t = setTimeout(() => c.abort(), 6000)
    const r = await fetch('/api/salud', { cache: 'no-store', signal: c.signal })
    clearTimeout(t)
    marcarConexion(r.ok)
    return r.ok
  } catch {
    marcarConexion(false)
    return false
  }
}
