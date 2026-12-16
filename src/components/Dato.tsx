// Cajita con un título chico y un valor grande (ej.: "Efectivo  $ 8 700")
import type { ReactNode } from 'react'

interface Props {
  titulo: string
  valor: string
  icono?: ReactNode
  color?: string // clase de Tailwind para el valor
}

export default function Dato({ titulo, valor, icono, color = '' }: Props) {
  return (
    <div className="rounded-xl bg-superficie-alt p-3">
      <p className="flex items-center gap-1.5 text-xs text-texto-suave">
        {icono} {titulo}
      </p>
      <p className={`mt-0.5 truncate text-lg font-bold tabular-nums ${color}`}>{valor}</p>
    </div>
  )
}
