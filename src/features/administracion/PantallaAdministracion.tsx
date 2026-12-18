// Administración (solo el dueño): las decisiones importantes, separadas para no
// llenar de botones las pantallas de todos los días.
import { useState, type ReactNode } from 'react'
import { LuArrowLeft, LuDatabaseBackup, LuKeyRound, LuPercent, LuShieldCheck, LuStore, LuUsers } from 'react-icons/lu'
import BotonTema from '../../components/BotonTema'
import type { Usuario } from '../../types'
import { FormCambiarPin } from '../auth/CambiarPinModal'
import SeccionBackup from './SeccionBackup'
import SeccionEmpleados from './SeccionEmpleados'
import SeccionKiosco from './SeccionKiosco'
import SeccionPrecios from './SeccionPrecios'

type Seccion = 'kiosco' | 'empleados' | 'precios' | 'backup' | 'pin'

// Las pestañas: id, título e ícono
const SECCIONES: { id: Seccion; titulo: string; icono: ReactNode }[] = [
  { id: 'kiosco', titulo: 'Mi kiosco', icono: <LuStore /> },
  { id: 'empleados', titulo: 'Empleados', icono: <LuUsers /> },
  { id: 'precios', titulo: 'Aumento de precios', icono: <LuPercent /> },
  { id: 'backup', titulo: 'Copia de seguridad', icono: <LuDatabaseBackup /> },
  { id: 'pin', titulo: 'Mi PIN', icono: <LuKeyRound /> },
]

interface Props {
  onVolver: () => void
  onEntrarComo: (token: string, usuario: Usuario) => void
}

export default function PantallaAdministracion({ onVolver, onEntrarComo }: Props) {
  const [seccion, setSeccion] = useState<Seccion>('kiosco')

  return (
    <div className="min-h-screen p-4">
      <header className="mx-auto mb-4 flex max-w-5xl items-center justify-between rounded-xl bg-superficie px-4 py-2 shadow">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <LuShieldCheck className="text-blue-600" /> Ajustes
        </h1>
        <div className="flex items-center gap-2">
          <BotonTema />
          <button onClick={onVolver} className="flex items-center gap-2 rounded-lg bg-superficie-alt px-3 py-1.5 text-sm hover:bg-superficie-hover max-lg:hidden acciones-pc">
            <LuArrowLeft /> Volver al inventario
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl rounded-xl bg-superficie p-4 shadow">
        {/* Pestañas */}
        <nav className="mb-4 flex flex-wrap gap-1 border-b border-borde pb-2">
          {SECCIONES.map((s) => (
            <button
              key={s.id}
              onClick={() => setSeccion(s.id)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                seccion === s.id ? 'bg-blue-600 text-white' : 'text-texto-suave hover:bg-superficie-hover'
              }`}
            >
              {s.icono} {s.titulo}
            </button>
          ))}
        </nav>

        {seccion === 'kiosco' && <SeccionKiosco />}
        {seccion === 'empleados' && <SeccionEmpleados onEntrarComo={onEntrarComo} />}
        {seccion === 'precios' && <SeccionPrecios />}
        {seccion === 'backup' && <SeccionBackup />}
        {seccion === 'pin' && (
          <div className="max-w-sm">
            <FormCambiarPin onListo={() => {}} />
          </div>
        )}
      </main>
    </div>
  )
}
