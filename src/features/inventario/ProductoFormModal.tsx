// Formulario para crear o editar un producto.
// Si recibe "producto" es edición; si recibe null, es un producto nuevo.
import { useRef, useState } from 'react'
import { LuPackagePlus, LuPencil, LuPlus, LuSave, LuX } from 'react-icons/lu'
import * as categoriasApi from '../../api/categorias.api'
import * as productosApi from '../../api/productos.api'
import InputCantidad from '../../components/InputCantidad'
import InputKilos from '../../components/InputKilos'
import InputDinero from '../../components/InputDinero'
import ExitoAnimado from '../../components/ExitoAnimado'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import { esCategoriaPorPeso } from '../../utils/categoriasIniciales'
import type { Categoria, Producto } from '../../types'

interface Props {
  producto: Producto | null
  codigoInicial?: string // si se escaneó un código que no existe, viene precargado
  categorias: Categoria[]
  onCategoriaCreada: (categoria: Categoria) => void
  onCancelar: () => void
  onGuardado: (producto: Producto, esNuevo: boolean) => void
}

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 outline-none placeholder:text-texto-tenue focus:border-blue-600'
const ETIQUETA = 'mb-1 block text-sm text-texto-suave'
const NUEVA_CATEGORIA = 'nueva' // valor especial del <select>

