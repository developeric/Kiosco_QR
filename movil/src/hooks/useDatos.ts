// Pide datos y maneja "cargando" y "error". Se vuelve a pedir cuando cambia algo de "deps"
// (el período elegido, o el contador de actualización). Al repetir el pedido NO borra lo que
// ya se estaba mostrando: la pantalla no parpadea.
import { useEffect, useState } from 'react'

export function useDatos<T>(pedir: () => Promise<T>, deps: unknown[]) {
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vigente = true // si el componente se va (o cambian las deps) antes de la respuesta, se ignora
    setCargando(true)
    pedir()
      .then((d) => {
        if (!vigente) return
        setDatos(d)
        setError(null)
      })
      .catch((e: Error) => vigente && setError(e))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, deps)

  return { datos, error, cargando }
}
