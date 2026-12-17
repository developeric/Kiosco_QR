// Más vendidos del período y productos que hay que reponer.
import { useEffect, useState } from 'react'
import { LuChevronDown, LuPackageX, LuTrophy } from 'react-icons/lu'
import * as api from '../../api/panel.api'
import * as categoriasApi from '../../api/categorias.api'
import Cargable from '../../components/Cargable'
import Tarjeta from '../../components/Tarjeta'
import { useDatos } from '../../hooks/useDatos'
import { formatearCantidad, formatearNumero, formatearPesos } from '../../utils/dinero'
import { useContextoPagina } from './contexto'
import type { Categoria } from '../../types'

const DE_A_POCOS = 5

export default function PanelProductos() {
  const [visibles, setVisibles] = useState(DE_A_POCOS)
  const { rango, version } = useContextoPagina()
  const [categoria, setCategoria] = useState('') // '' = todas
  const [categorias, setCategorias] = useState<Categoria[]>([])
  useEffect(() => {
    categoriasApi.listar().then(setCategorias).catch(() => {})
  }, [])
  const categoriaId = categoria ? Number(categoria) : undefined

  const vendidos = useDatos(() => api.masVendidos(rango.desde, rango.hasta, categoriaId), [rango.desde, rango.hasta, version, categoriaId])

  // Al cambiar de período se vuelve a mostrar solo los primeros
  const [periodo, setPeriodo] = useState(rango.desde + rango.hasta)
  if (periodo !== rango.desde + rango.hasta) {
    setPeriodo(rango.desde + rango.hasta)
    setVisibles(DE_A_POCOS)
  }
  // Al cambiar de categoría también se vuelve a mostrar solo los primeros
  const [categoriaVista, setCategoriaVista] = useState(categoria)
  if (categoriaVista !== categoria) {
    setCategoriaVista(categoria)
    setVisibles(DE_A_POCOS)
  }
  const bajos = useDatos(() => api.stockBajo(categoriaId), [version, categoriaId])

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="lg:col-span-2">
        <label htmlFor="filtro-categoria" className="sr-only">
          Categoría
        </label>
        <select
          id="filtro-categoria"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          className="w-full rounded-lg border-2 border-borde bg-superficie p-2.5 outline-none focus:border-blue-600 lg:max-w-xs"
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>

      <section>
        <h2 className="mb-2 flex items-center gap-2 font-semibold">
          <LuTrophy className="text-amber-500" /> Más vendidos
        </h2>
        <Cargable {...vendidos}>
          {(lista) =>
            lista.length === 0 ? (
              <p className="py-6 text-center text-texto-tenue">No hay ventas en este período{categoria ? ' para esa categoría' : ''}.</p>
            ) : (
              <Tarjeta>
                <ol className="space-y-3">
                  {lista.slice(0, visibles).map((p, i) => (
                    <li key={p.nombre}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="min-w-0 truncate">
                          <span className="mr-2 text-texto-tenue tabular-nums">{i + 1}.</span>
                          {p.nombre}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums">{formatearCantidad(p.unidades)} u.</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-superficie-alt">
                        <div className="h-1.5 rounded-full bg-amber-500" style={{ width: `${(p.unidades / lista[0].unidades) * 100}%` }} />
                      </div>
                      <p className="mt-0.5 text-xs text-texto-suave tabular-nums">
                        Vendido {formatearPesos(p.total)} ·{' '}
                        <span className="text-green-700 dark:text-green-400">ganancia {formatearPesos(p.ganancia)}</span>
                      </p>
                    </li>
                  ))}
                </ol>
                {lista.length > visibles && (
                  <button
                    onClick={() => setVisibles((v) => v + DE_A_POCOS)}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-superficie-alt py-2 text-sm font-medium hover:bg-superficie-hover"
                  >
                    <LuChevronDown /> Ver más
                  </button>
                )}
              </Tarjeta>
            )
          }
        </Cargable>
      </section>

      <section>
        <h2 className="mb-2 flex items-center gap-2 font-semibold">
          <LuPackageX className="text-red-500" /> Para reponer
        </h2>
        <Cargable {...bajos}>
          {(lista) =>
            lista.length === 0 ? (
              <p className="rounded-xl bg-green-50 px-3 py-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-300">
                Todo el stock {categoria ? 'de esa categoría ' : ''}está por encima del mínimo.
              </p>
            ) : (
              <Tarjeta>
                <ul className="divide-y divide-borde">
                  {lista.map((p) => (
                    <li key={p.nombre} className="flex items-center justify-between gap-2 py-2">
                      <span className="min-w-0 truncate">{p.nombre}</span>
                      <span className="shrink-0 text-sm">
                        <b className={`rounded px-2 py-0.5 tabular-nums ${p.stock <= 0 ? 'bg-red-600 text-white' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'}`}>
                          {formatearCantidad(p.stock)}
                        </b>
                        <span className="ml-2 text-texto-suave">mín. {formatearNumero(p.stock_minimo)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Tarjeta>
            )
          }
        </Cargable>
      </section>
    </div>
  )
}
