// Barra de abajo del celular, la misma en todas las pantallas de trabajo:
//   Fiados · Inventario · Vender · Ajustes · Cerrar turno
// El empleado solo ve lo suyo (Vender, Fiados y Cerrar turno). Cerrar turno solo aparece si tiene un turno propio abierto.
// En la PC (desde lg) se usa el menú lateral y esta barra se oculta.
import { useEffect, type ReactNode } from 'react'
import { LuBoxes, LuLockKeyhole, LuNotebookPen, LuSettings, LuShoppingCart } from 'react-icons/lu'
import { NavLink } from 'react-router-dom'
import { useCierreTurno } from '../features/turnos/useCierreTurno'
import { usePendientes } from '../hooks/usePendientes'
import PuntoRojo from './PuntoRojo'

interface Props {
  esDueno: boolean
  tieneTurno: boolean // el usuario tiene un turno propio abierto
  onTurnoCerrado: () => void
}

const ITEM = 'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] leading-tight whitespace-nowrap'
const ACTIVO = 'font-semibold text-blue-600 dark:text-blue-400'
const NORMAL = 'text-texto-suave'

export default function NavegacionInferior({ esDueno, tieneTurno, onTurnoCerrado }: Props) {
  const cierre = useCierreTurno(onTurnoCerrado)
  // Tilde rojo en lo que el dueño dejó para después en el asistente de primer uso
  const pendientes = usePendientes(esDueno)
  const faltaEnAjustes = pendientes.some((k) => k !== 'categorias')
  const faltaEnInventario = pendientes.includes('categorias')

  // Mientras la barra está, las pantallas dejan lugar abajo para que no tape el final (ver .con-nav-inferior en index.css)
  useEffect(() => {
    document.body.classList.add('con-nav-inferior')
    return () => document.body.classList.remove('con-nav-inferior')
  }, [])

  const enlace = (a: string, texto: string, icono: ReactNode, pendiente = false) => (
    <NavLink to={a} className={({ isActive }) => `${ITEM} ${isActive ? ACTIVO : NORMAL}`}>
      <span className="relative text-2xl">
        {icono}
        {pendiente && <PuntoRojo />}
      </span>
      {texto}
    </NavLink>
  )

  return (
    <>
      <nav aria-label="Menú principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto flex max-w-xl">
          {enlace('/fiados', 'Fiados', <LuNotebookPen />)}
          {esDueno && enlace('/inventario', 'Inventario', <LuBoxes />, faltaEnInventario)}
          {enlace('/caja', 'Vender', <LuShoppingCart />)}
          {esDueno && enlace('/administracion', 'Ajustes', <LuSettings />, faltaEnAjustes)}
          {tieneTurno && (
            <button onClick={cierre.abrir} className={`${ITEM} ${NORMAL}`}>
              <span className="text-2xl">
                <LuLockKeyhole />
              </span>
              Cerrar turno
            </button>
          )}
        </div>
      </nav>

      {cierre.ventana}
    </>
  )
}
