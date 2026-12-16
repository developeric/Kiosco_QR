// Botones para elegir el período: Hoy / Ayer / 7 días / Este mes
import { rangoDe, type Periodo, type Rango } from '../utils/fechas'

const OPCIONES: { id: Periodo; texto: string }[] = [
  { id: 'hoy', texto: 'Hoy' },
  { id: 'ayer', texto: 'Ayer' },
  { id: 'semana', texto: '7 días' },
  { id: 'mes', texto: 'Este mes' },
]

export default function SelectorPeriodo({ rango, onCambiar }: { rango: Rango; onCambiar: (r: Rango) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1 rounded-xl bg-superficie-alt p-1" role="tablist">
      {OPCIONES.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={rango.periodo === o.id}
          onClick={() => onCambiar(rangoDe(o.id))}
          className={`rounded-lg py-2 text-sm font-medium transition-colors ${
            rango.periodo === o.id ? 'bg-blue-600 text-white shadow' : 'text-texto-suave hover:bg-superficie-hover'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  )
}
