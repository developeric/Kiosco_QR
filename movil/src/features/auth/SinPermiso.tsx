// El email entró bien a Supabase pero no es el del dueño (no está en movil_acceso).
import { LuLogOut, LuShieldAlert } from 'react-icons/lu'

export default function SinPermiso({ email, onSalir }: { email?: string; onSalir: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-superficie p-6 shadow-lg ring-1 ring-borde/60">
        <h1 className="mb-2 flex items-center gap-2 text-xl font-bold">
          <LuShieldAlert className="text-amber-500" /> Sin permiso
        </h1>
        <p className="text-sm text-texto-suave">
          {email ? <b className="text-texto">{email}</b> : 'Este usuario'} no está autorizado para ver los datos del kiosco. Si sos el dueño, pedile
          a quien instaló el sistema que agregue tu email en Supabase (tabla <code>movil_acceso</code>).
        </p>
        <button
          onClick={onSalir}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-superficie-alt p-3 hover:bg-superficie-hover"
        >
          <LuLogOut /> Salir
        </button>
      </div>
    </div>
  )
}
