// Buscador de clientes para anotar un fiado. Si el cliente no existe, se crea desde acá.
import { useEffect, useState } from 'react'
import { LuUserPlus, LuX } from 'react-icons/lu'
import * as clientesApi from '../../api/clientes.api'
import { formatearPesos } from '../../utils/dinero'
import type { Cliente } from '../../types'
import { esTactil } from '../../utils/tactil'

interface Props {
  elegido: Cliente | null
  onElegir: (cliente: Cliente | null) => void
}

export default function SelectorCliente({ elegido, onElegir }: Props) {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    clientesApi.listar().then(setClientes).catch((e) => setError(e.message))
  }, [])

  // Si ya hay uno elegido, mostramos solo ese con la opción de cambiarlo
  if (elegido) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg bg-superficie-alt p-2">
        <div>
          <p className="font-medium">{elegido.nombre}</p>
          <p className="text-xs text-texto-suave">
            {elegido.saldo > 0 ? `Ya debe ${formatearPesos(elegido.saldo)}` : elegido.saldo < 0 ? `Tiene ${formatearPesos(-elegido.saldo)} a favor` : 'No debe nada'}
          </p>
        </div>
        <button type="button" onClick={() => onElegir(null)} title="Elegir otro cliente" className="rounded p-1 hover:bg-superficie-hover">
          <LuX />
        </button>
      </div>
    )
  }

  const buscado = texto.trim().toLowerCase()
  const coincidencias = buscado ? clientes.filter((c) => c.nombre.toLowerCase().includes(buscado)).slice(0, 5) : clientes.slice(0, 5)
  const existeExacto = clientes.some((c) => c.nombre.toLowerCase() === buscado)

  const crear = async () => {
    try {
      const nuevo = await clientesApi.crear(texto.trim(), '')
      setClientes((lista) => [...lista, nuevo])
      onElegir(nuevo)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="grid gap-1">
      <input
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          setError('')
        }}
        autoFocus={!esTactil()}
        placeholder="Buscar o crear cliente"
        className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 text-sm outline-none placeholder:text-texto-tenue focus:border-blue-600"
      />
      {coincidencias.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onElegir(c)}
          className="flex justify-between rounded px-2 py-1 text-left text-sm hover:bg-superficie-hover"
        >
          <span>{c.nombre}</span>
          {c.saldo > 0 && <span className="text-amber-600 dark:text-amber-400">debe {formatearPesos(c.saldo)}</span>}
        </button>
      ))}
      {buscado.length >= 2 && !existeExacto && (
        <button type="button" onClick={crear} className="flex items-center gap-2 rounded px-2 py-1 text-left text-sm text-blue-600 hover:bg-superficie-hover">
          <LuUserPlus /> Crear cliente "{texto.trim()}"
        </button>
      )}
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}
