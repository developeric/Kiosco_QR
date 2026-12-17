// Menú lateral para pantallas grandes (PC y tablet horizontal). En el celular se usa BarraInferior.
import { LuLogOut, LuRefreshCw } from 'react-icons/lu'
import { NavLink } from 'react-router-dom'
import BotonTema from '../../components/BotonTema'
import LogoKiosco from '../../components/LogoKiosco'
import { useConfigKiosco } from '../../hooks/useConfigKiosco'
import { ACCESOS } from './accesos'
import { PESTANAS } from './BarraInferior'

interface Props {
  nombre: string
  onActualizar: () => void
  onSalir: () => void
}

const clase = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
    isActive ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' : 'text-texto-suave hover:bg-superficie-hover'
  }`

export default function BarraLateral({ nombre, onActualizar, onSalir }: Props) {
  const { nombre: nombreKiosco } = useConfigKiosco()
  return (
    // hidden lg:flex: solo aparece desde 1024px de ancho
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-borde bg-superficie lg:flex">
      <div className="flex min-w-0 items-center gap-2 px-5 py-5 text-xl font-bold">
        <LogoKiosco className="size-8" /> <span className="line-clamp-2 text-lg leading-tight break-words">{nombreKiosco}</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3">
        <ul className="space-y-1">
          {PESTANAS.map((p) => (
            <li key={p.a}>
              <NavLink to={p.a} end={p.a === '/panel'} className={clase}>
                <span className="text-lg">{p.icono}</span>
                {p.texto}
              </NavLink>
            </li>
          ))}
        </ul>
        <p className="mt-5 mb-1 px-3 text-xs font-semibold tracking-wide text-texto-tenue uppercase">Gestión</p>
        <ul className="space-y-1">
          {ACCESOS.map((p) => (
            <li key={p.a}>
              <NavLink to={p.a} className={clase}>
                <span className="text-lg">{p.icono}</span>
                {p.texto}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-borde p-3">
        <p className="mb-2 truncate px-2 text-xs text-texto-tenue">{nombre}</p>
        <div className="flex items-center justify-between">
          <button onClick={onActualizar} title="Actualizar" aria-label="Actualizar" className="rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover">
            <LuRefreshCw />
          </button>
          <BotonTema />
          <button
            onClick={() => window.confirm('¿Cerrar sesión?') && onSalir()}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover"
          >
            <LuLogOut />
          </button>
        </div>
      </div>
    </aside>
  )
}
