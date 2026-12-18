// Pantalla principal de venta. Solo "orquesta": maneja los datos y conecta las piezas
// (BarraSuperior, Escaner, Carrito, PanelCobro, VentaRapida...), que viven cada una en su archivo.
import { useEffect, useRef, useState } from 'react'
import { LuShoppingCart } from 'react-icons/lu'
import * as productosApi from '../../api/productos.api'
import * as turnosApi from '../../api/turnos.api'
import * as ventasApi from '../../api/ventas.api'
import Mensaje, { type TipoMensaje } from '../../components/Mensaje'
import { alTerminarSincronizacion } from '../../offline/sincronizar'
import { formatearPesos } from '../../utils/dinero'
import type { ItemCarrito, Pago, Producto, ResumenTurno as Resumen, Usuario, Venta } from '../../types'
import CerrarTurnoModal from '../turnos/CerrarTurnoModal'
import GastosCajaModal from '../turnos/GastosCajaModal'
import ResumenTurno from '../turnos/ResumenTurno'
import AnularVentaModal from './AnularVentaModal'
import BarraSuperior from './BarraSuperior'
import Carrito from './Carrito'
import EditarPrecioModal from './EditarPrecioModal'
import Escaner from './Escaner'
import PanelCobro from './PanelCobro'
import UltimasVentas from './UltimasVentas'
import VentaRapida from './VentaRapida'
import { useCarrito } from './useCarrito'
import AnimacionCobro, { type TipoCobro } from './AnimacionCobro'

interface Props {
  usuario: Usuario
  turnoId: number
  onTurnoCerrado: () => void
  onFiados: () => void
  onInventario?: () => void // solo llega si es el dueño
  onPanel?: () => void // solo llega si es el dueño
}

// Qué ventana está abierta (una sola a la vez)
type Ventana =
  | { tipo: 'cerrarTurno' }
  | { tipo: 'editarPrecio'; producto: Producto }
  | { tipo: 'anular'; venta: Venta }
  | { tipo: 'gastos' }
  | null

