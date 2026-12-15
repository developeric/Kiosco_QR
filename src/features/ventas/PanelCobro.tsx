// Total de la venta y botones para cobrar.
import { LuBanknote, LuSmartphone } from 'react-icons/lu'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import type { MedioPago } from '../../types'

interface Props {
  total: number
  deshabilitado: boolean
  onCobrar: (medioPago: MedioPago) => void
}

export default function PanelCobro({ total, deshabilitado, onCobrar }: Props) {
  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <p className="text-sm text-texto-suave">Total</p>
      {/* break-all: si el número es enorme, lo corta en vez de salirse de la tarjeta */}
      <p className="text-4xl font-bold break-all tabular-nums">{formatearPesos(total)}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => onCobrar('efectivo')} disabled={deshabilitado} className={boton.exito}>
          <LuBanknote className="text-xl" /> Efectivo
        </button>
        <button onClick={() => onCobrar('transferencia')} disabled={deshabilitado} className={boton.primario}>
          <LuSmartphone className="text-xl" /> Transferencia
        </button>
      </div>
    </div>
  )
}
