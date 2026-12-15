// Campo del lector de código de barras.
// La pistola "escribe" el código como un teclado y al final manda Enter.
import { useEffect, useRef, useState } from 'react'
import { LuScanBarcode } from 'react-icons/lu'
import type { Producto } from '../../types'

interface Props {
  productos: Producto[]
  onEncontrado: (producto: Producto) => void
  onNoEncontrado: (codigo: string) => void
  bloqueado: boolean // true cuando hay una ventana abierta: ahí no hay que robarle el foco
}

export default function Escaner({ productos, onEncontrado, onNoEncontrado, bloqueado }: Props) {
  const [codigo, setCodigo] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const enfocar = () => inputRef.current?.focus()

  // Cuando se cierra una ventana (bloqueado pasa a false), el cursor vuelve al escáner.
  useEffect(() => {
    if (!bloqueado) enfocar()
  }, [bloqueado])

  const manejarTecla = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    const limpio = codigo.trim()
    if (!limpio) return

    // Buscamos en la lista que ya trajimos del servidor: es instantáneo y no depende de la red.
    const producto = productos.find((p) => p.codigo === limpio)
    if (producto) onEncontrado(producto)
    else onNoEncontrado(limpio)
    setCodigo('')
  }

  return (
    <div className="relative">
      <LuScanBarcode className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-2xl text-blue-500" />
      <input
        ref={inputRef}
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        onKeyDown={manejarTecla}
        // Si pierde el foco (click en un botón), lo recupera enseguida para que la pistola
        // siempre escriba acá. Salvo que haya una ventana abierta.
        onBlur={() => !bloqueado && setTimeout(enfocar, 0)}
        placeholder="Escaneá un producto o escribí el código y Enter"
        className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 pl-12 text-lg outline-none placeholder:text-texto-tenue focus:border-blue-600"
      />
    </div>
  )
}
