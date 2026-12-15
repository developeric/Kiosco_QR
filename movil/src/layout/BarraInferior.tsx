// Menú de abajo (como en cualquier app de celular). En pantallas grandes se oculta y se usa el lateral.
import { LuBanknote, LuChartColumn, LuNotebookPen, LuPackage, LuReceipt } from 'react-icons/lu'
import { NavLink } from 'react-router-dom'

export const PESTANAS = [
  { a: '/', texto: 'Resumen', icono: <LuChartColumn /> },
  { a: '/ventas', texto: 'Ventas', icono: <LuReceipt /> },
  { a: '/productos', texto: 'Productos', icono: <LuPackage /> },
  { a: '/turnos', texto: 'Caja', icono: <LuBanknote /> },
  { a: '/fiados', texto: 'Fiados', icono: <LuNotebookPen /> },
]

export default function BarraInferior() {
  return (
    // pb-[env(safe-area-inset-bottom)]: deja lugar para la barra de gestos de iPhone/Android
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t lg:hidden border-borde bg-superficie pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {PESTANAS.map((p) => (
          <li key={p.a}>
            <NavLink
              to={p.a}
              end={p.a === '/'} // "/" solo se marca en la página de inicio, no en todas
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
