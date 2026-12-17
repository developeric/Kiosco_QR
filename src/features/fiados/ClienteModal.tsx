// Detalle de un cliente: cuánto debe, su historial (fiados y pagos) y registrar un pago.
import { useEffect, useState } from 'react'
import { LuBanknote, LuHandCoins, LuNotebookPen, LuSmartphone, LuX } from 'react-icons/lu'
import * as clientesApi from '../../api/clientes.api'
import InputDinero from '../../components/InputDinero'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import type { Cliente, MovimientoCliente } from '../../types'

interface Props {
  cliente: Cliente
  onCerrar: () => void
  onPagoRegistrado: () => void
}

export default function ClienteModal({ cliente, onCerrar, onPagoRegistrado }: Props) {
  const [saldo, setSaldo] = useState(cliente.saldo)
  const [movimientos, setMovimientos] = useState<MovimientoCliente[]>([])
  const [monto, setMonto] = useState<number | null>(cliente.saldo > 0 ? cliente.saldo : null)
  const [medio, setMedio] = useState<'efectivo' | 'transferencia'>('efectivo')
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  const cargar = () =>
    clientesApi
      .movimientos(cliente.id)
      .then((d) => {
        setMovimientos(d.movimientos)
        setSaldo(d.cliente.saldo)
      })
      .catch((e) => setError(e.message))

  useEffect(() => {
    cargar()
  }, [cliente.id])

  const pagar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setOk('')
    if (!monto) return setError('Escribí cuánto paga')
    try {
      const r = await clientesApi.registrarPago(cliente.id, monto, medio)
      setOk(`Pago registrado. ${r.saldo > 0 ? `Todavía debe ${formatearPesos(r.saldo)}` : 'Quedó al día.'}`)
      setMonto(r.saldo > 0 ? r.saldo : null)
      await cargar()
      onPagoRegistrado()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <Modal titulo={cliente.nombre} icono={<LuNotebookPen className="text-green-600" />} ancho="grande" onCerrar={onCerrar}>
      {cliente.telefono && <p className="-mt-2 mb-2 text-sm text-texto-suave">Tel: {cliente.telefono}</p>}

      <div
        className={`mb-3 rounded-lg p-3 text-center ${
          saldo > 0 ? 'bg-amber-100 text-black dark:bg-amber-900/40 dark:text-amber-100' : 'bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200'
        }`}
      >
        <p className="text-sm">{saldo > 0 ? 'Debe' : saldo < 0 ? 'Tiene a favor' : 'Está al día'}</p>
        <p className="text-3xl font-bold tabular-nums">{formatearPesos(Math.abs(saldo))}</p>
      </div>

      {/* ----- Registrar pago ----- */}
      {saldo > 0 && (
        <form onSubmit={pagar} className="mb-3 grid gap-2 rounded-lg border border-borde p-3">
          <p className="flex items-center gap-2 font-medium">
            <LuHandCoins className="text-green-600" /> Registrar pago
          </p>
          <InputDinero valor={monto} onChange={setMonto} />
          <div className="grid grid-cols-2 gap-2">
            {(['efectivo', 'transferencia'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMedio(m)}
                className={`flex items-center justify-center gap-2 rounded-lg p-2 text-sm ${
                  medio === m ? 'bg-blue-600 text-white' : 'bg-superficie-alt hover:bg-superficie-hover'
                }`}
              >
                {m === 'efectivo' ? <LuBanknote /> : <LuSmartphone />} {m === 'efectivo' ? 'Efectivo' : 'Transferencia'}
              </button>
            ))}
          </div>
          <button type="submit" disabled={!monto} className={boton.exito}>
            <LuHandCoins /> Cobrar {monto ? formatearPesos(monto) : ''}
          </button>
          <p className="text-xs text-texto-tenue">El pago entra a la caja del turno abierto.</p>
        </form>
      )}
      {error && <Mensaje tipo="error" texto={error} className="mb-2" />}
      {ok && <Mensaje tipo="ok" texto={ok} className="mb-2" />}

      {/* ----- Historial ----- */}
      <p className="mb-1 text-sm font-medium text-texto-suave">Historial</p>
      <div className="max-h-56 overflow-y-auto rounded-lg border border-borde text-sm">
        {movimientos.length === 0 && <p className="p-3 text-center text-texto-tenue">Sin movimientos</p>}
        {movimientos.map((m) => (
          <div key={`${m.tipo}-${m.id}`} className={`flex justify-between gap-2 border-b border-borde px-2 py-1.5 ${m.anulada ? 'text-texto-tenue line-through' : ''}`}>
            <div className="min-w-0">
              <p>
                {new Date(m.fecha).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} ·{' '}
                {m.tipo === 'venta' ? 'Fiado' : `Pago (${m.detalle})`}
              </p>
              {m.tipo === 'venta' && <p className="truncate text-xs text-texto-suave">{m.detalle}</p>}
            </div>
            <span className={`shrink-0 font-medium tabular-nums ${m.tipo === 'pago' ? 'text-green-700 dark:text-green-400' : ''}`}>
              {m.tipo === 'pago' ? '−' : '+'} {formatearPesos(m.monto)}
            </span>
          </div>
        ))}
      </div>

      <button type="button" onClick={onCerrar} className={`${boton.secundario} mt-3 w-full`}>
        <LuX /> Cerrar
      </button>
    </Modal>
  )
}
