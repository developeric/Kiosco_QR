// Estructura común: encabezado, franja de estado, el período elegido y el menú de abajo.
import { useEffect, useState } from 'react'
import { LuLogOut, LuRefreshCw } from 'react-icons/lu'
import { Outlet, useLocation } from 'react-router-dom'
import * as api from '../api/movil.api'
import SinPermiso from '../features/auth/SinPermiso'
import BotonTema from '../components/BotonTema'
import SelectorPeriodo from '../components/SelectorPeriodo'
import { useDatos } from '../hooks/useDatos'
import { rangoDe, type Rango } from '../lib/fechas'
import BarraInferior from './BarraInferior'
import EstadoKiosco from './EstadoKiosco'

const TITULOS: Record<string, string> = {
  '/': 'Resumen',
  '/ventas': 'Ventas',
  '/productos': 'Productos',
  '/turnos': 'Caja y turnos',
  '/fiados': 'Fiados',
}
// Pantallas donde tiene sentido elegir un período (turnos y fiados muestran todo)
const CON_PERIODO = ['/', '/ventas', '/productos']
const SEGUNDOS_ACTUALIZAR = 60

export default function Layout({ email, onSalir }: { email?: string; onSalir: () => void }) {
  const { pathname } = useLocation()
  const [rango, setRango] = useState<Rango>(() => rangoDe('hoy'))
  const [version, setVersion] = useState(0)

  // Actualiza solo cada minuto (si la app está a la vista) y al volver a abrirla
  useEffect(() => {
    const actualizar = () => document.visibilityState === 'visible' && setVersion((v) => v + 1)
    const reloj = setInterval(actualizar, SEGUNDOS_ACTUALIZAR * 1000)
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [])

  const { datos: estado, error } = useDatos(api.estado, [version])

  // El email entró a Supabase pero no es el del dueño
  if (error instanceof api.ErrorNoAutorizado) return <SinPermiso email={email} onSalir={onSalir} />

  return (
    <div className="mx-auto min-h-screen max-w-xl pb-24">
      <header className="sticky top-0 z-20 bg-fondo/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <h1 className="text-2xl font-bold">{TITULOS[pathname] ?? 'Kiosco'}</h1>
          <div className="flex items-center">
            <button
              onClick={() => setVersion((v) => v + 1)}
              title="Actualizar"
              aria-label="Actualizar"
              className="rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover"
            >
              <LuRefreshCw />
            </button>
            <BotonTema />
            <button
              onClick={() => window.confirm('¿Cerrar sesión en este celular?') && onSalir()}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover"
            >
              <LuLogOut />
            </button>
          </div>
        </div>
        {estado && <EstadoKiosco estado={estado} />}
        {!estado && error && <p className="text-xs text-red-600 dark:text-red-400">{error.message}</p>}
        {CON_PERIODO.includes(pathname) && (
          <div className="mt-3">
            <SelectorPeriodo rango={rango} onCambiar={setRango} />
          </div>
        )}
      </header>

      <main className="px-4">
        <Outlet context={{ rango, version }} />
      </main>
      <BarraInferior />
    </div>
  )
}
