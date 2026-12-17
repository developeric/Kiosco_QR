// Barra de arriba de la caja.
//   - PC: quién atiende y todas las acciones a la vista (fiados, panel, inventario, cerrar turno).
//   - Celular: una sola fila con quién atiende, el Panel (dueño) y el modo oscuro; lo demás va en la barra de abajo.
import type { ReactNode } from 'react'
import { LuBoxes, LuChartColumn, LuLockKeyhole, LuMoon, LuNotebookPen, LuSun, LuUser } from 'react-icons/lu'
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

interface Accion {
  clave: string
  texto: string
  icono: ReactNode
  onClick: () => void
}

export default function BarraSuperior({ usuario, onCerrarTurno, onFiados, onInventario, onPanel }: Props) {
  const { tema, alternar } = useTema()
  const oscuro = tema === 'oscuro'

  // Las acciones se definen una vez y se usan en las dos versiones (PC y celular)
  const acciones: Accion[] = [
    { clave: 'fiados', texto: 'Fiados', icono: <LuNotebookPen className="text-green-600" />, onClick: onFiados },
    ...(onPanel ? [{ clave: 'panel', texto: 'Panel', icono: <LuChartColumn />, onClick: onPanel }] : []),
    ...(onInventario ? [{ clave: 'inventario', texto: 'Inventario', icono: <LuBoxes />, onClick: onInventario }] : []),
  ]

  return (
    <header className="relative mx-auto mb-4 max-w-6xl rounded-xl bg-superficie px-4 py-2 shadow">
      {/* ----- Celular: una fila. Fiados, Inventario, Ajustes y Cerrar turno están en la barra de abajo ----- */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <LuUser className="shrink-0 text-texto-suave" />
          {/* Sin el prefijo "Atendiendo:" para que el nombre entre completo; los lectores de pantalla lo siguen leyendo */}
          <span className="truncate">
            <span className="sr-only">Atendiendo: </span>
            <b>{usuario.nombre}</b>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {onPanel && (
            <button onClick={onPanel} className="flex h-11 items-center gap-2 rounded-lg bg-superficie-alt px-3 hover:bg-superficie-hover">
              <LuChartColumn /> Panel
            </button>
          )}
          <button
            onClick={alternar}
            aria-label={oscuro ? 'Pasar a modo claro' : 'Pasar a modo oscuro'}
            className="grid size-11 place-items-center rounded-lg bg-superficie-alt text-xl hover:bg-superficie-hover"
          >
            {oscuro ? <LuSun /> : <LuMoon />}
          </button>
        </span>
      </div>

      {/* ----- PC: todo a la vista ----- */}
      <div className="hidden flex-wrap items-center justify-between gap-2 md:flex">
        <span className="flex items-center gap-2">
          <BotonTema />
          <LuUser className="text-texto-suave" /> Atendiendo: <b>{usuario.nombre}</b>
        </span>
        {/* Con el menú lateral abierto (desde lg) estos botones se esconden: ya están ahí */}
        <div className="acciones-pc flex flex-wrap items-center gap-2">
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
