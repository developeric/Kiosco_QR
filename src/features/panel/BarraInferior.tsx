// Menú de abajo (como en cualquier app de celular). En pantallas grandes se oculta y se usa el lateral.
import { LuBanknote, LuChartColumn, LuNotebookPen, LuPackage, LuReceipt, LuTag } from 'react-icons/lu'
import { NavLink } from 'react-router-dom'

export const PESTANAS = [
  { a: '/panel', texto: 'Resumen', icono: <LuChartColumn /> },
  { a: '/panel/ventas', texto: 'Ventas', icono: <LuReceipt /> },
  { a: '/panel/productos', texto: 'Productos', icono: <LuPackage /> },
  { a: '/panel/turnos', texto: 'Caja', icono: <LuBanknote /> },
  { a: '/panel/precios', texto: 'Precios', icono: <LuTag /> },
  { a: '/panel/fiados', texto: 'Fiados', icono: <LuNotebookPen /> },
]

// Fiados no va acá: en el celular el dueño lo tiene en la barra de trabajo.
const EN_BARRA = PESTANAS.filter((p) => p.a !== '/panel/fiados')

export default function BarraInferior() {
  return (
    // pb-[env(safe-area-inset-bottom)]: deja lugar para la barra de gestos de iPhone/Android
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {EN_BARRA.map((p) => (
          <li key={p.a}>
            <NavLink
              to={p.a}
              end={p.a === '/panel'} // "/panel" solo se marca en el resumen, no en todas
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'font-semibold text-blue-600 dark:text-blue-400' : 'text-texto-suave'}`
              }
            >
              <span className="text-xl">{p.icono}</span>
              {p.texto}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
