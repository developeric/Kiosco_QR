// Botón "Instalar app" para el login. Se muestra solo si se puede instalar y todavía no está instalada.
import { useState } from 'react'
import { LuDownload, LuShare } from 'react-icons/lu'
import { useInstalacion } from '../utils/instalar'

export default function BotonInstalar() {
  const { estado, instalar } = useInstalacion()
  const [verPasos, setVerPasos] = useState(false)

  if (estado === 'instalada' || estado === 'no') return null

  return (
    <div className="mt-4 border-t border-borde pt-4">
      <button
        onClick={estado === 'disponible' ? instalar : () => setVerPasos((v) => !v)}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700"
      >
        <LuDownload /> Instalar app
      </button>
      {/* iPhone: no hay botón automático, se explica el camino */}
      {estado === 'ios' && verPasos && (
        <p className="mt-2 rounded-lg bg-superficie-alt p-3 text-sm text-texto-suave">
          En Safari tocá el botón <LuShare className="inline align-text-bottom" /> <b>Compartir</b> y después <b>Agregar a inicio</b>.
        </p>
      )}
    </div>
  )
}
