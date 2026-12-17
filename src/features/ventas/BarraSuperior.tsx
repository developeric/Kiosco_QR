// Barra de arriba de la caja.
//   - PC: quién atiende y todas las acciones a la vista (fiados, panel, inventario, cerrar turno).
//   - Celular: una sola fila con quién atiende y un botón "Menú" que agrupa lo que se usa poco,
//     así la pantalla queda para vender.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LuBoxes, LuChartColumn, LuLockKeyhole, LuMenu, LuMoon, LuNotebookPen, LuSun, LuUser, LuX } from 'react-icons/lu'
import BotonTema from '../../components/BotonTema'
import { useTema } from '../../hooks/useTema'
import type { Usuario } from '../../types'

interface Props {
  usuario: Usuario
  onCerrarTurno: () => void
  onFiados: () => void
  onInventario?: () => void // solo llega si es el dueño
  onPanel?: () => void // solo llega si es el dueño
}

const BOTON_CHICO = 'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm'
const SECUNDARIO = `${BOTON_CHICO} bg-superficie-alt hover:bg-superficie-hover`
// Cada opción del menú del celular mide 48 px de alto: se toca con el pulgar sin errar
const ITEM_MENU = 'flex h-12 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-superficie-alt'

interface Accion {
  clave: string
  texto: string
  icono: ReactNode
  onClick: () => void
}

export default function BarraSuperior({ usuario, onCerrarTurno, onFiados, onInventario, onPanel }: Props) {
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef<HTMLDivElement>(null)
  const { tema, alternar } = useTema()
  const oscuro = tema === 'oscuro'

  // El menú se cierra al tocar afuera o con Escape
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false)
    }
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', escape)
    }
  }, [abierto])

  // Las acciones se definen una vez y se usan en las dos versiones (PC y celular)
  const acciones: Accion[] = [
    { clave: 'fiados', texto: 'Fiados', icono: <LuNotebookPen className="text-green-600" />, onClick: onFiados },
    ...(onPanel ? [{ clave: 'panel', texto: 'Panel', icono: <LuChartColumn />, onClick: onPanel }] : []),
    ...(onInventario ? [{ clave: 'inventario', texto: 'Inventario', icono: <LuBoxes />, onClick: onInventario }] : []),
  ]

  const elegir = (accion: () => void) => {
    setAbierto(false)
    accion()
  }

  return (
    <header ref={contenedor} className="relative mx-auto mb-4 max-w-6xl rounded-xl bg-superficie px-4 py-2 shadow">
      {/* ----- Celular: una fila ----- */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <LuUser className="shrink-0 text-texto-suave" />
          {/* Sin el prefijo "Atendiendo:" para que el nombre entre completo; los lectores de pantalla lo siguen leyendo */}
          <span className="truncate">
            <span className="sr-only">Atendiendo: </span>
            <b>{usuario.nombre}</b>
          </span>
        </span>
        <button
          onClick={() => setAbierto((a) => !a)}
          aria-haspopup="menu"
          aria-expanded={abierto}
          className="flex h-11 shrink-0 items-center gap-2 rounded-lg bg-superficie-alt px-3 hover:bg-superficie-hover"
        >
          {abierto ? <LuX /> : <LuMenu />} Menú
        </button>
      </div>

      {abierto && (
        <div role="menu" className="absolute top-full right-0 left-0 z-40 mt-2 rounded-xl bg-superficie p-1 shadow-xl ring-1 ring-borde md:hidden">
          {acciones.map((a) => (
            <button key={a.clave} role="menuitem" onClick={() => elegir(a.onClick)} className={ITEM_MENU}>
              <span className="text-xl">{a.icono}</span> {a.texto}
            </button>
          ))}
          <button role="menuitem" onClick={alternar} className={ITEM_MENU}>
            <span className="text-xl text-texto-suave">{oscuro ? <LuSun /> : <LuMoon />}</span> {oscuro ? 'Modo claro' : 'Modo oscuro'}
          </button>
          <div className="my-1 border-t border-borde" />
          <button role="menuitem" onClick={() => elegir(onCerrarTurno)} className={`${ITEM_MENU} font-semibold`}>
            <span className="text-xl">
              <LuLockKeyhole />
            </span>{' '}
            Cerrar turno
          </button>
        </div>
      )}

      {/* ----- PC: todo a la vista ----- */}
      <div className="hidden flex-wrap items-center justify-between gap-2 md:flex">
        <span className="flex items-center gap-2">
          <BotonTema />
          <LuUser className="text-texto-suave" /> Atendiendo: <b>{usuario.nombre}</b>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {acciones.map((a) => (
            <button key={a.clave} onClick={a.onClick} className={SECUNDARIO}>
              {a.icono} {a.texto}
            </button>
          ))}
          <button
            onClick={onCerrarTurno}
            className={`${BOTON_CHICO} bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-600 dark:hover:bg-slate-500`}
          >
            <LuLockKeyhole /> Cerrar turno
          </button>
        </div>
      </div>
    </header>
  )
}