export default function PantallaVenta({ usuario, turnoId, onTurnoCerrado, onFiados, onInventario, onPanel }: Props) {
  const carrito = useCarrito()
  const [animacion, setAnimacion] = useState<{ tipo: TipoCobro; n: number } | null>(null)
  const esDueno = usuario.rol === 'dueno'
  const [productos, setProductos] = useState<Producto[]>([])
  const [ventas, setVentas] = useState<Venta[] | null>(null) // null = todavía no cargó (distinto de "sin ventas")
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: TipoMensaje; accion?: { texto: string; onClick: () => void } } | null>(null)
  const [resaltado, setResaltado] = useState<{ id: number; n: number } | null>(null)
  const temporizador = useRef<number | undefined>(undefined)
  const [cobrando, setCobrando] = useState(false)
  const [ultimoVuelto, setUltimoVuelto] = useState<number | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [ventana, setVentana] = useState<Ventana>(null)

  // Un solo temporizador: un aviso nuevo no se borra antes de tiempo por culpa del anterior.
  // La confirmación de venta dura más (hay que alcanzar a leerla con la mano ocupada); los errores, todavía más.
  const mostrarMensaje = (texto: string, tipo: TipoMensaje, accion?: { texto: string; onClick: () => void }, duracion?: number) => {
    window.clearTimeout(temporizador.current)
    setMensaje({ texto, tipo, accion })
    temporizador.current = window.setTimeout(() => setMensaje(null), duracion ?? (tipo === 'error' ? 7000 : accion ? 6000 : 5000))
  }

  // Sacar un producto (con el tacho, o bajando la cantidad a 0) se puede deshacer
  const quitarConDeshacer = (productoId: number) => {
    const item = carrito.items.find((i) => i.productoId === productoId)
    if (!item) return
    carrito.quitar(productoId)
    mostrarMensaje(`Sacaste "${item.nombre}"`, 'ok', {
      texto: 'Deshacer',
      onClick: () => {
        carrito.restaurar(item)
        setMensaje(null)
      },
    })
  }
  const cambiarCantidad = (productoId: number, diferencia: number) => {
    const item = carrito.items.find((i) => i.productoId === productoId)
    if (item && item.cantidad + diferencia <= 0.0005) quitarConDeshacer(productoId)
    else carrito.cambiarCantidad(productoId, diferencia)
  }

  // Trae productos, últimas ventas y el resumen del turno.
  // Promise.all hace las peticiones AL MISMO TIEMPO y espera a que terminen todas.
  const cargarDatos = async () => {
    setCargando(true)
    try {
      const [listaProductos, ultimasVentas, resumenTurno] = await Promise.all([
        productosApi.listar(),
        ventasApi.listar(8),
        turnosApi.resumen(),
      ])
      setProductos(listaProductos)
      setVentas(ultimasVentas)
      setResumen(resumenTurno)
      setErrorCarga(null)
    } catch (err) {
      // No alcanza con un aviso de unos segundos: si no se cargó nada, la pantalla quedaría vacía y engañosa.
      setErrorCarga((err as Error).message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
    // Al terminar de subirse lo hecho sin conexión, se refrescan stock, ventas y resumen (el carrito no se toca)
    return alTerminarSincronizacion(() => void cargarDatos())
  }, [])

  const agregar = (producto: Producto) => {
    carrito.agregar(producto)
    setResaltado((r) => ({ id: producto.id, n: (r?.n ?? 0) + 1 }))
    setUltimoVuelto(null) // empezó otra venta: el vuelto anterior ya no importa
    if (producto.stock <= 0) mostrarMensaje(`Ojo: "${producto.nombre}" figura sin stock`, 'error')
  }

  const cobrar = async (pago: Pago) => {
    if (carrito.items.length === 0 || cobrando) return // "cobrando" evita cobrar dos veces por doble click
    setCobrando(true)
    try {
      const itemsVendidos = carrito.items // para poder devolverlos al carrito si se deshace la venta
      const venta = await ventasApi.crear(itemsVendidos, pago, turnoId)
      carrito.vaciar()
      setUltimoVuelto(venta.vuelto)
      setAnimacion({ tipo: venta.medioPago, n: Date.now() }) // efectivo, transferencia, mixto o fiado (cada uno con la suya)
      const texto =
        venta.medioPago === 'fiado'
          ? `Fiado anotado: ${formatearPesos(venta.fiado)}`
          : `Venta cobrada: ${formatearPesos(venta.total)} (${venta.medioPago})`
      // Sin internet: se guardó en el dispositivo. Hay que decirlo claro: todavía no está en la nube.
      const sufijo = venta.pendiente ? ' · Guardada en este dispositivo, se sube cuando vuelva internet' : ''
      // "Deshacer" durante 8 s: anula la venta y devuelve los productos al carrito para cobrarla de nuevo bien
      mostrarMensaje(texto + sufijo, 'ok', { texto: 'Deshacer', onClick: () => deshacerVenta(venta.id, itemsVendidos) }, venta.pendiente ? 10000 : 8000)
      await cargarDatos() // actualiza stock, últimas ventas y resumen del turno
    } catch (err) {
      // Si falla (ej.: se cayó el servidor), el carrito NO se borra: se puede reintentar.
      mostrarMensaje((err as Error).message, 'error')
    } finally {
      setCobrando(false)
    }
  }

  // Deshace la venta recién cobrada (error de medio de pago, producto equivocado...).
  // Queda registrada como anulada, con el stock devuelto, igual que cualquier anulación.
  const deshacerVenta = async (ventaId: number, itemsVendidos: ItemCarrito[]) => {
    setMensaje(null)
    window.clearTimeout(temporizador.current)
    try {
      await ventasApi.anular(ventaId, 'Deshecha al instante por quien cobró')
      itemsVendidos.forEach((i) => carrito.restaurar(i))
      setUltimoVuelto(null)
      mostrarMensaje('Venta deshecha: los productos volvieron al carrito', 'ok')
      await cargarDatos()
    } catch (err) {
      mostrarMensaje(`No se pudo deshacer: ${(err as Error).message}`, 'error')
    }
  }

  const abrirCierre = async () => {
    setVentana({ tipo: 'cerrarTurno' })
    // Pedimos el resumen de nuevo, por si alguien anuló una venta mientras tanto.
    setResumen(await turnosApi.resumen().catch(() => resumen))
  }

  const precioGuardado = (actualizado: Producto) => {
    setProductos((lista) => lista.map((p) => (p.id === actualizado.id ? actualizado : p)))
    carrito.actualizarPrecio(actualizado.id, actualizado.precioVenta)
    mostrarMensaje(`Nuevo precio de "${actualizado.nombre}": ${formatearPesos(actualizado.precioVenta)}`, 'ok')
    setVentana(null)
  }

  // El dueño puede anular cualquier venta; los empleados, solo las del turno actual
  // (el servidor controla lo mismo: esto es solo para no mostrar el botón de más).
  // La barra de cobro del celular se ve cuando hay productos o un vuelto para mostrar
  const hayBarra = carrito.items.length > 0 || (ultimoVuelto ?? 0) > 0

  const puedeAnular = (venta: Venta) => esDueno || venta.turnoId === turnoId

  return (
    // pb-48: en el celular la barra de cobro es fija y no tiene que tapar el final de la pantalla
    <div className={`min-h-screen p-4 md:pb-4 ${hayBarra ? 'pb-48' : ''}`}>
      <BarraSuperior
        usuario={usuario}
        onCerrarTurno={abrirCierre}
        onFiados={onFiados}
        onInventario={onInventario}
        onPanel={onPanel}
      />

      {errorCarga && (
        <div role="alert" className="mx-auto mb-4 flex max-w-6xl items-center justify-between gap-3 rounded-xl bg-red-100 p-3 text-red-800 dark:bg-red-900/40 dark:text-red-300">
          <p className="min-w-0 text-sm font-medium">
            No se pudieron cargar los datos ({errorCarga}). Lo que ves puede estar incompleto.
          </p>
          <button onClick={cargarDatos} disabled={cargando} className="h-11 shrink-0 rounded-lg bg-red-600 px-4 font-bold text-white disabled:opacity-50">
            {cargando ? 'Cargando…' : 'Reintentar'}
          </button>
        </div>
      )}

      <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
        {/* ----- Columna izquierda: escáner y carrito ----- */}
        <section className="min-w-0 rounded-xl bg-superficie p-4 shadow md:col-span-2">
          <h1 className="mb-3 flex items-center gap-2 text-2xl font-bold">
            <LuShoppingCart className="text-blue-600" /> Venta
          </h1>
          <Escaner
            productos={productos}
            onEncontrado={agregar}
            onNoEncontrado={(codigo) => mostrarMensaje(`No existe un producto con el código ${codigo}`, 'error')}
          />
          {/* Celular: el aviso flota pegado abajo, donde está el pulgar y la vista después de cobrar.
              PC: queda en línea, debajo del escáner. */}
          {mensaje && (
            <div
              className={`fixed inset-x-3 z-40 shadow-lg md:static md:z-auto md:mt-2 md:shadow-none ${
                hayBarra ? 'bottom-[calc(var(--alto-nav)+10rem)]' : 'bottom-[calc(var(--alto-nav)+1rem)]'
              }`}
            >
              <Mensaje tipo={mensaje.tipo} texto={mensaje.texto} accion={mensaje.accion} className="md:p-2 p-3 text-base md:text-sm" />
            </div>
          )}
          {/* Celular: lo que más se vende, a un toque, justo debajo del escáner */}
          <div className="md:hidden">
            <VentaRapida
              compacto
              productos={productos.filter((p) => p.ventaRapida)}
              puedeEditar={esDueno}
              onAgregar={agregar}
              onEditar={(producto) => setVentana({ tipo: 'editarPrecio', producto })}
            />
          </div>
          <Carrito items={carrito.items} onCambiarCantidad={cambiarCantidad} onQuitar={quitarConDeshacer} onCambiarEnvase={carrito.cambiarEnvase} onFijarPeso={carrito.fijarPeso} resaltado={resaltado} />
        </section>

        {/* ----- Columna derecha ----- */}
        <aside className="flex min-w-0 flex-col gap-4">
          <PanelCobro
            total={carrito.total}
            deshabilitado={carrito.items.length === 0 || cobrando}
            ultimoVuelto={ultimoVuelto}
            onCobrar={cobrar}
          />
          {/* PC: la misma venta rápida en la columna de la derecha (en el celular va arriba, ver más arriba) */}
          <div className="hidden md:block">
            <VentaRapida
              productos={productos.filter((p) => p.ventaRapida)}
              puedeEditar={esDueno}
              onAgregar={agregar}
              onEditar={(producto) => setVentana({ tipo: 'editarPrecio', producto })}
            />
          </div>
          {resumen && <ResumenTurno resumen={resumen} onGastos={() => setVentana({ tipo: 'gastos' })} />}
          {ventas && <UltimasVentas ventas={ventas} puedeAnular={puedeAnular} onAnular={(venta) => setVentana({ tipo: 'anular', venta })} />}
        </aside>
      </div>

      {/* ----- Ventanas ----- */}
      {ventana?.tipo === 'editarPrecio' && (
        <EditarPrecioModal producto={ventana.producto} onCancelar={() => setVentana(null)} onGuardado={precioGuardado} />
      )}
      {ventana?.tipo === 'anular' && (
        <AnularVentaModal
          venta={ventana.venta}
          onCancelar={() => setVentana(null)}
          onAnulada={() => {
            setVentana(null)
            mostrarMensaje('Venta anulada', 'ok')
            cargarDatos()
          }}
        />
      )}
      {ventana?.tipo === 'gastos' && resumen && (
        <GastosCajaModal
          efectivoEnCaja={resumen.deberiaHaberEfectivo}
          usuarioId={usuario.id}
          esDueno={esDueno}
          onCerrar={() => setVentana(null)}
          onCambio={async () => setResumen(await turnosApi.resumen().catch(() => resumen))}
        />
      )}
      {ventana?.tipo === 'cerrarTurno' && (
        <CerrarTurnoModal resumen={resumen} onCancelar={() => setVentana(null)} onTerminar={onTurnoCerrado} />
      )}
      {animacion && <AnimacionCobro key={animacion.n} tipo={animacion.tipo} onFin={() => setAnimacion(null)} />}
    </div>
  )
}
