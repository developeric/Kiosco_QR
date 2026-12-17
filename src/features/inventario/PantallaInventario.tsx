// Inventario: el dueño ve, busca, crea, edita y da de baja productos, y carga stock.
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LuArrowLeft,
  LuBoxes,
  LuCamera,
  LuFileDown,
  LuFileUp,
  LuPackagePlus,
  LuPencil,
  LuPlus,
  LuSearch,
  LuShieldCheck,
  LuTrash2,
  LuTriangleAlert,
} from 'react-icons/lu'
import * as categoriasApi from '../../api/categorias.api'
import * as productosApi from '../../api/productos.api'
import BotonTema from '../../components/BotonTema'
import CamaraEscaner from '../../components/CamaraEscaner'
import Mensaje, { type TipoMensaje } from '../../components/Mensaje'
import { boton } from '../../components/botones'
import { formatearNumero, formatearPesos } from '../../utils/dinero'
import type { Categoria, Producto, ResultadoImportacion } from '../../types'
import ImportarModal from './ImportarModal'
import ProductoFormModal from './ProductoFormModal'
import StockModal from './StockModal'

interface Props {
  onVolver: () => void
  onAdministracion: () => void
  textoVolver: string // "Volver a la venta" o "Volver"
}

// Qué ventana está abierta. Un solo estado en vez de varios booleanos:
// así es imposible tener dos ventanas abiertas a la vez.
type Ventana =
  | { tipo: 'nuevo'; codigo?: string }
  | { tipo: 'editar'; producto: Producto }
  | { tipo: 'stock'; producto: Producto }
  | { tipo: 'importar'; archivo: File }
  | null

const ACCION = 'inline-flex h-8 w-8 items-center justify-center rounded hover:bg-superficie-hover'
const BOTON_EXCEL = 'flex items-center gap-2 rounded-lg bg-superficie-alt px-3 py-2 text-sm hover:bg-superficie-hover'

