// Lista de ventas del período, con lo que se vendió, quién vendió y las anuladas con su motivo.
import { useEffect, useState } from 'react'
import { LuArrowLeftRight, LuBan, LuBanknote, LuNotebookPen, LuSmartphone } from 'react-icons/lu'
import type { ReactNode } from 'react'
import * as api from '../../api/panel.api'
import Cargable from '../../components/Cargable'
import Paginacion from '../../components/Paginacion'
import Tarjeta from '../../components/Tarjeta'
import { useDatos } from '../../hooks/useDatos'
import { formatearCantidad, formatearPesos } from '../../utils/dinero'
import { diaCorto, hora } from '../../utils/fechas'
import { useContextoPagina } from './contexto'
import type { MedioPago } from '../../types/panel'

const LIMITE = 1000 // cuántas ventas del período se piden (se muestran de a páginas)
const FILAS = 10 // filas por página; las columnas son 2 en la PC y 1 en el celular

// ¿La pantalla es de PC (2 columnas)? Se actualiza si se achica o agranda la ventana.
function useDosColumnas() {
  const consulta = '(min-width: 1024px)'
  const [dos, setDos] = useState(() => window.matchMedia(consulta).matches)
  useEffect(() => {
    const m = window.matchMedia(consulta)
    const cambio = () => setDos(m.matches)
    m.addEventListener('change', cambio)
    return () => m.removeEventListener('change', cambio)
  }, [])
  return dos
}

const MEDIOS: Record<MedioPago, { icono: ReactNode; texto: string }> = {
  efectivo: { icono: <LuBanknote className="text-green-600" />, texto: 'Efectivo' },
  transferencia: { icono: <LuSmartphone className="text-blue-600" />, texto: 'Transferencia' },
  mixto: { icono: <LuArrowLeftRight className="text-violet-600" />, texto: 'Mixto' },
  fiado: { icono: <LuNotebookPen className="text-amber-600" />, texto: 'Fiado' },
}

export default function PanelVentas() {
  const { rango, version } = useContextoPagina()
  const [soloAnuladas, setSoloAnuladas] = useState(false)
  const [pagina, setPagina] = useState(1)
  const dosColumnas = useDosColumnas()
  const porPagina = FILAS * (dosColumnas ? 2 : 1)

  // Otro período o otro filtro: se vuelve a la primera página
  const [vista, setVista] = useState(`${rango.desde}${rango.hasta}${soloAnuladas}`)
  if (vista !== `${rango.desde}${rango.hasta}${soloAnuladas}`) {
    setVista(`${rango.desde}${rango.hasta}${soloAnuladas}`)
    setPagina(1)
  }
  const { datos, error, cargando } = useDatos(() => api.ventas(rango.desde, rango.hasta, LIMITE), [rango.desde, rango.hasta, version])
  const variosDias = rango.desde !== rango.hasta

  return (
    <Cargable datos={datos} error={error} cargando={cargando}>
      {(ventas) => {
        const lista = soloAnuladas ? ventas.filter((v) => v.anulada) : ventas
        const cantAnuladas = ventas.filter((v) => v.anulada).length
        const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina))
        const actual = Math.min(pagina, totalPaginas)
        const visibles = lista.slice((actual - 1) * porPagina, actual * porPagina)
        const irA = (n: number) => {
          setPagina(n)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
        return (
          <div className="grid items-start gap-3 lg:grid-cols-2">
            <div className="col-span-full flex gap-2">
              <Chip activo={!soloAnuladas} onClick={() => setSoloAnuladas(false)}>
                Todas ({ventas.length})
              </Chip>
              <Chip activo={soloAnuladas} onClick={() => setSoloAnuladas(true)}>
                <LuBan /> Anuladas ({cantAnuladas})
              </Chip>
            </div>

            {lista.length === 0 && <p className="col-span-full py-8 text-center text-texto-tenue">No hay ventas para mostrar.</p>}

            {visibles.map((v) => {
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
                          {formatearCantidad(item.cantidad)} × {item.nombre}
                        </span>
                        <span className="tabular-nums">{formatearPesos(Math.round(item.cantidad * item.precio_venta * 100) / 100)}</span>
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

            <div className="col-span-full">
              <Paginacion pagina={actual} totalPaginas={totalPaginas} onCambiar={irA} />
            </div>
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
