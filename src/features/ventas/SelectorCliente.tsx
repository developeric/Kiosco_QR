// Para anotar un fiado: se busca al cliente o se crea ahí mismo (nombre y teléfono).
// Si el nombre o el teléfono ya existen, se muestra lo que esa persona debe y lo que pidió, para no duplicarla.
import { useEffect, useState } from 'react'
import { LuUserPlus, LuX } from 'react-icons/lu'
import * as clientesApi from '../../api/clientes.api'
import { formatearPesos } from '../../utils/dinero'
import type { Cliente } from '../../types'
import DeudaCliente from './DeudaCliente'

interface Props {
  elegido: Cliente | null
  onElegir: (cliente: Cliente | null) => void
}

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 text-sm outline-none placeholder:text-texto-tenue focus:border-blue-600'
// Que el navegador no muestre sus sugerencias de direcciones / contactos encima de la lista de clientes
const SIN_AUTOCOMPLETAR = { autoCorrect: 'off', spellCheck: false, 'data-lpignore': 'true', 'data-1p-ignore': 'true', 'data-form-type': 'other' } as const

const BOTON = 'flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium'

// Sin mayúsculas, tildes ni espacios de más: "  José  PÉREZ" = "jose perez"
const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const digitos = (t: string | null) => (t ?? '').replace(/\D/g, '')

export default function SelectorCliente({ elegido, onElegir }: Props) {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [texto, setTexto] = useState('')
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    clientesApi.listar().then(setClientes).catch((e) => setError(e.message))
  }, [])

  // Si ya hay uno elegido, mostramos solo ese con la opción de cambiarlo
  if (elegido) {
    return (
      <div className="rounded-lg bg-superficie-alt p-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium">{elegido.nombre}</p>
            {elegido.telefono && <p className="text-xs text-texto-suave">{elegido.telefono}</p>}
          </div>
          <button type="button" onClick={() => onElegir(null)} title="Elegir otro cliente" aria-label="Elegir otro cliente" className="grid size-9 shrink-0 place-items-center rounded hover:bg-superficie-hover">
            <LuX />
          </button>
        </div>
        <DeudaCliente cliente={elegido} />
      </div>
    )
  }

  const empezarACrear = () => {
    // Lo que ya escribió en el buscador pasa al formulario: números = teléfono, letras = nombre
    if (/^[\d\s+()-]+$/.test(texto.trim()) && digitos(texto).length >= 3) setTelefono(texto.trim())
    else setNombre(texto.trim())
    setError('')
    setCreando(true)
  }

  // ----- Crear cliente -----
  if (creando) {
    const nombreN = normalizar(nombre)
    const telN = digitos(telefono)
    // Misma persona: mismo nombre, o mismo teléfono (a partir de 6 números, para no confundirse con cualquier cosa)
    const existente = clientes.find((c) => (nombreN.length >= 2 && normalizar(c.nombre) === nombreN) || (telN.length >= 6 && digitos(c.telefono) === telN))

    const crear = async () => {
      setGuardando(true)
      try {
        const nuevo = await clientesApi.crear(nombre.trim(), telefono.trim())
        setClientes((lista) => [...lista, nuevo])
        onElegir(nuevo)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setGuardando(false)
      }
    }

    return (
      <div className="grid gap-2">
        <input
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value)
            setError('')
          }}
          maxLength={80}
          placeholder="Nombre"
          aria-label="Nombre del cliente"
          name="kiosco-cliente-nombre"
          autoComplete="off"
          {...SIN_AUTOCOMPLETAR}
          className={CAMPO}
        />
        <input
          value={telefono}
          onChange={(e) => {
            setTelefono(e.target.value)
            setError('')
          }}
          maxLength={30}
          inputMode="tel"
          placeholder="Teléfono"
          aria-label="Teléfono del cliente"
          name="kiosco-cliente-telefono"
          autoComplete="off"
          {...SIN_AUTOCOMPLETAR}
          className={CAMPO}
        />

        {existente ? (
          <div className="rounded-lg border-2 border-amber-400 bg-amber-50 p-2 text-black dark:bg-amber-950/40 dark:text-amber-100">
            <p className="mb-1 text-sm">
              Ya existe <b>{existente.nombre}</b>
              {existente.telefono && <> · {existente.telefono}</>}
            </p>
            <DeudaCliente cliente={existente} />
            <button type="button" onClick={() => onElegir(existente)} className={`${BOTON} mt-2 w-full bg-blue-600 text-white hover:bg-blue-700`}>
              Es esta persona
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={crear}
            disabled={guardando || nombreN.length < 2}
            className={`${BOTON} bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50`}
          >
            <LuUserPlus /> Crear cliente y fiar
          </button>
        )}
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        <button type="button" onClick={() => setCreando(false)} className={`${BOTON} bg-superficie-alt hover:bg-superficie-hover`}>
          Volver a buscar
        </button>
      </div>
    )
  }

  // ----- Buscar -----
  const buscado = normalizar(texto)
  const buscadoNum = digitos(texto)
  const coincidencias = buscado
    ? clientes.filter((c) => normalizar(c.nombre).includes(buscado) || (buscadoNum.length >= 3 && digitos(c.telefono).includes(buscadoNum))).slice(0, 5)
    : clientes.slice(0, 5)

  return (
    <div className="grid gap-1">
      <input
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          setError('')
        }}
        placeholder="Buscar cliente (nombre o teléfono)"
        name="kiosco-buscar-cliente"
        autoComplete="off"
        {...SIN_AUTOCOMPLETAR}
        className={CAMPO}
      />
      {coincidencias.map((c) => (
        <button key={c.id} type="button" onClick={() => onElegir(c)} className="flex min-h-11 items-center justify-between gap-2 rounded px-2 py-1 text-left text-sm hover:bg-superficie-hover">
          <span className="min-w-0">
            {c.nombre}
            {c.telefono && <span className="ml-2 text-xs text-texto-tenue">{c.telefono}</span>}
          </span>
          {c.saldo > 0 && <span className="shrink-0 text-amber-600 dark:text-amber-400">debe {formatearPesos(c.saldo)}</span>}
        </button>
      ))}
      <button type="button" onClick={empezarACrear} className={`${BOTON} justify-start text-blue-600 hover:bg-superficie-hover dark:text-blue-400`}>
        <LuUserPlus /> Cliente nuevo
      </button>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}
