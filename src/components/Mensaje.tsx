// Cartel de aviso verde (ok) o rojo (error), con ícono.
import { LuCircleAlert, LuCircleCheck } from 'react-icons/lu'

export type TipoMensaje = 'ok' | 'error'

// Clases por tipo; "dark:" define cómo se ve en modo oscuro.
const ESTILOS: Record<TipoMensaje, string> = {
  ok: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

export default function Mensaje({ tipo, texto, className = '' }: { tipo: TipoMensaje; texto: string; className?: string }) {
  return (
    <p className={`flex items-center gap-2 rounded p-2 text-sm font-medium ${ESTILOS[tipo]} ${className}`}>
      {/* "shrink-0" evita que el ícono se achique si el texto es largo */}
      {tipo === 'ok' ? <LuCircleCheck className="shrink-0" /> : <LuCircleAlert className="shrink-0" />}
      {texto}
    </p>
  )
}
