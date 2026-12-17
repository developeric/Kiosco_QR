// Fiados: clientes con cuenta corriente. Se ve quién debe cuánto y se registran pagos.
// La usan el dueño y los empleados.
import { useEffect, useMemo, useState } from 'react'
import { LuArrowLeft, LuNotebookPen, LuSearch, LuUserPlus } from 'react-icons/lu'
import * as clientesApi from '../../api/clientes.api'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import type { Cliente } from '../../types'
import ClienteModal from './ClienteModal'

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 outline-none placeholder:text-texto-tenue focus:border-blue-600'

export default function PantallaFiados({ onVolver }: { onVolver: () => void }) {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [soloDeudores, setSoloDeudores] = useState(true)
  const [abierto, setAbierto] = useState<Cliente | null>(null)
  const [creando, setCreando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [nuevoTelefono, setNuevoTelefono] = useState('')
  const [error, setError] = useState('')

  const cargar = () => clientesApi.listar().then(setClientes).catch((e) => setError(e.message))
  useEffect(() => {
    cargar()
  }, [])

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return clientes.filter((c) => (!texto || c.nombre.toLowerCase().includes(texto)) && (!soloDeudores || c.saldo > 0))
  }, [clientes, busqueda, soloDeudores])

  const totalAdeudado = clientes.reduce((s, c) => s + Math.max(c.saldo, 0), 0)

  const crear = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const nuevo = await clientesApi.crear(nuevoNombre, nuevoTelefono)
      setClientes((lista) => [...lista, nuevo])
      setCreando(false)
      setNuevoNombre('')
      setNuevoTelefono('')
      setError('')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="min-h-screen p-4">
      <header className="mx-auto mb-4 flex max-w-4xl items-center justify-between rounded-xl bg-superficie px-4 py-2 shadow">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <LuNotebookPen className="text-green-600" /> Fiados
        </h1>
        <div className="flex items-center gap-2">
          <button onClick={onVolver} className="flex items-center gap-2 rounded-lg bg-superficie-alt px-3 py-1.5 text-sm hover:bg-superficie-hover max-lg:hidden acciones-pc">
            <LuArrowLeft /> Volver
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl rounded-xl bg-superficie p-4 shadow">
        <div className="mb-3 rounded-lg bg-superficie-alt p-3">
          <p className="text-xs text-texto-suave">Total que te deben</p>
          <p className="text-2xl font-bold tabular-nums">{formatearPesos(totalAdeudado)}</p>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1">
            <LuSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-texto-tenue" />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar cliente" name="kiosco-buscar-cliente" autoComplete="off" className={`${CAMPO} pl-9`} />
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={soloDeudores} onChange={(e) => setSoloDeudores(e.target.checked)} className="h-5 w-5 accent-blue-600" />
            <span>Solo los que deben</span>
          </label>
          <button onClick={() => setCreando(true)} className={`${boton.primario} py-2`}>
            <LuUserPlus /> Nuevo cliente
          </button>
        </div>

        {error && !creando && <Mensaje tipo="error" texto={error} className="mb-3" />}

        <div className="divide-y divide-borde">
          {filtrados.map((c) => (
            <button key={c.id} onClick={() => setAbierto(c)} className="flex w-full items-center justify-between gap-2 px-2 py-2 text-left hover:bg-superficie-alt">
              <span>
                <span className="font-medium">{c.nombre}</span>
                {c.telefono && <span className="ml-2 text-xs text-texto-suave">{c.telefono}</span>}
                {c.ultimoMovimiento && (
                  <span className="ml-2 text-xs text-texto-tenue">último: {new Date(c.ultimoMovimiento).toLocaleDateString('es-AR')}</span>
                )}
              </span>
              <span
                className={`rounded px-2 py-0.5 text-sm font-medium tabular-nums ${
                  c.saldo > 0
                    ? 'bg-amber-100 text-black dark:bg-amber-900/40 dark:text-amber-100'
                    : c.saldo < 0
                      ? 'bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200'
                      : 'text-texto-suave'
                }`}
              >
                {c.saldo > 0 ? `debe ${formatearPesos(c.saldo)}` : c.saldo < 0 ? `a favor ${formatearPesos(-c.saldo)}` : 'al día'}
              </span>
            </button>
          ))}
        </div>
        {filtrados.length === 0 && (
          <p className="py-8 text-center text-texto-tenue">{clientes.length === 0 ? 'Todavía no hay clientes con fiado.' : 'Nadie coincide con la búsqueda.'}</p>
        )}
      </main>

      {abierto && <ClienteModal cliente={abierto} onCerrar={() => setAbierto(null)} onPagoRegistrado={cargar} />}

      {creando && (
        <Modal titulo="Nuevo cliente" icono={<LuUserPlus className="text-blue-600" />} onCerrar={() => setCreando(false)}>
          <form onSubmit={crear} className="grid gap-3">
            <input value={nuevoNombre} onChange={(e) => setNuevoNombre(e.target.value)} maxLength={80} placeholder="Nombre" name="kiosco-cliente-nombre" autoComplete="off" className={CAMPO} />
            <input value={nuevoTelefono} onChange={(e) => setNuevoTelefono(e.target.value)} maxLength={30} placeholder="Teléfono (opcional)" name="kiosco-cliente-telefono" autoComplete="off" className={CAMPO} />
            {error && <Mensaje tipo="error" texto={error} />}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setCreando(false)} className={boton.secundario}>
                Cancelar
              </button>
              <button type="submit" disabled={nuevoNombre.trim().length < 2} className={boton.primario}>
                Crear
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
