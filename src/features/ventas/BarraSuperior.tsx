// Barra de arriba: quién atiende, cambio de tema, cerrar turno y salir.
import { LuBoxes, LuLockKeyhole, LuLogOut, LuUser } from 'react-icons/lu'
import BotonTema from '../../components/BotonTema'
import type { Usuario } from '../../types'

interface Props {
  usuario: Usuario
  onCerrarTurno: () => void
  onSalir: () => void
  onInventario?: () => void // solo llega si es el dueño
}

const BOTON_CHICO = 'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm'

export default function BarraSuperior({ usuario, onCerrarTurno, onSalir, onInventario }: Props) {
  return (
    <header className="mx-auto mb-4 flex max-w-6xl items-center justify-between rounded-xl bg-superficie px-4 py-2 shadow">
      <span className="flex items-center gap-2">
        <LuUser className="text-texto-suave" /> Atendiendo: <b>{usuario.nombre}</b>
      </span>
      <div className="flex items-center gap-2">
        <BotonTema />
        {onInventario && (
          <button onClick={onInventario} className={`${BOTON_CHICO} bg-superficie-alt hover:bg-superficie-hover`}>
            <LuBoxes /> Inventario
          </button>
        )}
        <button
          onClick={onCerrarTurno}
          className={`${BOTON_CHICO} bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-600 dark:hover:bg-slate-500`}
        >
          <LuLockKeyhole /> Cerrar turno
        </button>
        <button onClick={onSalir} className={`${BOTON_CHICO} bg-superficie-alt hover:bg-superficie-hover`}>
          <LuLogOut /> Salir
        </button>
      </div>
    </header>
  )
}
