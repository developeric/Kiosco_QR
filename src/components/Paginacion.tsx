// Números de página abajo de una lista: ‹ 1 2 3 … 9 ›. No se muestra si entra todo en una página.
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'

interface Props {
  pagina: number // empieza en 1
  totalPaginas: number
  onCambiar: (pagina: number) => void
}

// Qué números mostrar: siempre la primera y la última, y unas pocas alrededor de la actual (null = "…")
function numeros(pagina: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const cerca = new Set([1, total, pagina - 1, pagina, pagina + 1].filter((n) => n >= 1 && n <= total))
  const orden = [...cerca].sort((a, b) => a - b)
  const salida: (number | null)[] = []
  orden.forEach((n, i) => {
    if (i > 0 && n - orden[i - 1] > 1) salida.push(null)
    salida.push(n)
  })
  return salida
}

const BASE = 'grid h-10 min-w-10 place-items-center rounded-lg px-2 text-sm tabular-nums'

export default function Paginacion({ pagina, totalPaginas, onCambiar }: Props) {
  if (totalPaginas <= 1) return null
  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-1.5 py-3">
      <button
        onClick={() => onCambiar(pagina - 1)}
        disabled={pagina === 1}
        aria-label="Página anterior"
        className={`${BASE} bg-superficie-alt hover:bg-superficie-hover disabled:opacity-40`}
      >
        <LuChevronLeft />
      </button>
      {numeros(pagina, totalPaginas).map((n, i) =>
        n === null ? (
          <span key={`p${i}`} className="px-1 text-texto-tenue">
            …
          </span>
        ) : (
          <button
            key={n}
            onClick={() => onCambiar(n)}
            aria-label={`Página ${n}`}
            aria-current={n === pagina ? 'page' : undefined}
            className={`${BASE} ${n === pagina ? 'bg-blue-600 font-bold text-white' : 'bg-superficie-alt hover:bg-superficie-hover'}`}
          >
            {n}
          </button>
        ),
      )}
      <button
        onClick={() => onCambiar(pagina + 1)}
        disabled={pagina === totalPaginas}
        aria-label="Página siguiente"
        className={`${BASE} bg-superficie-alt hover:bg-superficie-hover disabled:opacity-40`}
      >
        <LuChevronRight />
      </button>
    </nav>
  )
}
