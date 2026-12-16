// Muestra "cargando", el error, o el contenido según cómo viene el pedido de datos.
// Si ya había datos y una actualización falla, sigue mostrando los datos viejos con un aviso chico.
import { LuLoader, LuWifiOff } from 'react-icons/lu'
import type { ReactNode } from 'react'

interface Props<T> {
  datos: T | null
  error: Error | null
  cargando: boolean
  children: (datos: T) => ReactNode
}

export default function Cargable<T>({ datos, error, cargando, children }: Props<T>) {
  if (!datos) {
    if (error) {
      return (
        <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300">
          <p className="flex items-center gap-2 font-semibold">
            <LuWifiOff /> No se pudieron cargar los datos
          </p>
          <p className="mt-1">{error.message}</p>
        </div>
      )
    }
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-texto-tenue">
        <LuLoader className="animate-spin" /> Cargando…
      </div>
    )
  }
  return (
    <>
      {error && !cargando && (
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          <LuWifiOff /> No se pudo actualizar ({error.message}). Mostrando lo último que se vio.
        </p>
      )}
      {children(datos)}
    </>
  )
}
