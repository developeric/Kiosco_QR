// Botón sol/luna para cambiar entre modo claro y oscuro.
import { LuMoon, LuSun } from 'react-icons/lu'
import { useTema } from '../hooks/useTema'

export default function BotonTema({ className = '' }: { className?: string }) {
  const { tema, alternar } = useTema()
  const oscuro = tema === 'oscuro'

  return (
    <button
      onClick={alternar}
      title={oscuro ? 'Modo claro' : 'Modo oscuro'}
      aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      className={`rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover ${className}`}
    >
      {oscuro ? <LuSun /> : <LuMoon />}
    </button>
  )
}
