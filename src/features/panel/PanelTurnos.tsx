// Historial de turnos: quién trabajó, cuándo, y cómo cerró la caja (lo que debía haber vs lo contado).
import { LuCircleCheck, LuClock, LuTriangleAlert, LuUser } from 'react-icons/lu'
import * as api from '../../api/panel.api'
import Cargable from '../../components/Cargable'
import Tarjeta from '../../components/Tarjeta'
import { useDatos } from '../../hooks/useDatos'
import { formatearPesos } from '../../utils/dinero'
import { diaCorto, hora } from '../../utils/fechas'
import { useContextoPagina } from './contexto'
import type { Turno } from '../../types/panel'

function Estado({ t }: { t: Turno }) {
  if (t.diferencia === null) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
        <LuClock /> En curso
      </span>
    )
  }
  if (t.diferencia === 0) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800 dark:bg-green-900/40 dark:text-green-300">
        <LuCircleCheck /> Caja justa
      </span>
    )
  }
  const falta = t.diferencia < 0
  return (
    <span
      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        falta ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
      }`}
    >
      <LuTriangleAlert /> {falta ? 'Faltan' : 'Sobran'} {formatearPesos(Math.abs(t.diferencia))}
    </span>
  )
}

function Linea({ texto, valor, fuerte = false }: { texto: string; valor: string; fuerte?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 py-2 ${fuerte ? 'font-semibold' : ''}`}>
      <span className={fuerte ? '' : 'text-texto-suave'}>{texto}</span>
      <span className="shrink-0 text-base font-semibold tabular-nums">{valor}</span>
    </div>
  )
}

export default function PanelTurnos() {
  const { rango, version } = useContextoPagina()
  const { datos, error, cargando } = useDatos(() => api.turnos(rango.desde, rango.hasta), [rango.desde, rango.hasta, version])

  return (
    <Cargable datos={datos} error={error} cargando={cargando}>
      {(turnos) =>
        turnos.length === 0 ? (
          <p className="py-8 text-center text-texto-tenue">No hubo turnos en este período.</p>
        ) : (
          <div className="mx-auto grid max-w-xl gap-3">
            {turnos.map((t) => (
              <Tarjeta key={t.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-2 text-base font-semibold">
                      <LuUser className="text-texto-suave" /> {t.empleado}
                    </p>
                    <p className="mt-0.5 text-xs text-texto-suave">
                      <span className="capitalize">{diaCorto(t.inicio)}</span> · {hora(t.inicio)} a {t.fin ? hora(t.fin) : '…'}
                      {t.cerrado_por && t.cerrado_por !== t.empleado && ` · cerró ${t.cerrado_por}`}
                    </p>
                  </div>
                  <Estado t={t} />
                </div>

                <div className="mt-3 divide-y divide-borde border-t border-borde text-sm">
                  <Linea texto="Empezó con" valor={formatearPesos(t.efectivo_inicial)} />
                  <Linea texto={`Vendido (${t.ventas})`} valor={formatearPesos(t.total_vendido)} />
                  {t.cobros_fiado > 0 && <Linea texto="Cobrado de fiados" valor={formatearPesos(t.cobros_fiado)} />}
                  {t.devoluciones > 0 && <Linea texto="Devoluciones" valor={`-${formatearPesos(t.devoluciones)}`} />}
                  {t.gastos > 0 && <Linea texto="Gastos" valor={`-${formatearPesos(t.gastos)}`} />}
                  {t.retiros > 0 && <Linea texto="Retiros" valor={`-${formatearPesos(t.retiros)}`} />}
                  <Linea texto="Efectivo que debía haber" valor={formatearPesos(t.deberia_haber_efectivo)} fuerte />
                  {t.efectivo_contado !== null && <Linea texto="Contó" valor={formatearPesos(t.efectivo_contado)} fuerte />}
                  <Linea texto="Transferencias que debían llegar" valor={formatearPesos(t.deberia_haber_transferencia)} />
                  <Linea texto="Ganancia del turno" valor={formatearPesos(t.ganancia)} />
                </div>
                {t.observaciones && <p className="mt-2 rounded-lg bg-superficie-alt px-2 py-1 text-sm">“{t.observaciones}”</p>}
              </Tarjeta>
            ))}
            <p className="py-2 text-center text-xs text-texto-tenue">
              El arqueo compara solo el efectivo del cajón; las transferencias se controlan en tu cuenta.
            </p>
          </div>
        )
      }
    </Cargable>
  )
}
