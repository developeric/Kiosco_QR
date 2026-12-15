// Botones para vender productos sin código de barras (caramelos, chicles...).
import { LuPencil, LuZap } from 'react-icons/lu'
import { formatearPesos } from '../../utils/dinero'
import type { Producto } from '../../types'

interface Props {
  productos: Producto[]
  puedeEditar: boolean // solo el dueño ve el lápiz
  onAgregar: (producto: Producto) => void
  onEditar: (producto: Producto) => void
}

// Un color de fondo distinto para cada botón, así se diferencian de un vistazo.
// El texto es negro en modo claro; en modo oscuro va claro, porque negro sobre fondo oscuro no se lee.
// Tailwind necesita ver las clases escritas completas, por eso van en una lista y no armadas con variables.
// Si hay más productos que colores, se vuelve a empezar (por eso el "%").
const COLORES = [
  'bg-amber-100 text-black hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:hover:bg-amber-900/60',
  'bg-pink-100 text-black hover:bg-pink-200 dark:bg-pink-900/40 dark:text-pink-200 dark:hover:bg-pink-900/60',
  'bg-sky-100 text-black hover:bg-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:hover:bg-sky-900/60',
  'bg-emerald-100 text-black hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-900/60',
  'bg-violet-100 text-black hover:bg-violet-200 dark:bg-violet-900/40 dark:text-violet-200 dark:hover:bg-violet-900/60',
  'bg-orange-100 text-black hover:bg-orange-200 dark:bg-orange-900/40 dark:text-orange-200 dark:hover:bg-orange-900/60',
]

export default function VentaRapida({ productos, puedeEditar, onAgregar, onEditar }: Props) {
  if (productos.length === 0) return null // si no hay productos de venta rápida, no se muestra nada

  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <LuZap className="text-amber-500" /> Venta rápida
      </h2>
      {/* grid-cols-2 + h-20 fijo: todos los botones miden exactamente lo mismo */}
      <div className="grid grid-cols-2 gap-2">
        {productos.map((p, i) => (
          // "relative" permite ubicar el lápiz con "absolute" respecto a esta caja.
          // No se puede meter un <button> dentro de otro, por eso los dos van dentro de un <div>.
          <div key={p.id} className="relative">
            <button
              onClick={() => onAgregar(p)}
              className={`flex h-20 w-full flex-col items-center justify-center rounded-lg px-7 text-sm transition-colors ${COLORES[i % COLORES.length]}`}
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
                className="absolute top-1 right-1 rounded p-1 opacity-60 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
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
