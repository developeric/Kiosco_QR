// Cartel de aviso verde (ok) o rojo (error), con ícono.
import { LuCircleAlert, LuCircleCheck } from 'react-icons/lu'

export type TipoMensaje = 'ok' | 'error'

// Clases por tipo; "dark:" define cómo se ve en modo oscuro.
const ESTILOS: Record<TipoMensaje, string> = {
  ok: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

interface Props {
  tipo: TipoMensaje
  texto: string
  className?: string
  accion?: { texto: string; onClick: () => void } // ej.: "Deshacer"
}

export default function Mensaje({ tipo, texto, className = '', accion }: Props) {
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={`mensaje-entra flex items-center gap-2 rounded p-2 text-sm font-medium ${ESTILOS[tipo]} ${className}`}>
      {/* "shrink-0" evita que el ícono se achique si el texto es largo */}
      {tipo === 'ok' ? <LuCircleCheck className="shrink-0" /> : <LuCircleAlert className="shrink-0" />}
      <span className="min-w-0 flex-1">{texto}</span>
      {accion && (
        <button type="button" onClick={accion.onClick} className="-my-1 -mr-1 h-11 shrink-0 rounded px-3 font-bold underline">
          {accion.texto}
        </button>
      )}
    </p>
  )
}
