// Gastos (pagar al repartidor, comprar pan...) y retiros del dueño: sacan efectivo del cajón durante el turno.
// Bajan el "efectivo que deberías tener", así al cerrar el turno la caja cierra bien.
import { useEffect, useState } from 'react'
import { LuHandCoins, LuCheck, LuUndo2 } from 'react-icons/lu'
import * as cajaApi from '../../api/caja.api'
import InputDinero from '../../components/InputDinero'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import { hora } from '../../utils/fechas'
import type { MovimientoCaja } from '../../types'

const MOTIVOS = {
  gasto: ['Proveedor', 'Repartidor', 'Pan / facturas', 'Hielo', 'Limpieza'],
  retiro: ['Retiro del dueño', 'Pago de sueldo', 'Llevo a depositar'],
}

interface Props {
  efectivoEnCaja: number // lo que tiene que haber ahora en el cajón
  usuarioId: number
  esDueno: boolean
  onCerrar: () => void
  onCambio: () => void // se cargó o anuló algo: la pantalla de atrás actualiza el resumen
}

export default function GastosCajaModal({ efectivoEnCaja, usuarioId, esDueno, onCerrar, onCambio }: Props) {
  const [tipo, setTipo] = useState<'gasto' | 'retiro'>('gasto')
  const [monto, setMonto] = useState<number | null>(null)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [sacudir, setSacudir] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [lista, setLista] = useState<MovimientoCaja[]>([])
  const [enCaja, setEnCaja] = useState(efectivoEnCaja)

  const cargar = () => cajaApi.listar().then(setLista).catch(() => {})
  useEffect(() => {
    cargar()
  }, [])

  const fallo = (mensaje: string) => {
    setError(mensaje)
    setSacudir((n) => n + 1)
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!monto || monto <= 0) return fallo('Escribí cuánta plata salió')
    if (motivo.trim().length < 3) return fallo(tipo === 'gasto' ? 'Escribí en qué se gastó' : 'Escribí el motivo')
    if (monto > enCaja) return fallo(`En la caja tendría que haber ${formatearPesos(enCaja)}: no se puede sacar más`)
    setGuardando(true)
    try {
      const r = await cajaApi.registrar(tipo, monto, motivo.trim())
      setEnCaja(r.efectivoRestante)
      setMonto(null)
      setMotivo('')
      setError('')
      await cargar()
      onCambio()
    } catch (err) {
      fallo((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  const anular = async (m: MovimientoCaja) => {
    try {
      await cajaApi.anular(m.id)
      setEnCaja((x) => Math.round((x + m.monto) * 100) / 100)
      await cargar()
      onCambio()
    } catch (err) {
      fallo((err as Error).message)
    }
  }

  const pestana = (valor: 'gasto' | 'retiro', texto: string) => (
    <button
      type="button"
      onClick={() => {
        setTipo(valor)
        setMotivo('')
        setError('')
      }}
      className={`rounded-lg p-2 text-sm font-medium transition-colors ${
        tipo === valor ? 'bg-blue-600 text-white' : 'bg-superficie-alt text-texto-suave hover:bg-superficie-hover'
      }`}
    >
      {texto}
    </button>
  )

  return (
    <Modal titulo="Gastos y retiros" icono={<LuHandCoins className="text-blue-600" />} onCerrar={onCerrar} sacudir={sacudir}>
      <form onSubmit={guardar} className="grid gap-3">
        {esDueno && (
          <div className="grid grid-cols-2 gap-2">
            {pestana('gasto', 'Gasto')}
            {pestana('retiro', 'Retiro')}
          </div>
        )}
        <p className="text-sm text-texto-suave">
          {tipo === 'gasto' ? 'Plata del cajón que se usó para pagar algo.' : 'Plata que sacás vos de la caja.'} Se descuenta de lo que tiene que haber al cerrar el turno.
        </p>

        <div>
          <label htmlFor="monto-caja" className="mb-1 block text-sm text-texto-suave">
            ¿Cuánto sacaste?
          </label>
          <InputDinero id="monto-caja" valor={monto} onChange={(v) => { setMonto(v); setError('') }} className="text-2xl" />
        </div>

        <div>
          <label htmlFor="motivo-caja" className="mb-1 block text-sm text-texto-suave">
            {tipo === 'gasto' ? '¿En qué se gastó?' : 'Motivo'}
          </label>
          <input
            id="motivo-caja"
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value)
              setError('')
            }}
            maxLength={100}
            autoComplete="off"
            className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 outline-none focus:border-blue-600"
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {MOTIVOS[tipo].map((m) => (
              <button key={m} type="button" onClick={() => {
                  setMotivo(m)
                  setError('')
                }} className="rounded-full bg-superficie-alt px-3 py-1 text-xs hover:bg-superficie-hover">
                {m}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm">
          Efectivo que tiene que haber ahora: <b className="tabular-nums">{formatearPesos(enCaja)}</b>
          {monto ? (
            <>
              {' '}
              → quedaría <b className="tabular-nums">{formatearPesos(Math.round((enCaja - monto) * 100) / 100)}</b>
            </>
          ) : null}
        </p>

        {error && <Mensaje tipo="error" texto={error} />}
        <button type="submit" disabled={guardando} className={boton.primario}>
          <LuCheck /> Registrar {tipo === 'gasto' ? 'gasto' : 'retiro'}
        </button>

        {lista.length > 0 && (
          <div className="mt-1 border-t border-borde pt-2">
            <p className="mb-1 text-sm font-semibold">En este turno</p>
            <ul className="divide-y divide-borde text-sm">
              {lista.map((m) => (
                <li key={m.id} className={`flex items-center justify-between gap-2 py-2 ${m.anulado ? 'text-texto-tenue line-through' : ''}`}>
                  <span className="min-w-0">
                    <span className="block truncate">{m.motivo}</span>
                    <span className="block text-xs text-texto-tenue no-underline">
                      {m.tipo === 'gasto' ? 'Gasto' : 'Retiro'} · {hora(m.fecha)} · {m.usuarioNombre}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <b className="tabular-nums">−{formatearPesos(m.monto)}</b>
                    {!m.anulado && (esDueno || m.usuarioId === usuarioId) && (
                      <button type="button" onClick={() => anular(m)} title="Anular (se cargó por error)" aria-label={`Anular ${m.motivo}`} className="rounded p-1.5 text-texto-suave hover:bg-superficie-hover">
                        <LuUndo2 />
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button type="button" onClick={onCerrar} className={boton.secundario}>
          Cerrar
        </button>
      </form>
    </Modal>
  )
}
