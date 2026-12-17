// Lista de las últimas ventas, con ícono según el medio de pago y botón para anular.
import type { ReactNode } from 'react'
import { LuArrowLeftRight, LuBan, LuBanknote, LuHistory, LuNotebookPen, LuSmartphone } from 'react-icons/lu'
import { formatearCantidad, formatearPesos } from '../../utils/dinero'
import type { MedioPago, Venta } from '../../types'

interface Props {
  ventas: Venta[]
  puedeAnular: (venta: Venta) => boolean
  onAnular: (venta: Venta) => void
}

const MAX_ITEMS = 4 // productos que se muestran por venta (el resto: "y N más")

// Ícono y descripción de cada medio de pago
const MEDIOS: Record<MedioPago, { icono: ReactNode; texto: string }> = {
  efectivo: { icono: <LuBanknote className="text-green-600" />, texto: 'Efectivo' },
  transferencia: { icono: <LuSmartphone className="text-blue-600" />, texto: 'Transferencia' },
  mixto: { icono: <LuArrowLeftRight className="text-violet-600" />, texto: 'Mixto' },
  fiado: { icono: <LuNotebookPen className="text-amber-600" />, texto: 'Fiado' },
}

export default function UltimasVentas({ ventas, puedeAnular, onAnular }: Props) {
  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold">
        <LuHistory className="text-texto-suave" /> Últimas ventas
      </h2>
      {ventas.length === 0 && <p className="text-sm text-texto-tenue">Sin ventas todavía</p>}
      {ventas.map((v) => {
        const medio = MEDIOS[v.medioPago]
        const visibles = v.items.slice(0, MAX_ITEMS)
        const ocultos = v.items.length - visibles.length
        return (
          <div key={v.id} className="border-b border-borde py-2">
            <div className={`flex items-center justify-between gap-2 text-base ${v.anulada ? 'text-texto-tenue line-through' : ''}`}>
              <span className="flex min-w-0 items-center gap-2">
                {/* El "title" dice el medio de pago en palabras al pasar el mouse */}
                <span title={medio.texto} className="text-lg">{medio.icono}</span>
                {new Date(v.fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                {v.cliente && <span className="truncate text-texto-suave">· {v.cliente}</span>}
                {v.pendiente && (
                  <span title="Hecha sin conexión: todavía no se subió a la nube" className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 no-underline dark:bg-amber-900/60 dark:text-amber-100">
                    Sin subir
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1">
                <span className="text-lg font-bold tabular-nums">{formatearPesos(v.total)}</span>
                {!v.anulada && puedeAnular(v) && (
                  <button
                    onClick={() => onAnular(v)}
                    title="Anular venta"
                    aria-label={`Anular venta de ${formatearPesos(v.total)}`}
                    className="rounded p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40"
                  >
                    <LuBan size={16} />
                  </button>
                )}
              </span>
            </div>

            {/* Qué se vendió: cantidad × nombre y el subtotal de cada línea */}
            <ul className={`mt-1 space-y-0.5 text-sm ${v.anulada ? 'text-texto-tenue line-through' : 'text-texto-suave'}`}>
              {visibles.map((item, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span className="min-w-0 truncate">
                    {formatearCantidad(item.cantidad)} × {item.nombre}
                  </span>
                  <span className="tabular-nums">{formatearPesos(Math.round(item.cantidad * item.precioVenta * 100) / 100)}</span>
                </li>
              ))}
              {ocultos > 0 && <li>y {ocultos} más…</li>}
            </ul>

            {v.anulada && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                Anulada por {v.anuladaPor}: {v.motivoAnulacion}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
