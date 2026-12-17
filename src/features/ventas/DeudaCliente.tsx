// Lo que debe un cliente y qué fue lo que pidió fiado (para no equivocarse de persona al anotar un fiado).
import { useEffect, useState } from 'react'
import * as clientesApi from '../../api/clientes.api'
import { formatearPesos } from '../../utils/dinero'
import type { Cliente, MovimientoCliente } from '../../types'

const MAX = 4

export default function DeudaCliente({ cliente }: { cliente: Cliente }) {
  const [fiados, setFiados] = useState<MovimientoCliente[] | null>(null)

  useEffect(() => {
    let vigente = true
    clientesApi
      .movimientos(cliente.id)
      .then((r) => vigente && setFiados(r.movimientos.filter((m) => m.tipo === 'venta' && !m.anulada && m.monto > 0)))
      .catch(() => vigente && setFiados([]))
    return () => {
      vigente = false
    }
  }, [cliente.id])

  return (
    <div className="text-sm">
      <p className="font-semibold">
        {cliente.saldo > 0 ? `Debe ${formatearPesos(cliente.saldo)}` : cliente.saldo < 0 ? `Tiene ${formatearPesos(-cliente.saldo)} a favor` : 'No debe nada'}
      </p>
      {fiados && fiados.length > 0 && (
        <>
          <p className="mt-1 text-xs text-texto-suave">Lo que pidió fiado:</p>
          <ul className="divide-y divide-borde">
            {fiados.slice(0, MAX).map((m) => (
              <li key={m.id} className="flex items-baseline justify-between gap-2 py-1">
                <span className="min-w-0">
                  <span className="mr-1 text-xs text-texto-tenue">{new Date(m.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}</span>
                  {m.detalle}
                </span>
                <span className="shrink-0 tabular-nums">{formatearPesos(m.monto)}</span>
              </li>
            ))}
          </ul>
          {fiados.length > MAX && <p className="text-xs text-texto-tenue">y {fiados.length - MAX} más (están en Fiados)</p>}
        </>
      )}
    </div>
  )
}
