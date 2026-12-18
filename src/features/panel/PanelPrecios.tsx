// Historial de cambios de precio de la semana (o del día elegido): qué producto, de cuánto a cuánto, quién y cuándo.
import { LuArrowRight, LuTrendingDown, LuTrendingUp } from 'react-icons/lu'
import * as api from '../../api/panel.api'
import Cargable from '../../components/Cargable'
import Tarjeta from '../../components/Tarjeta'
import { useDatos } from '../../hooks/useDatos'
import { formatearPesos } from '../../utils/dinero'
import { diaDeTexto, hora } from '../../utils/fechas'
import { useContextoPagina } from './contexto'
import type { CambioPrecio } from '../../types/panel'

const ORIGEN: Record<CambioPrecio['origen'], string> = {
  edicion: 'Edición del producto',
  precio_rapido: 'Lápiz de venta rápida',
  aumento: 'Aumento masivo',
  excel: 'Importación de Excel',
}

// "2026-12-15T13:05:00Z" -> "2026-12-15" en hora de Argentina (para agrupar por día)
const diaArgentino = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })

// Una línea "Venta  $1 000 → $1 200  +20%". Sube = ámbar (te cuesta o cobrás más); baja = azul.
function Cambio({ titulo, antes, despues }: { titulo: string; antes: number; despues: number }) {
  if (antes === despues) return null
  const sube = despues > antes
  const porcentaje = antes > 0 ? Math.round(((despues - antes) / antes) * 1000) / 10 : null
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm tabular-nums">
      <span className="w-14 text-texto-suave">{titulo}</span>
      <span className="text-texto-suave line-through decoration-texto-tenue/60">{formatearPesos(antes)}</span>
      <LuArrowRight className="text-texto-tenue" />
      <b>{formatearPesos(despues)}</b>
      <span className={`flex items-center gap-1 text-xs font-semibold ${sube ? 'text-amber-700 dark:text-amber-400' : 'text-blue-700 dark:text-blue-400'}`}>
        {sube ? <LuTrendingUp /> : <LuTrendingDown />}
        {porcentaje !== null && `${sube ? '+' : ''}${String(porcentaje).replace('.', ',')}%`}
      </span>
    </p>
  )
}

export default function PanelPrecios() {
  const { rango, version } = useContextoPagina()
  const { datos, error, cargando } = useDatos(() => api.precios(rango.desde, rango.hasta), [rango.desde, rango.hasta, version])

  return (
    <Cargable datos={datos} error={error} cargando={cargando}>
      {(cambios) => {
        // Agrupados por día (ya vienen del más nuevo al más viejo)
        const porDia = new Map<string, CambioPrecio[]>()
        for (const c of cambios) {
          const d = diaArgentino(c.fecha)
          porDia.set(d, [...(porDia.get(d) ?? []), c])
        }
        return (
          <div className="mx-auto max-w-xl space-y-4">
            {cambios.length === 0 ? (
              <p className="py-8 text-center text-texto-tenue">No hubo cambios de precio en este período.</p>
            ) : (
              [...porDia.entries()].map(([dia, lista]) => (
                <section key={dia}>
                  <h2 className="mb-2 flex items-baseline justify-between px-1 text-sm font-semibold capitalize">
                    {diaDeTexto(dia)}
                    <span className="text-xs font-normal text-texto-tenue normal-case">
                      {lista.length} {lista.length === 1 ? 'cambio' : 'cambios'}
                    </span>
                  </h2>
                  <Tarjeta className="divide-y divide-borde p-0">
                    {lista.map((c) => (
                      <div key={c.id} className="space-y-1 p-3">
                        <p className="font-medium">
                          {c.producto}
                          {c.por_kilo && <span className="ml-2 rounded bg-superficie-alt px-1.5 py-0.5 text-xs font-normal text-texto-suave">por kg</span>}
                        </p>
                        <Cambio titulo="Venta" antes={c.venta_antes} despues={c.venta_despues} />
                        <Cambio titulo="Compra" antes={c.compra_antes} despues={c.compra_despues} />
                        <p className="text-xs text-texto-tenue">
                          {hora(c.fecha)} · {ORIGEN[c.origen]}
                          {c.usuario && ` · ${c.usuario}`}
                        </p>
                      </div>
                    ))}
                  </Tarjeta>
                </section>
              ))
            )}
            <p className="px-2 pb-2 text-center text-xs text-texto-tenue">
              Los aumentos masivos y las importaciones de Excel hechos antes de que existiera este historial no tienen el detalle de cada producto.
            </p>
          </div>
        )
      }}
    </Cargable>
  )
}
