// Nombre y logo del kiosco, disponibles en cualquier pantalla.
// Se guardan también en el dispositivo: así se ven al instante (y sin internet) al abrir la app.
import { useEffect, useSyncExternalStore } from 'react'
import * as configApi from '../api/config.api'
import type { ConfigKiosco } from '../types'

const CLAVE = 'kiosco_config'
const POR_DEFECTO: ConfigKiosco = { nombre: 'Mi kiosco', logo: null }

function leer(): ConfigKiosco {
  try {
    return { ...POR_DEFECTO, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }
  } catch {
    return POR_DEFECTO
  }
}

let actual = leer()
const oyentes = new Set<() => void>()
let pedida = false

export function aplicarConfig(c: ConfigKiosco) {
  actual = c
  try {
    localStorage.setItem(CLAVE, JSON.stringify(c))
  } catch {
    /* sin espacio: se sigue usando en memoria */
  }
  document.title = c.nombre
  oyentes.forEach((o) => o())
}

// Se pide una sola vez por apertura de la app; si no hay conexión queda lo último guardado.
export function cargarConfig() {
  if (pedida) return
  pedida = true
  configApi.obtener().then(aplicarConfig).catch(() => (pedida = false))
}

export function useConfigKiosco() {
  useEffect(cargarConfig, [])
  return useSyncExternalStore(
    (cb) => (oyentes.add(cb), () => oyentes.delete(cb)),
    () => actual,
  )
}
