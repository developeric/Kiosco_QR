// Resumen del período: cuánto se vendió, la ganancia y cómo se pagó.
import { LuBanknote, LuBan, LuHandCoins, LuNotebookPen, LuSend, LuSmartphone, LuTrendingUp } from 'react-icons/lu'
import * as api from '../../api/panel.api'
import Cargable from '../../components/Cargable'
import Dato from '../../components/Dato'
import Tarjeta from '../../components/Tarjeta'
import { boton } from '../../components/botones'
import { useConfigKiosco } from '../../hooks/useConfigKiosco'
import { useDatos } from '../../hooks/useDatos'
import { useWhatsapp } from '../../hooks/useWhatsapp'
import { formatearNumero, formatearPesos } from '../../utils/dinero'
import { diaDeTexto } from '../../utils/fechas'
import { enlaceWhatsapp, textoResumenPeriodo } from '../../utils/whatsapp'
import { useContextoPagina } from './contexto'
import PanelProductos from './PanelProductos'

export default function PanelResumen() {
  const { rango, version } = useContextoPagina()
  const { datos, error, cargando } = useDatos(() => api.resumen(rango.desde, rango.hasta), [rango.desde, rango.hasta, version])
  const { nombre: nombreKiosco } = useConfigKiosco()
  const whatsapp = useWhatsapp()
  const titulo = { hoy: 'de hoy', ayer: 'de ayer', semana: 'de los últimos 7 días', mes: 'de este mes' }[rango.periodo]

  return (
    <Cargable datos={datos} error={error} cargando={cargando}>
      {(r) => {
        const maximo = Math.max(...r.por_dia.map((d) => d.total), 1)
        return (
          <div className="grid gap-3 lg:grid-cols-3 lg:gap-4">
            <Tarjeta>
              <p className="text-sm text-texto-suave">Vendido</p>
              <p className="text-4xl font-bold tabular-nums">{formatearPesos(r.total)}</p>
              <p className="mt-1 text-sm text-texto-suave">
                {formatearNumero(r.ventas)} {r.ventas === 1 ? 'venta' : 'ventas'}
              </p>
              <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-green-700 dark:text-green-400">
                <LuTrendingUp /> Ganancia {formatearPesos(r.ganancia)}
              </p>
            </Tarjeta>

            <div className="grid grid-cols-2 gap-2 lg:col-span-2 lg:gap-4">
              <Dato titulo="Efectivo" valor={formatearPesos(r.efectivo)} icono={<LuBanknote className="text-green-600" />} />
              <Dato titulo="Transferencias" valor={formatearPesos(r.transferencia)} icono={<LuSmartphone className="text-blue-600" />} />
              <Dato titulo="Fiado (a cobrar)" valor={formatearPesos(r.fiado)} icono={<LuNotebookPen className="text-amber-600" />} />
              <Dato titulo="Cobrado de fiados" valor={formatearPesos(r.cobros_fiado)} icono={<LuHandCoins className="text-violet-600" />} />
            </div>

            {r.anuladas > 0 && (
              <p className="flex items-center gap-2 rounded-xl bg-red-50 lg:col-span-3 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300">
                <LuBan />
                {r.anuladas} {r.anuladas === 1 ? 'venta anulada' : 'ventas anuladas'} por {formatearPesos(r.anuladas_monto)} (no suman arriba)
              </p>
            )}

            {r.por_dia.length > 1 && (
              <Tarjeta className="lg:col-span-3">
                <h2 className="mb-3 font-semibold">Día por día</h2>
                <ul className="space-y-2">
                  {r.por_dia.map((d) => (
                    <li key={d.dia}>
                      <div className="flex justify-between text-sm">
                        <span className="capitalize">{diaDeTexto(d.dia)}</span>
                        <span className="tabular-nums">
                          <b>{formatearPesos(d.total)}</b>
                          <span className="ml-2 text-green-700 dark:text-green-400">+{formatearPesos(d.ganancia)}</span>
                        </span>
                      </div>
                      {/* Barra proporcional al día que más vendió */}
                      <div className="mt-1 h-2 rounded-full bg-superficie-alt">
                        <div className="h-2 rounded-full bg-blue-500" style={{ width: `${(d.total / maximo) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Tarjeta>
            )}

            {/* Solo en la PC: en el celular los productos tienen su propia pestaña */}
            <div className="hidden lg:col-span-3 lg:block">
              <PanelProductos />
            </div>

            {whatsapp && (
              <a
                href={enlaceWhatsapp(whatsapp, textoResumenPeriodo(nombreKiosco, titulo, r))}
                target="_blank"
                rel="noopener noreferrer"
                className={`${boton.exito} lg:col-span-3`}
              >
                <LuSend /> Enviar resumen {titulo} por WhatsApp
              </a>
            )}

            {r.ventas === 0 && r.anuladas === 0 && <p className="py-6 text-center text-texto-tenue lg:col-span-3">No hay ventas en este período.</p>}
          </div>
        )
      }}
    </Cargable>
  )
}