export default function ProductoFormModal({ producto, codigoInicial = '', categorias, onCategoriaCreada, onCancelar, onGuardado }: Props) {
  const esNuevo = producto === null

  // "?." y "??": si es nuevo (producto null), arranca con valores vacíos.
  const [codigo, setCodigo] = useState(producto?.codigo ?? codigoInicial)
  const [nombre, setNombre] = useState(producto?.nombre ?? '')
  const [categoriaId, setCategoriaId] = useState<string>(producto?.categoriaId ? String(producto.categoriaId) : '')
  const [nuevaCategoria, setNuevaCategoria] = useState('')
  const [precioCompra, setPrecioCompra] = useState<number | null>(producto?.precioCompra ?? null)
  const [precioVenta, setPrecioVenta] = useState<number | null>(producto?.precioVenta ?? null)
  const [stock, setStock] = useState<number | null>(esNuevo ? null : producto.stock)
  const [stockMinimo, setStockMinimo] = useState<number | null>(producto?.stockMinimo ?? null)
  const [ventaRapida, setVentaRapida] = useState(producto?.ventaRapida ?? false)
  const [retornable, setRetornable] = useState(producto?.retornable ?? false)
  const [kiloMarcado, setPorKilo] = useState(producto?.porKilo ?? false)
  const [precioEnvase, setPrecioEnvase] = useState<number | null>(producto?.retornable ? producto.precioEnvase : null)
  const [error, setErrorSolo] = useState('')
  const [sacudir, setSacudir] = useState(0) // sube cada vez que algo sale mal: la ventana se sacude
  const [exito, setExito] = useState('') // texto del tilde animado cuando se guardó bien
  // Un error nuevo (o repetido) siempre se avisa con el sacudón
  const setError = (texto: string) => {
    setErrorSolo(texto)
    if (texto) setSacudir((n) => n + 1)
  }
  const [guardando, setGuardando] = useState(false)

  const nombreRef = useRef<HTMLInputElement>(null)

  // La pistola manda Enter al final del código: en este campo NO tiene que enviar el formulario,
  // sino pasar al siguiente campo (el nombre).
  const enterEnCodigo = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      nombreRef.current?.focus()
    }
  }

  // En un producto nuevo, elegir una categoría "A granel" ya tilda "Precio por kilo" (se puede destildar)
  // Si "por kilo" lo tildó la categoría y después se cambia a otra, se destilda solo (si lo tocó la persona, se respeta).
  const kiloPorCategoria = useRef(false)
  const elegirCategoria = (valor: string) => {
    setCategoriaId(valor)
    if (producto) return
    if (esCategoriaPorPeso(categorias.find((c) => String(c.id) === valor)?.nombre)) {
      setPorKilo(true)
      kiloPorCategoria.current = true
    } else if (kiloPorCategoria.current) {
      setPorKilo(false)
      kiloPorCategoria.current = false
    }
  }

  // El envase retornable solo existe en la categoría Bebidas
  const esBebida = categorias.find((c) => String(c.id) === categoriaId)?.nombre.trim().toLowerCase() === 'bebidas'
  const porKilo = kiloMarcado && !esBebida // en Bebidas no hay precio por kilo (si cambia la categoría, se desmarca solo)

  const ganancia = precioCompra !== null && precioVenta !== null ? precioVenta - precioCompra : null
  // Margen sobre el costo: cuánto % le ganás a lo que te costó
  const margen = ganancia !== null && precioCompra ? Math.round((ganancia / precioCompra) * 100) : null

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // ----- Validaciones antes de ir al servidor -----
    if (!nombre.trim()) return setError('Poné el nombre del producto')
    if (precioCompra === null || precioVenta === null) return setError('Completá el precio de compra y el de venta')
    if (categoriaId === NUEVA_CATEGORIA && !nuevaCategoria.trim()) return setError('Escribí el nombre de la nueva categoría')
    if (precioVenta < precioCompra && !window.confirm('El precio de venta es menor al de compra: se vendería a pérdida. ¿Guardar igual?')) {
      return
    }

    const conEnvase = esBebida && retornable && !porKilo
    if (conEnvase && !precioEnvase) return setError('Poné cuánto se cobra el envase')

    setGuardando(true)
    try {
      // Si eligió "Nueva categoría", primero la creamos y usamos su id.
      let idCategoria: number | null = categoriaId ? Number(categoriaId) : null
      if (categoriaId === NUEVA_CATEGORIA) {
        const creada = await categoriasApi.crear(nuevaCategoria.trim())
        onCategoriaCreada(creada)
        idCategoria = creada.id
      }

      const datos = {
        codigo: codigo.trim() || null,
        nombre: nombre.trim(),
        categoriaId: idCategoria,
        precioCompra,
        precioVenta,
        stockMinimo: stockMinimo ?? 0,
        ventaRapida,
        retornable: conEnvase,
        porKilo,
        precioEnvase: conEnvase ? (precioEnvase ?? 0) : 0,
      }
      const guardado = esNuevo
        ? await productosApi.crear({ ...datos, stock: stock ?? 0 })
        : await productosApi.editar(producto.id, datos)
      // Tilde animado un instante antes de cerrar la ventana
      setExito(esNuevo ? 'Producto creado' : 'Cambios guardados')
      await new Promise((r) => window.setTimeout(r, 900))
      onGuardado(guardado, esNuevo)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      titulo={esNuevo ? 'Nuevo producto' : 'Editar producto'}
      icono={esNuevo ? <LuPackagePlus className="text-blue-600" /> : <LuPencil className="text-blue-600" />}
      ancho="grande"
      sacudir={sacudir}
      onCerrar={guardando || exito ? undefined : onCancelar} // no se cierra a medio guardar
    >
      {exito && <ExitoAnimado texto={exito} />}
      <form onSubmit={guardar} className="grid gap-3">
        <div>
          {/* htmlFor conecta la etiqueta con el campo: tocar la etiqueta pone el cursor en el campo */}
          <label htmlFor="codigo" className={ETIQUETA}>
            Código de barras <span className="text-texto-tenue">(escaneá con la pistola o dejalo vacío)</span>
          </label>
          <input
            id="codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            onKeyDown={enterEnCodigo}
            maxLength={30}
            placeholder="Ej: 7790001000011"
            className={CAMPO}
          />
        </div>

        <div>
          <label htmlFor="nombre" className={ETIQUETA}>
            Nombre
          </label>
          <input
            id="nombre"
            ref={nombreRef}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={120}
            placeholder="Ej: Gaseosa cola 500ml"
            className={CAMPO}
          />
        </div>

        <div>
          <label htmlFor="categoria" className={ETIQUETA}>
            Categoría
          </label>
          <select id="categoria" value={categoriaId} onChange={(e) => elegirCategoria(e.target.value)} className={CAMPO}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
            <option value={NUEVA_CATEGORIA}>+ Nueva categoría…</option>
          </select>
          {categoriaId === NUEVA_CATEGORIA && (
            <div className="mt-2 flex items-center gap-2">
              <LuPlus className="shrink-0 text-texto-suave" />
              <input
                value={nuevaCategoria}
                onChange={(e) => setNuevaCategoria(e.target.value)}
                maxLength={50}
                placeholder="Nombre de la categoría (ej: Lácteos)"
                className={CAMPO}
              />
            </div>
          )}
        </div>

        {/* Retornable (solo bebidas) y Precio por kilo: cada casilla muestra su precio al tildarse */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-superficie-alt p-3">
          {esBebida && !porKilo && (
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="checkbox" checked={retornable} onChange={(e) => setRetornable(e.target.checked)} className="h-5 w-5 accent-blue-600" />
              <span className="font-medium">Retornable</span>
            </label>
          )}
          {esBebida && !porKilo && retornable && (
            <div className="flex items-center gap-2">
              <label htmlFor="envase" className="text-sm text-texto-suave">
                Precio del envase
              </label>
              <div className="w-36">
                <InputDinero id="envase" valor={precioEnvase} onChange={setPrecioEnvase} />
              </div>
            </div>
          )}
          {/* Bebidas: puede ser retornable. Cualquier otra categoría: puede ser por kilo. Nunca las dos. */}
          {!esBebida && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={porKilo}
              onChange={(e) => {
                setPorKilo(e.target.checked)
                kiloPorCategoria.current = false // ya lo decidió la persona
                if (e.target.checked) setRetornable(false)
              }}
              className="h-5 w-5 accent-blue-600"
            />
            <span className="font-medium">Precio por kilo</span>
          </label>
          )}
          {porKilo && (
            <div className="flex items-center gap-2">
              <label htmlFor="precio-kilo" className="text-sm text-texto-suave">
                Precio de 1 kg
              </label>
              <div className="w-36">
                {/* Es el mismo número que "Precio de venta": cambiar uno cambia el otro */}
                <InputDinero id="precio-kilo" valor={precioVenta} onChange={setPrecioVenta} />
              </div>
            </div>
          )}
          {esBebida && !porKilo && retornable && <p className="w-full text-xs text-texto-suave">El envase se cobra aparte cuando el cliente no trae el suyo.</p>}
          {porKilo && <p className="w-full text-xs text-texto-suave">Se vende por peso: al vender se escribe cuántos kilos (1,2 · 0,6…) y el precio se calcula solo.</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="compra" className={ETIQUETA}>
              {porKilo ? 'Precio de compra (por kg)' : 'Precio de compra'}
            </label>
            <InputDinero id="compra" valor={precioCompra} onChange={setPrecioCompra} />
          </div>
          <div>
            <label htmlFor="venta" className={ETIQUETA}>
              {porKilo ? 'Precio de venta (por kg)' : 'Precio de venta'}
            </label>
            <InputDinero id="venta" valor={precioVenta} onChange={setPrecioVenta} />
          </div>
        </div>
        {ganancia !== null && (
          <p className={`text-sm ${ganancia < 0 ? 'text-red-600 dark:text-red-400' : 'text-texto-suave'}`}>
            Ganancia por unidad: <b>{formatearPesos(ganancia)}</b>
            {margen !== null && <> ({margen}% sobre el costo)</>}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="stock" className={ETIQUETA}>
              {esNuevo ? (porKilo ? 'Stock inicial (kg)' : 'Stock inicial') : porKilo ? 'Stock actual (kg)' : 'Stock actual'}
            </label>
            {esNuevo ? (
              porKilo ? <InputKilos id="stock" valor={stock} onChange={setStock} /> : <InputCantidad id="stock" valor={stock} onChange={setStock} />
            ) : (
              // En edición el stock no se toca acá: se usa "Cargar stock" para que quede el historial.
              <p className="rounded-lg bg-superficie-alt p-3 text-right tabular-nums" title="Usá el botón 'Cargar stock' de la lista">
                {stock}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="minimo" className={ETIQUETA}>
              {porKilo ? 'Avisar si baja de (kg)' : 'Avisar si baja de'}
            </label>
            {porKilo ? (
              <InputKilos id="minimo" valor={stockMinimo} onChange={setStockMinimo} />
            ) : (
              <InputCantidad id="minimo" valor={stockMinimo} onChange={setStockMinimo} />
            )}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={ventaRapida}
            onChange={(e) => setVentaRapida(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          {/* El texto va en un <span> para que el "flex" no lo separe en pedazos */}
          <span>
            Mostrar como botón de <b>venta rápida</b> (para productos sueltos, sin código)
          </span>
        </label>

        {error && <Mensaje tipo="error" texto={error} />}

        <div className="mt-1 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancelar} className={boton.secundario}>
            <LuX /> Cancelar
          </button>
          <button type="submit" disabled={guardando} className={boton.primario}>
            <LuSave /> {esNuevo ? 'Crear producto' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
