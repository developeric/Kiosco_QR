// Fila "texto ........ $ monto" que se usa en resúmenes y en el cierre de caja.
import { formatearPesos } from '../utils/dinero'

interface Props {
  texto: string
  monto: number
  fuerte?: boolean // en negrita
  color?: string // clases de color extra
}

export default function Fila({ texto, monto, fuerte, color = '' }: Props) {
  return (
    <p className={`flex justify-between gap-2 text-sm ${fuerte ? 'font-bold' : ''} ${color}`}>
      <span className="min-w-0 truncate">{texto}</span>
      <span className="shrink-0 tabular-nums">{formatearPesos(monto)}</span>
    </p>
  )
}
