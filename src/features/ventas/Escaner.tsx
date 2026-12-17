// Campo del lector de código de barras + buscador por nombre.
// La pistola "escribe" el código como un teclado y al final manda Enter.
// Si en cambio se escribe un nombre, van apareciendo los productos que coinciden.
import { useEffect, useMemo, useRef, useState } from 'react'
import { LuCamera, LuScanBarcode } from 'react-icons/lu'
import CamaraEscaner from '../../components/CamaraEscaner'
import { formatearPesos } from '../../utils/dinero'
import { normalizar } from '../../utils/texto'
import type { Producto } from '../../types'

interface Props {
  productos: Producto[]
  onEncontrado: (producto: Producto) => void
  onNoEncontrado: (codigo: string) => void
  bloqueado: boolean // true cuando hay una ventana abierta: ahí no hay que robarle el foco
  senalEnfocar: number // cada vez que cambia este número, el cursor vuelve al escáner (ej.: después de cobrar)
}

const MAX_SUGERENCIAS = 8
// En celulares (pantalla táctil) NO se vuelve a enfocar el campo solo: abriría el teclado a cada toque.
const esTactil = () => window.matchMedia('(pointer: coarse)').matches

export default function Escaner({ productos, onEncontrado, onNoEncontrado, bloqueado, senalEnfocar }: Props) {
  const [codigo, setCodigo] = useState('')
  const [marcado, setMarcado] = useState(0) // cuál sugerencia está resaltada (flechas arriba/abajo)
  const [camara, setCamara] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const enfocar = () => {
    if (!esTactil()) inputRef.current?.focus()
  }

  // Cuando se cierra una ventana (bloqueado pasa a false) o llega la señal, el cursor vuelve al escáner.
  useEffect(() => {
    if (!bloqueado) enfocar()
  }, [bloqueado, senalEnfocar])

  // ¿El cursor está en OTRO campo de texto? (ej.: "Paga con"). Ahí no hay que sacárselo.
  const otroCampoActivo = () => {
    const activo = document.activeElement
    return activo !== inputRef.current && activo !== null && ['INPUT', 'SELECT', 'TEXTAREA'].includes(activo.tagName)
  }

  // Sugerencias: solo si lo escrito tiene alguna letra. Un código de barras son solo números
  // y la pistola escribe muy rápido: ahí no tiene sentido mostrar una lista.
  const sugerencias = useMemo(() => {
    const texto = normalizar(codigo)
    if (!texto || /^\d+$/.test(texto)) return []
    const palabras = texto.split(/\s+/) // "gaseosa col" -> todas las palabras tienen que aparecer
    return productos
      .map((p) => ({ p, nombre: normalizar(p.nombre) }))
      .filter(({ nombre }) => palabras.every((w) => nombre.includes(w)))
      .sort((a, b) => {
        // primero los que EMPIEZAN con lo escrito, después los que lo contienen, y por nombre
        const empieza = (n: string) => (n.startsWith(texto) ? 0 : 1)
        return empieza(a.nombre) - empieza(b.nombre) || a.nombre.localeCompare(b.nombre)
      })
      .slice(0, MAX_SUGERENCIAS)
      .map(({ p }) => p)
  }, [codigo, productos])

  const elegir = (producto: Producto) => {
    onEncontrado(producto)
    setCodigo('')
    setMarcado(0)
    enfocar()
  }

  // Un código leído con la cámara se trata igual que uno escrito + Enter
  const codigoDeCamara = (leido: string) => {
    setCamara(false)
    const porCodigo = productos.find((p) => p.codigo === leido)
    if (porCodigo) onEncontrado(porCodigo)
    else onNoEncontrado(leido)
  }

  const manejarTecla = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setCodigo('')
      return
    }
    if (sugerencias.length > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault() // si no, el cursor salta al principio/final del texto
      const paso = e.key === 'ArrowDown' ? 1 : -1
      setMarcado((m) => (m + paso + sugerencias.length) % sugerencias.length)
      return
    }
    if (e.key !== 'Enter') return
    const limpio = codigo.trim()
    if (!limpio) return

    // 1) ¿Es un código de barras exacto? (lista que ya trajimos del servidor: instantáneo)
    const porCodigo = productos.find((p) => p.codigo === limpio)
    if (porCodigo) return elegir(porCodigo)
    // 2) ¿Hay sugerencias por nombre? Se agrega la resaltada (por defecto, la primera).
    if (sugerencias.length > 0) return elegir(sugerencias[Math.min(marcado, sugerencias.length - 1)])
    // 3) No existe
    onNoEncontrado(limpio)
    setCodigo('')
  }

  return (
    <div className="relative">
      <LuScanBarcode className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-2xl text-blue-500" />
      <input
        ref={inputRef}
        value={codigo}
        onChange={(e) => {
          setCodigo(e.target.value)
          setMarcado(0)
        }}
        onKeyDown={manejarTecla}
        // Si pierde el foco por un click en un botón, lo recupera enseguida para que la pistola
        // siempre escriba acá. Pero NO si el cursor pasó a otro campo (ej.: "Paga con"),
        // ni si hay una ventana abierta. El chequeo se hace DENTRO del setTimeout: para ese momento
        // React ya pudo haber puesto el cursor en un campo nuevo (ej.: el de "Mixto").
        onBlur={() => {
          if (bloqueado) return
          setTimeout(() => {
            if (!otroCampoActivo()) enfocar()
          }, 0)
        }}
        placeholder="Escaneá un producto o buscalo por nombre"
        autoComplete="off"
        role="combobox"
        aria-expanded={sugerencias.length > 0}
        className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 pr-14 pl-12 text-lg outline-none placeholder:text-texto-tenue focus:border-blue-600"
      />
      <button
        type="button"
        onClick={() => setCamara(true)}
        title="Escanear con la cámara"
        aria-label="Escanear con la cámara"
        className="absolute top-1/2 right-2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-600 text-xl text-white hover:bg-blue-700"
      >
        <LuCamera />
      </button>
      {camara && <CamaraEscaner onCodigo={codigoDeCamara} onCerrar={() => setCamara(false)} />}

      {/* Lista de coincidencias. onMouseDown + preventDefault: al hacer click no se le quita el foco al campo. */}
      {sugerencias.length > 0 && (
        <ul
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-20 mt-1 max-h-96 w-full overflow-y-auto rounded-lg border border-borde bg-superficie shadow-lg"
        >
          {sugerencias.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === marcado}
              onMouseEnter={() => setMarcado(i)}
              onClick={() => elegir(p)}
              className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 ${
                i === marcado ? 'bg-blue-50 dark:bg-blue-900/30' : ''
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{p.nombre}</span>
                <span className={`text-xs ${p.stock <= 0 ? 'text-red-600 dark:text-red-400' : 'text-texto-suave'}`}>
                  {p.stock <= 0 ? 'Sin stock' : `Stock: ${p.stock}`}
                </span>
              </span>
              <span className="font-bold tabular-nums">{formatearPesos(p.precioVenta)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
