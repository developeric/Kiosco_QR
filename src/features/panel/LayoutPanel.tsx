// Estructura del panel del dueño: encabezado, estado de la caja, período elegido y menú
// (abajo en el celular, a la izquierda en la PC).
import { useEffect, useState } from 'react'
import { LuLogOut, LuRefreshCw } from 'react-icons/lu'
import { Link, Outlet, useLocation } from 'react-router-dom'
import * as api from '../../api/panel.api'
import BotonTema from '../../components/BotonTema'
import SelectorPeriodo from '../../components/SelectorPeriodo'
import { useDatos } from '../../hooks/useDatos'
import { rangoDe, type Rango } from '../../utils/fechas'
import { ACCESOS } from './accesos'
import BarraInferior from './BarraInferior'
import BarraLateral from './BarraLateral'
import EstadoKiosco from './EstadoKiosco'

const TITULOS: Record<string, string> = {
  '/panel': 'Resumen',
  '/panel/ventas': 'Ventas',
  '/panel/productos': 'Productos',
  '/panel/turnos': 'Caja y turnos',
  '/panel/fiados': 'Fiados',
}
// Pantallas donde tiene sentido elegir un período (turnos y fiados muestran todo)
const CON_PERIODO = ['/panel', '/panel/ventas', '/panel/productos']
const SEGUNDOS_ACTUALIZAR = 60
const BOTON_ICONO = 'rounded-lg p-1.5 text-lg text-texto-suave hover:bg-superficie-hover'

export default function LayoutPanel({ nombre, onSalir }: { nombre: string; onSalir: () => void }) {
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

  // Inventario y Administración tienen su propio encabezado: solo les sumamos el menú
  // (lateral en la PC, de abajo en el celular).
  if (!pathname.startsWith('/panel')) {
    return (
      <div className="min-h-screen lg:pl-60">
        <BarraLateral nombre={nombre} onActualizar={() => setVersion((v) => v + 1)} onSalir={onSalir} />
        <Outlet context={{ rango, version }} />
        {/* La barra de abajo de estas pantallas es NavegacionInferior (se pone en App.tsx) */}
      </div>
    )
  }

  return (
    // Celular: una columna angosta con menú abajo. Desde lg (PC): menú lateral y contenido ancho.
    <div className="min-h-screen lg:pl-60">
      <BarraLateral nombre={nombre} onActualizar={() => setVersion((v) => v + 1)} onSalir={onSalir} />
      <div className="mx-auto max-w-xl pb-24 lg:max-w-6xl lg:px-4 lg:pb-10">
        <header className="sticky top-0 z-20 bg-fondo/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur lg:px-0 lg:pt-6">
          <div className="mb-2 flex items-center justify-between">
            <h1 className="text-2xl font-bold">{TITULOS[pathname] ?? 'Kiosco'}</h1>
            <div className="flex items-center lg:hidden">
              {/* En el celular, los accesos a vender / inventario / administración van acá */}
              {ACCESOS.map((a) => (
                <Link key={a.a} to={a.a} title={a.texto} aria-label={a.texto} className={BOTON_ICONO}>
                  {a.icono}
                </Link>
              ))}
              <button onClick={() => setVersion((v) => v + 1)} title="Actualizar" aria-label="Actualizar" className={BOTON_ICONO}>
                <LuRefreshCw />
              </button>
              <BotonTema />
              <button
                onClick={() => window.confirm('¿Cerrar sesión en este celular?') && onSalir()}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className={BOTON_ICONO}
              >
                <LuLogOut />
              </button>
            </div>
          </div>
          {estado && <EstadoKiosco estado={estado} />}
          {!estado && error && <p className="text-xs text-red-600 dark:text-red-400">{error.message}</p>}
          {CON_PERIODO.includes(pathname) && (
            <div className="mt-3 lg:max-w-md">
              <SelectorPeriodo rango={rango} onCambiar={setRango} />
            </div>
          )}
        </header>

        <main className="px-4 lg:px-0">
          <Outlet context={{ rango, version }} />
        </main>
      </div>
      <BarraInferior />
    </div>
  )
}
