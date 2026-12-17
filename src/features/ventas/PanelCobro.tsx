// Total de la venta y formas de cobrar:
//   - Efectivo (con "Paga con" para calcular el vuelto)
//   - Transferencia
//   - Mixto: una parte en efectivo y el resto por transferencia
//   - Fiado (tilde verde): se anota a un cliente; puede dejar una parte en efectivo
import { useEffect, useState } from 'react'
import { LuArrowLeftRight, LuBanknote, LuChevronUp, LuNotebookPen, LuSmartphone, LuX } from 'react-icons/lu'
import InputDinero from '../../components/InputDinero'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import type { Cliente, Pago } from '../../types'
import SelectorCliente from './SelectorCliente'
import { esTactil } from '../../utils/tactil'

interface Props {
  total: number
  deshabilitado: boolean
  ultimoVuelto: number | null // vuelto de la venta recién cobrada (se muestra grande)
  onCobrar: (pago: Pago) => void
}

const redondear = (n: number) => Math.round(n * 100) / 100

export default function PanelCobro({ total, deshabilitado, ultimoVuelto, onCobrar }: Props) {
  const [pagaCon, setPagaCon] = useState<number | null>(null)
  const [mixto, setMixto] = useState(false)
  const [efectivoMixto, setEfectivoMixto] = useState<number | null>(null)
  const [fiado, setFiado] = useState(false)
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [entrega, setEntrega] = useState<number | null>(null)
  const [abierto, setAbierto] = useState(false) // celular: muestra "Paga con", Fiado y Mixto

  // Cuando se cobra y el carrito queda vacío (total 0), se limpia todo el panel
  useEffect(() => {
    if (total === 0) {
      setPagaCon(null)
      setMixto(false)
      setEfectivoMixto(null)
      setFiado(false)
      setCliente(null)
      setEntrega(null)
      setAbierto(false)
    }
  }, [total])

  const vuelto = pagaCon !== null ? redondear(pagaCon - total) : null
  const transferenciaMixto = efectivoMixto !== null ? redondear(total - efectivoMixto) : null
  const debe = redondear(total - (entrega ?? 0))
  // En el celular el panel es una barra fija abajo: solo se ve si hay algo que cobrar (o un vuelto que mostrar).
  // Fiado y Mixto necesitan más lugar, así que abren las opciones solos.
  const hayQueMostrar = total > 0 || (ultimoVuelto ?? 0) > 0
  const expandido = abierto || fiado || mixto

  // "Paga con" está en un <form>: apretar Enter cobra en efectivo
  const cobrarEfectivo = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (deshabilitado || (vuelto !== null && vuelto < 0)) return
    onCobrar({ efectivo: total, pagaCon: pagaCon ?? undefined })
  }

  const cobrarMixto = () => {
    if (efectivoMixto === null || transferenciaMixto === null || efectivoMixto <= 0 || transferenciaMixto <= 0) return
    onCobrar({ efectivo: efectivoMixto, transferencia: transferenciaMixto })
  }

  const anotarFiado = () => {
    if (!cliente || debe <= 0) return
    onCobrar({ clienteId: cliente.id, efectivo: entrega ?? 0 })
  }

  return (
    // Celular: barra fija pegada al pulgar (position: fixed). Desde md (PC): tarjeta normal en la columna de la derecha.
    <div
      className={`${hayQueMostrar ? '' : 'hidden md:block'} fixed inset-x-0 bottom-(--alto-nav) z-30 max-h-[75dvh] overflow-y-auto rounded-t-2xl border-t border-borde bg-superficie p-3 shadow-[0_-6px_20px_rgba(15,23,42,0.15)] md:static md:z-auto md:max-h-none md:overflow-visible md:rounded-xl md:border-0 md:p-4 md:pb-4 md:shadow`}
    >
      {/* Vuelto de la última venta: grande, para no equivocarse al dar el cambio */}
      {ultimoVuelto !== null && ultimoVuelto > 0 && total === 0 && (
        <div className="mb-3 rounded-lg bg-amber-100 p-3 text-center text-black dark:bg-amber-900/40 dark:text-amber-100">
          <p className="text-sm">Vuelto</p>
          <p className="text-3xl font-bold tabular-nums">{formatearPesos(ultimoVuelto)}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 md:block">
        {/* Celular: "Total" y la cifra en la misma línea (ahorra alto); PC: apilados */}
        <div className="flex min-w-0 items-baseline gap-2 md:block">
          <p className="text-sm text-texto-suave">Total</p>
          {/* break-all: si el número es enorme, lo corta en vez de salirse de la tarjeta */}
          <p className="text-3xl font-bold break-all tabular-nums md:text-4xl">{formatearPesos(total)}</p>
        </div>
        {/* Solo en el celular: lo menos usado (Fiado y Mixto) queda plegado; "Paga con" siempre se ve */}
        {!fiado && !mixto && (
          <button
            type="button"
            onClick={() => setAbierto((a) => !a)}
            aria-expanded={abierto}
            className="flex h-11 shrink-0 items-center gap-1 rounded-lg bg-superficie-alt px-3 text-sm hover:bg-superficie-hover md:hidden"
          >
            <LuChevronUp className={`transition-transform ${abierto ? 'rotate-180' : ''}`} /> Fiado · Mixto
          </button>
        )}
      </div>

      {fiado ? (
        // ----- Fiado: cliente + entrega opcional -----
        <div className="mt-2 grid gap-2">
          <p className="flex items-center gap-2 font-semibold"><LuNotebookPen className="text-green-600" /> Fiado</p>
          <SelectorCliente elegido={cliente} onElegir={setCliente} />
          <label className="text-sm text-texto-suave">Entrega ahora en efectivo (opcional)</label>
          <InputDinero valor={entrega} onChange={setEntrega} />
          {debe <= 0 && entrega !== null && <p className="text-sm text-red-600 dark:text-red-400">Si paga todo, no es fiado: tocá Volver y cobrá normal.</p>}
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button type="button" onClick={() => setFiado(false)} className={`${boton.secundario} px-4`}>
              <LuX /> Volver
            </button>
            <button type="button" onClick={anotarFiado} disabled={deshabilitado || !cliente || debe <= 0} className={boton.exito}>
              <LuNotebookPen /> Anotar fiado · debe {formatearPesos(Math.max(debe, 0))}
            </button>
          </div>
        </div>
      ) : mixto ? (
        // ----- Mixto: efectivo + transferencia -----
        <div className="mt-2 grid gap-2">
          <label className="text-sm text-texto-suave">¿Cuánto paga en efectivo?</label>
          <InputDinero valor={efectivoMixto} onChange={setEfectivoMixto} autoFocus={!esTactil()} />
          {transferenciaMixto !== null && (
            <p className={`text-sm ${transferenciaMixto <= 0 ? 'text-red-600 dark:text-red-400' : 'text-texto-suave'}`}>
              {transferenciaMixto <= 0 ? 'El efectivo tiene que ser menor que el total' : <>Por transferencia: <b className="text-texto">{formatearPesos(transferenciaMixto)}</b></>}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMixto(false)} className={boton.secundario}>
              <LuX /> Volver
            </button>
            <button
              type="button"
              onClick={cobrarMixto}
              disabled={deshabilitado || !efectivoMixto || !transferenciaMixto || transferenciaMixto <= 0}
              className={boton.primario}
            >
              <LuArrowLeftRight /> Cobrar
            </button>
          </div>
        </div>
      ) : (
        // ----- Normal: paga con + botones -----
        <form onSubmit={cobrarEfectivo} className="mt-2 grid gap-2">
          {/* "Paga con" siempre a la vista: en el celular, en una sola línea con el vuelto al lado; en PC, apilado */}
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 md:grid-cols-1">
            <label className="sr-only text-sm text-texto-suave md:not-sr-only">Paga con (para calcular el vuelto)</label>
            <InputDinero valor={pagaCon} onChange={setPagaCon} placeholder="Paga con (opcional)" />
            {vuelto !== null && total > 0 && (
              <p className={`text-right font-bold whitespace-nowrap tabular-nums ${vuelto < 0 ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}>
                {vuelto < 0 ? `Faltan ${formatearPesos(-vuelto)}` : `Vuelto: ${formatearPesos(vuelto)}`}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-1 md:gap-2 lg:grid-cols-2">
            <button type="submit" disabled={deshabilitado || (vuelto !== null && vuelto < 0)} className={boton.exito}>
              <LuBanknote className="text-xl" /> Efectivo
            </button>
            <button type="button" onClick={() => onCobrar({ transferencia: total })} disabled={deshabilitado} className={boton.primario}>
              <LuSmartphone className="text-xl" /> Transferencia
            </button>
          </div>
          {/* Las dos formas especiales de cobrar, iguales entre sí: cada una abre su propio paso con "Volver" */}
          <div className={`${expandido ? 'grid' : 'hidden md:grid'} grid-cols-2 gap-4 md:gap-2`}>
            <button type="button" onClick={() => setFiado(true)} disabled={deshabilitado} className={`${boton.secundario} h-11 py-0 text-sm`}>
              <LuNotebookPen className="text-green-700 dark:text-green-400" /> Fiado
            </button>
            <button type="button" onClick={() => setMixto(true)} disabled={deshabilitado} className={`${boton.secundario} h-11 py-0 text-sm`}>
              <LuArrowLeftRight /> Mixto
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
