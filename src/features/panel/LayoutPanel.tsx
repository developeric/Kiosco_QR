// Estructura del panel del dueño: encabezado, estado de la caja, período elegido y menú
// (abajo en el celular, a la izquierda en la PC).
import { useEffect, useState } from 'react'
import { LuArrowLeft, LuShoppingCart } from 'react-icons/lu'
import { Link, Outlet, useLocation } from 'react-router-dom'
import * as api from '../../api/panel.api'
import SelectorSemana from '../../components/SelectorSemana'
import { useDatos } from '../../hooks/useDatos'
import { rangoInicial, type Rango } from '../../utils/fechas'
import AvisoPendientes from './AvisoPendientes'
import BarraInferior from './BarraInferior'
import EstadoKiosco from './EstadoKiosco'

const TITULOS: Record<string, string> = {
  '/panel': 'Resumen',
  '/panel/ventas': 'Ventas',
  '/panel/productos': 'Productos',
  '/panel/turnos': 'Caja y turnos',
  '/panel/precios': 'Cambios de precio',
  '/panel/fiados': 'Fiados',
}
// Pantallas donde se elige la semana y el día (fiados muestra todo lo que se debe, sin período)
const CON_PERIODO = ['/panel', '/panel/ventas', '/panel/productos', '/panel/turnos', '/panel/precios']
const SEGUNDOS_ACTUALIZAR = 60

// onVolver: solo si el dueño no tiene un turno propio abierto (sale a la pantalla de ingreso sin abrir y cerrar un turno)
export default function LayoutPanel({ onVolver }: { onVolver?: () => void }) {
  const { pathname } = useLocation()
  const [rango, setRango] = useState<Rango>(rangoInicial)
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

  // Inventario y Administración tienen su propio encabezado: solo les sumamos el menú
  // (lateral en la PC, de abajo en el celular).
  if (!pathname.startsWith('/panel')) {
    return (
      <div className="min-h-screen">
        <Outlet context={{ rango, version }} />
        {/* Los menús (lateral en la PC, de abajo en el celular) se ponen en App.tsx */}
      </div>
    )
  }

  return (
    // Celular: una columna angosta con menú abajo. Desde lg (PC): menú lateral y contenido ancho.
    <div className="min-h-screen">
      <div className="mx-auto max-w-xl pb-24 lg:max-w-6xl lg:px-4 lg:pb-10">
        <header className="sticky top-0 z-20 bg-fondo/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur lg:px-0 lg:pt-6">
          <div className="mb-2 flex items-center justify-between">
            <h1 className="text-2xl font-bold">{TITULOS[pathname] ?? 'Kiosco'}</h1>
            {/* Celular: un solo acceso para volver a vender. En la PC está en el menú lateral */}
            <div className="flex items-center gap-2 lg:hidden">
              {onVolver && (
                <button onClick={onVolver} className="flex h-10 items-center gap-2 rounded-lg bg-superficie-alt px-4 text-sm font-medium hover:bg-superficie-hover">
                  <LuArrowLeft /> Volver
                </button>
              )}
              <Link to="/caja" className="flex h-10 items-center gap-2 rounded-lg bg-superficie-alt px-4 text-sm font-medium hover:bg-superficie-hover">
                <LuShoppingCart /> Venta
              </Link>
            </div>
          </div>
          {estado && <EstadoKiosco estado={estado} />}
          {!estado && error && <p className="text-xs text-red-600 dark:text-red-400">{error.message}</p>}
          {CON_PERIODO.includes(pathname) && (
            <div className="mt-3 lg:mx-auto lg:max-w-3xl">
              <SelectorSemana rango={rango} onCambiar={setRango} />
            </div>
          )}
        </header>

        <main className="px-4 lg:px-0">
          <AvisoPendientes activo={pathname === '/panel'} />
          <Outlet context={{ rango, version }} />
        </main>
      </div>
      <BarraInferior />
    </div>
  )
}