export default function PantallaInventario({ onVolver, onAdministracion, textoVolver }: Props) {
  const [productos, setProductos] = useState<Producto[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('')
  const [soloStockBajo, setSoloStockBajo] = useState(false)
  const [ventana, setVentana] = useState<Ventana>(null)
  const [camara, setCamara] = useState(false)
  const [mensaje, setMensaje] = useState<{
    texto: string
    tipo: TipoMensaje
  } | null>(null)
  const busquedaRef = useRef<HTMLInputElement>(null)
  const archivoRef = useRef<HTMLInputElement>(null) // input de archivo escondido

  const mostrarMensaje = (texto: string, tipo: TipoMensaje) => {
    setMensaje({ texto, tipo })
    setTimeout(() => setMensaje(null), 3000)
  }

  const cargarDatos = () =>
    Promise.all([productosApi.listar(), categoriasApi.listar()])
      .then(([listaProductos, listaCategorias]) => {
        setProductos(listaProductos)
        setCategorias(listaCategorias)
      })
      .catch((err) => mostrarMensaje(err.message, 'error'))

  useEffect(() => {
    cargarDatos()
  }, [])

  // ----- Excel -----
  const exportar = async () => {
    try {
      await productosApi.exportarExcel()
    } catch (err) {
      mostrarMensaje((err as Error).message, 'error')
    }
  }

  // Cuando se elige un archivo en el explorador, abrimos la vista previa.
  const archivoElegido = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0] // files es una lista; tomamos el primero
    e.target.value = '' // lo vaciamos para poder elegir el mismo archivo otra vez
    if (archivo) setVentana({ tipo: 'importar', archivo })
  }

  const importado = (resultado: ResultadoImportacion) => {
    const r = resultado.resumen
    mostrarMensaje(`Importación lista: ${r.nuevos} nuevos, ${r.actualizados + r.reactivados} actualizados`, 'ok')
    cargarDatos() // recargamos todo: pueden haber cambiado muchos productos y categorías
    cerrarVentana()
  }

  // Diccionario id -> nombre de categoría, para mostrarlo en la tabla.
  // useMemo guarda el resultado y solo lo recalcula si cambia "categorias".
  const nombreCategoria = useMemo(() => new Map(categorias.map((c) => [c.id, c.nombre])), [categorias])

  // Lista filtrada según la búsqueda y los filtros
  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return productos.filter(
      (p) =>
        (!texto || p.nombre.toLowerCase().includes(texto) || p.codigo?.includes(texto)) &&
        (!filtroCategoria || String(p.categoriaId) === filtroCategoria) &&
        (!soloStockBajo || p.stock <= p.stockMinimo),
    )
  }, [productos, busqueda, filtroCategoria, soloStockBajo])

  // Totales del inventario completo
  const totales = useMemo(
    () => ({
      unidades: productos.reduce((s, p) => s + Math.max(p.stock, 0), 0),
      valorCosto: productos.reduce((s, p) => s + Math.max(p.stock, 0) * p.precioCompra, 0),
      valorVenta: productos.reduce((s, p) => s + Math.max(p.stock, 0) * p.precioVenta, 0),
      stockBajo: productos.filter((p) => p.stock <= p.stockMinimo).length,
    }),
    [productos],
  )

  // Si se escanea un código con la pistola en el buscador:
  // existe -> se abre para cargar stock | no existe -> se abre "nuevo producto" con ese código.
  const abrirPorCodigo = (codigo: string) => {
    const existente = productos.find((p) => p.codigo === codigo)
    setVentana(existente ? { tipo: 'stock', producto: existente } : { tipo: 'nuevo', codigo })
    setBusqueda('')
  }

  const enterEnBusqueda = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    const codigo = busqueda.trim()
    if (!/^\d{4,}$/.test(codigo)) return // solo si parece un código de barras (4 o más dígitos)
    // preventDefault: si no, el mismo Enter "aprieta" el formulario que se abre y lo envía vacío.
    e.preventDefault()
    abrirPorCodigo(codigo)
  }

  // Reemplaza un producto en la lista (o lo agrega si es nuevo) y la mantiene ordenada por nombre.
  const actualizarEnLista = (producto: Producto) => {
    setProductos((lista) => [...lista.filter((p) => p.id !== producto.id), producto].sort((a, b) => a.nombre.localeCompare(b.nombre)))
  }

  const cerrarVentana = () => {
    setVentana(null)
    busquedaRef.current?.focus() // listo para escanear el siguiente
  }

  const darDeBaja = async (producto: Producto) => {
    if (!window.confirm(`¿Dar de baja "${producto.nombre}"? Deja de aparecer en la venta (las ventas viejas se conservan).`)) return
    try {
      await productosApi.desactivar(producto.id)
      setProductos((lista) => lista.filter((p) => p.id !== producto.id))
      mostrarMensaje(`"${producto.nombre}" dado de baja`, 'ok')
    } catch (err) {
      mostrarMensaje((err as Error).message, 'error')
    }
  }

  return (
    <div className="min-h-screen p-4">
      {/* ----- Barra superior ----- */}
      <header className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-2 rounded-xl bg-superficie px-4 py-2 shadow">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <LuBoxes className="text-blue-600" /> Inventario
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <BotonTema />
          {/* Las decisiones importantes (empleados, aumentos, backups) están aparte */}
          <button
            onClick={onAdministracion}
            className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-white hover:bg-slate-900 max-lg:hidden acciones-pc dark:bg-slate-600 dark:hover:bg-slate-500"
          >
            <LuShieldCheck /> Ajustes
          </button>
          <button
            onClick={onVolver}
            className="flex items-center gap-2 rounded-lg bg-superficie-alt px-3 py-1.5 text-sm hover:bg-superficie-hover max-lg:hidden acciones-pc"
          >
            <LuArrowLeft /> {textoVolver}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl rounded-xl bg-superficie p-4 shadow">
        {/* ----- Resumen ----- */}
        <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Dato titulo="Productos" valor={formatearNumero(productos.length)} />
          <Dato titulo="Unidades en stock" valor={formatearNumero(totales.unidades)} />
          <Dato titulo="Valor al costo" valor={formatearPesos(totales.valorCosto)} />
          <Dato titulo="Valor a la venta" valor={formatearPesos(totales.valorVenta)} />
        </div>

        {/* ----- Herramientas ----- */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-full sm:min-w-60 sm:basis-0">
            <LuSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-texto-tenue" />
            <input
              ref={busquedaRef}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={enterEnBusqueda}
              autoFocus={!window.matchMedia('(pointer: coarse)').matches}
              placeholder="Buscar o escanear un código"
              className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 pr-11 pl-9 outline-none placeholder:text-texto-tenue focus:border-blue-600"
            />
            <button
              type="button"
              onClick={() => setCamara(true)}
              title="Escanear con la cámara"
              aria-label="Escanear con la cámara"
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md bg-blue-600 p-1.5 text-white hover:bg-blue-700"
            >
              <LuCamera />
            </button>
          </div>
          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="rounded-lg border-2 border-borde bg-superficie p-2"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          <button
            onClick={() => setSoloStockBajo((v) => !v)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
              soloStockBajo
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-superficie-alt hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-900/40 dark:hover:text-red-300'
            }`}
          >
            <LuTriangleAlert /> Stock bajo ({totales.stockBajo})
          </button>
          <button onClick={() => setVentana({ tipo: 'nuevo' })} className={`${boton.primario} py-2`}>
            <LuPlus /> Nuevo producto
          </button>
        </div>

        {mensaje && <Mensaje tipo={mensaje.tipo} texto={mensaje.texto} className="mb-3" />}

        {/* ----- Tabla ----- */}
        {/* overflow-x-auto: en pantallas chicas la tabla se puede deslizar de costado */}
        {/* Celular: una tarjeta por producto */}
        <ul className="divide-y divide-borde md:hidden">
          {filtrados.map((p) => {
            const ganancia = p.precioVenta - p.precioCompra
            const stockBajo = p.stock <= p.stockMinimo
            return (
              <li key={p.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {p.nombre}
                      {p.ventaRapida && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-black dark:bg-amber-900/40 dark:text-amber-200">
                          venta rápida
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-texto-suave">
                      {p.categoriaId ? nombreCategoria.get(p.categoriaId) : 'Sin categoría'}
                      {p.codigo && ` · ${p.codigo}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-sm tabular-nums ${
                      stockBajo ? 'bg-red-100 font-bold text-red-800 dark:bg-red-900/40 dark:text-red-300' : 'bg-superficie-alt'
                    }`}
                  >
                    {formatearNumero(p.stock)} u.
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <p className="text-sm tabular-nums">
                    <b>{formatearPesos(p.precioVenta)}</b>
                    <span className="ml-2 text-xs text-texto-suave">costo {formatearPesos(p.precioCompra)}</span>
                    <span
                      className={`ml-2 text-xs ${ganancia < 0 ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}
                    >
                      +{formatearPesos(ganancia)}
                    </span>
                  </p>
                  <div className="flex">
                    <button
                      onClick={() => setVentana({ tipo: 'stock', producto: p })}
                      aria-label="Cargar stock"
                      className={`${ACCION} h-10 w-10 text-green-600`}
                    >
                      <LuPackagePlus />
                    </button>
                    <button
                      onClick={() => setVentana({ tipo: 'editar', producto: p })}
                      aria-label="Editar"
                      className={`${ACCION} h-10 w-10 text-blue-600`}
                    >
                      <LuPencil />
                    </button>
                    <button onClick={() => darDeBaja(p)} aria-label="Dar de baja" className={`${ACCION} h-10 w-10 text-red-500`}>
                      <LuTrash2 />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-borde text-texto-suave">
              <tr>
                <th className="py-2">Producto</th>
                <th>Código</th>
                <th>Categoría</th>
                <th className="text-right">Compra</th>
                <th className="text-right">Venta</th>
                <th className="text-right">Ganancia</th>
                <th className="text-right">Stock</th>
                <th className="w-28"></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => {
                const ganancia = p.precioVenta - p.precioCompra
                const stockBajo = p.stock <= p.stockMinimo
                return (
                  <tr key={p.id} className="border-b border-borde">
                    <td className="py-2">
                      {p.nombre}
                      {p.ventaRapida && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-black dark:bg-amber-900/40 dark:text-amber-200">
                          venta rápida
                        </span>
                      )}
                    </td>
                    <td className="text-texto-suave tabular-nums">{p.codigo ?? '—'}</td>
                    <td className="text-texto-suave">{p.categoriaId ? nombreCategoria.get(p.categoriaId) : '—'}</td>
                    <td className="text-right tabular-nums">{formatearPesos(p.precioCompra)}</td>
                    <td className="text-right tabular-nums">{formatearPesos(p.precioVenta)}</td>
                    <td
                      className={`text-right tabular-nums ${ganancia < 0 ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}
                    >
                      {formatearPesos(ganancia)}
                    </td>
                    <td className="text-right">
                      <span
                        title={stockBajo ? `Está en el mínimo o por debajo (mínimo: ${p.stockMinimo})` : undefined}
                        className={`rounded px-2 py-0.5 tabular-nums ${
                          stockBajo ? 'bg-red-100 font-bold text-red-800 dark:bg-red-900/40 dark:text-red-300' : ''
                        }`}
                      >
                        {formatearNumero(p.stock)}
                      </span>
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <button
                        onClick={() => setVentana({ tipo: 'stock', producto: p })}
                        title="Cargar stock"
                        className={`${ACCION} text-green-600`}
                      >
                        <LuPackagePlus />
                      </button>
                      <button
                        onClick={() => setVentana({ tipo: 'editar', producto: p })}
                        title="Editar"
                        className={`${ACCION} text-blue-600`}
                      >
                        <LuPencil />
                      </button>
                      <button onClick={() => darDeBaja(p)} title="Dar de baja" className={`${ACCION} text-red-500`}>
                        <LuTrash2 />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {filtrados.length === 0 && (
          <p className="py-8 text-center text-texto-tenue">
            {productos.length === 0 ? 'Todavía no cargaste productos. Empezá con "Nuevo producto".' : 'No hay productos que coincidan.'}
          </p>
        )}
        {/* ----- Excel: abajo a la derecha, después de todos los productos ----- */}
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={exportar} title="Descargar el inventario como Excel" className={BOTON_EXCEL}>
            <LuFileDown className="text-green-600" /> Exportar
          </button>
          {/* El input de archivo es feo y difícil de estilizar: lo escondemos y lo "clickeamos" desde un botón. */}
          <input ref={archivoRef} type="file" accept=".xlsx" onChange={archivoElegido} className="hidden" />
          <button onClick={() => archivoRef.current?.click()} title="Cargar productos desde un Excel" className={BOTON_EXCEL}>
            <LuFileUp className="text-green-600" /> Importar
          </button>
        </div>
      </main>

      {camara && (
        <CamaraEscaner
          onCodigo={(c) => {
            setCamara(false)
            abrirPorCodigo(c)
          }}
          onCerrar={() => setCamara(false)}
        />
      )}

      {/* ----- Ventanas ----- */}
      {(ventana?.tipo === 'nuevo' || ventana?.tipo === 'editar') && (
        <ProductoFormModal
          producto={ventana.tipo === 'editar' ? ventana.producto : null}
          codigoInicial={ventana.tipo === 'nuevo' ? ventana.codigo : undefined}
          categorias={categorias}
          onCategoriaCreada={(c) =>
            setCategorias((lista) =>
              lista.some((x) => x.id === c.id) ? lista : [...lista, c].sort((a, b) => a.nombre.localeCompare(b.nombre)),
            )
          }
          onCancelar={cerrarVentana}
          onGuardado={(producto, esNuevo) => {
            actualizarEnLista(producto)
            mostrarMensaje(esNuevo ? `"${producto.nombre}" creado` : `"${producto.nombre}" actualizado`, 'ok')
            cerrarVentana()
          }}
        />
      )}
      {ventana?.tipo === 'importar' && <ImportarModal archivo={ventana.archivo} onCancelar={cerrarVentana} onImportado={importado} />}
      {ventana?.tipo === 'stock' && (
        <StockModal
          producto={ventana.producto}
          onCancelar={cerrarVentana}
          onGuardado={(producto) => {
            actualizarEnLista(producto)
            mostrarMensaje(`Stock de "${producto.nombre}": ${formatearNumero(producto.stock)}`, 'ok')
            cerrarVentana()
          }}
        />
      )}
    </div>
  )
}

// Tarjetita del resumen de arriba
function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-lg bg-superficie-alt p-3">
      <p className="text-xs text-texto-suave">{titulo}</p>
      <p className="truncate text-lg font-bold tabular-nums" title={valor}>
        {valor}
      </p>
    </div>
  )
}
