// Quién debe plata y cuánto.
import { LuPhone } from 'react-icons/lu'
import * as api from '../../api/movil.api'
import Cargable from '../../components/Cargable'
import Tarjeta from '../../components/Tarjeta'
import { useDatos } from '../../hooks/useDatos'
import { formatearPesos } from '../../lib/dinero'
import { diaCorto } from '../../lib/fechas'
import { useContextoPagina } from '../../layout/contexto'

export default function PantallaFiados() {
  const { version } = useContextoPagina()
  const { datos, error, cargando } = useDatos(api.fiados, [version])

  return (
    <Cargable datos={datos} error={error} cargando={cargando}>
      {(f) => (
        <div className="grid items-start gap-3 lg:grid-cols-3">
          <Tarjeta className="lg:col-span-3">
            <p className="text-sm text-texto-suave">Total que te deben</p>
            <p className="text-4xl font-bold text-amber-600 tabular-nums dark:text-amber-400">{formatearPesos(f.total)}</p>
            <p className="mt-1 text-sm text-texto-suave">
              {f.clientes.length} {f.clientes.length === 1 ? 'cliente' : 'clientes'}
            </p>
          </Tarjeta>

          {f.clientes.length === 0 && <p className="col-span-full py-6 text-center text-texto-tenue">Nadie debe plata. 🎉</p>}

          {f.clientes.map((c) => (
            <Tarjeta key={c.nombre}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold">{c.nombre}</p>
                  {c.ultimo_movimiento && <p className="text-xs text-texto-suave capitalize">Último movimiento: {diaCorto(c.ultimo_movimiento)}</p>}
                </div>
                <p className="text-xl font-bold tabular-nums">{formatearPesos(c.saldo)}</p>
              </div>
              {c.telefono && (
                // tel: abre el marcador del celular
                <a href={`tel:${c.telefono}`} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-superficie-alt px-3 py-1.5 text-sm">
                  <LuPhone className="text-green-600" /> {c.telefono}
                </a>
              )}
            </Tarjeta>
          ))}
        </div>
      )}
    </Cargable>
  )
}
