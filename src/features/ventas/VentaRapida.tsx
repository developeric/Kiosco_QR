// Botones para vender productos sin código de barras (caramelos, chicles...).
import { useRef } from 'react'
import { LuPencil, LuZap } from 'react-icons/lu'
import { formatearPesos } from '../../utils/dinero'
import type { Producto } from '../../types'

interface Props {
  productos: Producto[]
  puedeEditar: boolean // solo el dueño ve el lápiz
  onAgregar: (producto: Producto) => void
  onEditar: (producto: Producto) => void
  compacto?: boolean // celular: tira horizontal que se desliza, para dejarla arriba sin ocupar la pantalla
}

// El color indica la CATEGORÍA: productos del mismo rubro (golosinas, bebidas...) comparten color, así se encuentran de un vistazo.
// Los que no tienen categoría van en gris neutro (no llevan un color "porque sí").
// El texto es negro en modo claro; en modo oscuro va claro, porque negro sobre fondo oscuro no se lee.
// El verde NO se usa acá: en la app significa "Efectivo / cobrar" y no debe confundirse con un rubro.
// Tailwind necesita ver las clases escritas completas, por eso van en una lista y no armadas con variables.
// El color sale del id de la categoría (no de la posición): una categoría siempre tiene el mismo color. Si hay más categorías que colores, se repiten (por eso el "%").
const COLORES = [
  'bg-amber-100 text-black hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:hover:bg-amber-900/60',
  'bg-sky-100 text-black hover:bg-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:hover:bg-sky-900/60',
  'bg-pink-100 text-black hover:bg-pink-200 dark:bg-pink-900/40 dark:text-pink-200 dark:hover:bg-pink-900/60',
  'bg-violet-100 text-black hover:bg-violet-200 dark:bg-violet-900/40 dark:text-violet-200 dark:hover:bg-violet-900/60',
]
const SIN_CATEGORIA = 'bg-slate-100 text-black hover:bg-slate-200 dark:bg-slate-700/60 dark:text-slate-100 dark:hover:bg-slate-700'
const colorDe = (p: Producto) => (p.categoriaId == null ? SIN_CATEGORIA : COLORES[p.categoriaId % COLORES.length])

const MS_APRETADO = 550 // cuánto hay que mantener apretado para editar el precio (celular)

export default function VentaRapida({ productos, puedeEditar, onAgregar, onEditar, compacto = false }: Props) {
  // Celular: el dueño mantiene apretado un botón para cambiarle el precio (el lápiz solo existe con mouse).
  // Si pasó el tiempo, se abre la edición y el "soltar" posterior NO cuenta como un toque de venta.
  const temporizador = useRef<number | undefined>(undefined)
  const fueApretadoLargo = useRef(false)
  const empezarApretado = (p: Producto) => {
    fueApretadoLargo.current = false
    if (!puedeEditar) return
    temporizador.current = window.setTimeout(() => {
      fueApretadoLargo.current = true
      navigator.vibrate?.(25)
      onEditar(p)
    }, MS_APRETADO)
  }
  const cancelarApretado = () => window.clearTimeout(temporizador.current) // también se cancela si el dedo empieza a deslizar la tira
  const tocar = (p: Producto) => {
    if (fueApretadoLargo.current) {
      fueApretadoLargo.current = false
      return
    }
    onAgregar(p)
  }

  if (productos.length === 0) return null // si no hay productos de venta rápida, no se muestra nada

  if (compacto) {
    return (
      <div className="mt-3">
        <h2 className="mb-1 flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-texto-suave">
          <LuZap className="text-amber-500" /> Venta rápida
          {puedeEditar && <span className="ml-1 font-normal">· apretá largo para editar</span>}
        </h2>
        {/* Se desliza hacia los costados; los botones mantienen el mismo alto que el resto de los toques (48 px) */}
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
          {productos.map((p) => (
            <button
              key={p.id}
              onClick={() => tocar(p)}
              onPointerDown={() => empezarApretado(p)}
              onPointerUp={cancelarApretado}
              onPointerLeave={cancelarApretado}
              onPointerCancel={cancelarApretado}
              onContextMenu={(e) => e.preventDefault()}
              className={`flex h-14 min-w-28 select-none [-webkit-touch-callout:none] active:scale-95 shrink-0 snap-start flex-col items-center justify-center rounded-lg px-3 text-sm transition-colors ${colorDe(p)}`}
            >
              <span className="line-clamp-1 text-center leading-tight">{p.nombre}</span>
              <span className="font-bold">{formatearPesos(p.precioVenta)}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <LuZap className="text-amber-500" /> Venta rápida
      </h2>
      {/* grid-cols-2 + h-20 fijo: todos los botones miden exactamente lo mismo */}
      <div className="grid grid-cols-2 gap-2">
        {productos.map((p) => (
          // "relative" permite ubicar el lápiz con "absolute" respecto a esta caja.
          // No se puede meter un <button> dentro de otro, por eso los dos van dentro de un <div>.
          <div key={p.id} className="relative">
            <button
              onClick={() => onAgregar(p)}
              className={`flex h-20 w-full flex-col items-center justify-center rounded-lg px-7 text-sm transition-colors ${colorDe(p)}`}
            >
              {/* line-clamp-2: si el nombre es largo, lo corta en 2 renglones con "..." */}
              <span className="line-clamp-2 text-center leading-tight">{p.nombre}</span>
              <span className="mt-1 font-bold">{formatearPesos(p.precioVenta)}</span>
            </button>
            {puedeEditar && (
              <button
                onClick={() => onEditar(p)}
                title="Editar precio" // texto que aparece al pasar el mouse
                aria-label={`Editar precio de ${p.nombre}`} // para lectores de pantalla
                className="absolute top-1 right-1 rounded p-1 opacity-60 pointer-coarse:hidden hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
              >
                <LuPencil size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
