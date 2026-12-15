// Lista de las últimas ventas, con ícono según el medio de pago.
import { LuBanknote, LuHistory, LuSmartphone } from 'react-icons/lu'
import { formatearPesos } from '../../utils/dinero'
import type { Venta } from '../../types'

export default function UltimasVentas({ ventas }: { ventas: Venta[] }) {
  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <LuHistory className="text-texto-suave" /> Últimas ventas
      </h2>
      {ventas.length === 0 && <p className="text-sm text-texto-tenue">Sin ventas todavía</p>}
      {ventas.map((v) => (
        <div
          key={v.id}
          className={`flex justify-between border-b border-borde py-1 text-sm ${v.anulada ? 'text-texto-tenue line-through' : ''}`}
        >
          <span className="flex items-center gap-1.5">
            {/* El "title" dice el medio de pago en palabras al pasar el mouse */}
            <span title={v.medioPago}>
              {v.medioPago === 'efectivo' ? <LuBanknote className="text-green-600" /> : <LuSmartphone className="text-blue-600" />}
            </span>
            {new Date(v.fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="font-medium tabular-nums">{formatearPesos(v.total)}</span>
        </div>
      ))}
    </div>
  )
}
