// Anular una venta con motivo. La venta no se borra: queda marcada como anulada,
// se devuelve el stock y queda en la auditoría quién lo hizo y por qué.
import { useState } from 'react'
import { LuBan, LuX } from 'react-icons/lu'
import * as ventasApi from '../../api/ventas.api'
import Fila from '../../components/Fila'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearCantidad } from '../../utils/dinero'
import type { Venta } from '../../types'

const MOTIVOS = ['Reembolsado', 'Error de cobro', 'Producto equivocado', 'Se arrepintió']

interface Props {
  venta: Venta
  onCancelar: () => void
  onAnulada: () => void
}

export default function AnularVentaModal({ venta, onCancelar, onAnulada }: Props) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [anulando, setAnulando] = useState(false)

  const anular = async (e: React.FormEvent) => {
    e.preventDefault()
    if (motivo.trim().length < 3) return setError('Escribí o elegí el motivo')
    setAnulando(true)
    try {
      await ventasApi.anular(venta.id, motivo.trim())
      onAnulada()
    } catch (err) {
      setError((err as Error).message)
      setAnulando(false)
    }
  }

  const hora = new Date(venta.fecha).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

  return (
    <Modal titulo="Anular venta" icono={<LuBan className="text-red-600" />} onCerrar={onCancelar}>
      <form onSubmit={anular} className="grid gap-3">
        <div className="rounded-lg bg-superficie-alt p-3 text-sm">
          <p className="mb-1 text-texto-suave">
            {hora} · {venta.vendedor} · {venta.medioPago}
            {venta.cliente && ` (${venta.cliente})`}
          </p>
          {venta.items.map((i, n) => (
            <Fila key={n} texto={`${formatearCantidad(i.cantidad)} x ${i.nombre}`} monto={Math.round(i.precioVenta * i.cantidad * 100) / 100} />
          ))}
          <div className="my-1 border-t border-borde" />
          <Fila texto="Total" monto={venta.total} fuerte />
        </div>

        <div>
          <label htmlFor="motivo" className="mb-1 block text-sm text-texto-suave">
            Motivo
          </label>
          <input
            id="motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={200}
            className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 outline-none focus:border-blue-600"
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {MOTIVOS.map((m) => (
              <button key={m} type="button" onClick={() => setMotivo(m)} className="rounded-full bg-superficie-alt px-3 py-1 text-xs hover:bg-superficie-hover">
                {m}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-texto-tenue">
          Se devuelve el stock. {venta.montoFiado > 0 && 'La deuda del cliente baja sola. '}
          Si devolvés plata, sale de la caja del turno actual y se descuenta en el cierre.
        </p>
        {error && <Mensaje tipo="error" texto={error} />}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancelar} className={boton.secundario}>
            <LuX /> Cancelar
          </button>
          <button type="submit" disabled={anulando} className={boton.peligro}>
            <LuBan /> Anular
          </button>
        </div>
      </form>
    </Modal>
  )
}
