// Lista de ventas del período, con lo que se vendió, quién vendió y las anuladas con su motivo.
import { useState } from 'react'
import { LuArrowLeftRight, LuBan, LuBanknote, LuNotebookPen, LuSmartphone } from 'react-icons/lu'
import type { ReactNode } from 'react'
import * as api from '../../api/movil.api'
import Cargable from '../../components/Cargable'
import Tarjeta from '../../components/Tarjeta'
import { useDatos } from '../../hooks/useDatos'
import { formatearNumero, formatearPesos } from '../../lib/dinero'
import { diaCorto, hora } from '../../lib/fechas'
import { useContextoPagina } from '../../layout/contexto'
import type { MedioPago } from '../../types'

const LIMITE = 100

const MEDIOS: Record<MedioPago, { icono: ReactNode; texto: string }> = {
  efectivo: { icono: <LuBanknote className="text-green-600" />, texto: 'Efectivo' },
  transferencia: { icono: <LuSmartphone className="text-blue-600" />, texto: 'Transferencia' },
  mixto: { icono: <LuArrowLeftRight className="text-violet-600" />, texto: 'Mixto' },
  fiado: { icono: <LuNotebookPen className="text-amber-600" />, texto: 'Fiado' },
}

export default function PantallaVentas() {
  const { rango, version } = useContextoPagina()
  const [soloAnuladas, setSoloAnuladas] = useState(false)
  const { datos, error, cargando } = useDatos(() => api.ventas(rango.desde, rango.hasta, LIMITE), [rango.desde, rango.hasta, version])
  const variosDias = rango.desde !== rango.hasta

  return (
    <Cargable datos={datos} error={error} cargando={cargando}>
      {(ventas) => {
        const lista = soloAnuladas ? ventas.filter((v) => v.anulada) : ventas
        const cantAnuladas = ventas.filter((v) => v.anulada).length
        return (
          <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
            <div className="col-span-full flex gap-2">
              <Chip activo={!soloAnuladas} onClick={() => setSoloAnuladas(false)}>
                Todas ({ventas.length})
              </Chip>
              <Chip activo={soloAnuladas} onClick={() => setSoloAnuladas(true)}>
                <LuBan /> Anuladas ({cantAnuladas})
              </Chip>
            </div>

            {lista.length === 0 && <p className="col-span-full py-8 text-center text-texto-tenue">No hay ventas para mostrar.</p>}

            {lista.map((v) => {
              const medio = MEDIOS[v.medio_pago]
              return (
                <Tarjeta key={v.id} className={v.anulada ? 'opacity-80' : ''}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-base font-semibold">
                        <span title={medio.texto} className="text-lg">
                          {medio.icono}
                        </span>
                        {variosDias && <span className="capitalize">{diaCorto(v.fecha)}</span>}
                        {hora(v.fecha)}
                      </p>
                      <p className="truncate text-xs text-texto-suave">
                        Vendió {v.vendedor}
                        {v.cliente && ` · Cliente: ${v.cliente}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xl font-bold tabular-nums ${v.anulada ? 'line-through text-texto-tenue' : ''}`}>{formatearPesos(v.total)}</p>
                      {!v.anulada && (
                        <p className="text-xs text-green-700 tabular-nums dark:text-green-400">Ganancia {formatearPesos(v.ganancia)}</p>
                      )}
                    </div>
                  </div>

                  <ul className={`mt-2 space-y-0.5 border-t border-borde pt-2 text-sm ${v.anulada ? 'text-texto-tenue line-through' : 'text-texto-suave'}`}>
                    {v.items.map((item, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span className="min-w-0 truncate">
                          {formatearNumero(item.cantidad)} × {item.nombre}
                        </span>
                        <span className="tabular-nums">{formatearPesos(item.cantidad * item.precio_venta)}</span>
                      </li>
                    ))}
                  </ul>

                  {v.medio_pago === 'mixto' && (
                    <p className="mt-1 text-xs text-texto-suave">
                      Efectivo {formatearPesos(v.monto_efectivo)} + transferencia {formatearPesos(v.monto_transferencia)}
                    </p>
                  )}
                  {v.monto_fiado > 0 && !v.anulada && (
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Quedó fiado: {formatearPesos(v.monto_fiado)}</p>
                  )}
                  {v.anulada && (
                    <p className="mt-2 rounded-lg bg-red-50 px-2 py-1 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300">
                      Anulada por {v.anulada_por}: {v.motivo_anulacion}
                    </p>
                  )}
                </Tarjeta>
              )
            })}

            {ventas.length >= LIMITE && (
              <p className="col-span-full py-2 text-center text-xs text-texto-tenue">Se muestran las últimas {LIMITE} ventas del período.</p>
            )}
          </div>
        )
      }}
    </Cargable>
  )
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${
        activo ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900' : 'bg-superficie-alt text-texto-suave'
      }`}
    >
      {children}
    </button>
  )
}
