// Barra de arriba: tema y quién atiende a la izquierda; fiados, inventario y cerrar turno.
import { LuBoxes, LuChartColumn, LuLockKeyhole, LuNotebookPen, LuUser } from 'react-icons/lu'
import BotonTema from '../../components/BotonTema'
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

export default function BarraSuperior({ usuario, onCerrarTurno, onFiados, onInventario, onPanel }: Props) {
  return (
    <header className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-2 rounded-xl bg-superficie px-4 py-2 shadow">
      <span className="flex items-center gap-2">
        <BotonTema />
        <LuUser className="text-texto-suave" /> Atendiendo: <b>{usuario.nombre}</b>
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={onFiados} className={SECUNDARIO}>
          <LuNotebookPen className="text-green-600" /> Fiados
        </button>
        {onPanel && (
          <button onClick={onPanel} className={SECUNDARIO}>
            <LuChartColumn /> Panel
          </button>
        )}
        {onInventario && (
          <button onClick={onInventario} className={SECUNDARIO}>
            <LuBoxes /> Inventario
          </button>
        )}
        <button
          onClick={onCerrarTurno}
          className={`${BOTON_CHICO} bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-600 dark:hover:bg-slate-500`}
        >
          <LuLockKeyhole /> Cerrar turno
        </button>
      </div>
    </header>
  )
}
