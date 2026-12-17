// Pantalla principal de venta. Solo "orquesta": maneja los datos y conecta las piezas
// (BarraSuperior, Escaner, Carrito, PanelCobro, VentaRapida...), que viven cada una en su archivo.
import { useEffect, useState } from 'react'
import { LuShoppingCart } from 'react-icons/lu'
import * as productosApi from '../../api/productos.api'
import * as turnosApi from '../../api/turnos.api'
import * as ventasApi from '../../api/ventas.api'
import Mensaje, { type TipoMensaje } from '../../components/Mensaje'
import { formatearPesos } from '../../utils/dinero'
import type { Pago, Producto, ResumenTurno as Resumen, Usuario, Venta } from '../../types'
import CerrarTurnoModal from '../turnos/CerrarTurnoModal'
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
  | null

export default function PantallaVenta({ usuario, turnoId, onTurnoCerrado, onFiados, onInventario, onPanel }: Props) {
  const carrito = useCarrito()
  const esDueno = usuario.rol === 'dueno'
  const [productos, setProductos] = useState<Producto[]>([])
  const [ventas, setVentas] = useState<Venta[]>([])
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: TipoMensaje } | null>(null)
  const [cobrando, setCobrando] = useState(false)
  const [ultimoVuelto, setUltimoVuelto] = useState<number | null>(null)
  const [ventana, setVentana] = useState<Ventana>(null)
  const [senalEnfocar, setSenalEnfocar] = useState(0) // al sumarle 1, el cursor vuelve al escáner

  const mostrarMensaje = (texto: string, tipo: TipoMensaje) => {
    setMensaje({ texto, tipo })
    setTimeout(() => setMensaje(null), 3000)
  }

  // Trae productos, últimas ventas y el resumen del turno.
  // Promise.all hace las peticiones AL MISMO TIEMPO y espera a que terminen todas.
  const cargarDatos = async () => {
    try {
      const [listaProductos, ultimasVentas, resumenTurno] = await Promise.all([
        productosApi.listar(),
        ventasApi.listar(8),
        turnosApi.resumen(),
      ])
      setProductos(listaProductos)
      setVentas(ultimasVentas)
      setResumen(resumenTurno)
    } catch (err) {
      mostrarMensaje((err as Error).message, 'error')
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const agregar = (producto: Producto) => {
    carrito.agregar(producto)
    setUltimoVuelto(null) // empezó otra venta: el vuelto anterior ya no importa
    if (producto.stock <= 0) mostrarMensaje(`Ojo: "${producto.nombre}" figura sin stock`, 'error')
  }

  const cobrar = async (pago: Pago) => {
    if (carrito.items.length === 0 || cobrando) return // "cobrando" evita cobrar dos veces por doble click
    setCobrando(true)
    try {
      const venta = await ventasApi.crear(
        carrito.items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
        pago,
      )
      carrito.vaciar()
      setUltimoVuelto(venta.vuelto)
      const texto =
        venta.medioPago === 'fiado'
          ? `Fiado anotado: ${formatearPesos(venta.fiado)}`
          : `Venta cobrada: ${formatearPesos(venta.total)} (${venta.medioPago})`
      mostrarMensaje(texto, 'ok')
      await cargarDatos() // actualiza stock, últimas ventas y resumen del turno
    } catch (err) {
      // Si falla (ej.: se cayó el servidor), el carrito NO se borra: se puede reintentar.
      mostrarMensaje((err as Error).message, 'error')
    } finally {
      setCobrando(false)
      setSenalEnfocar((n) => n + 1) // listo para escanear la próxima venta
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
  const puedeAnular = (venta: Venta) => esDueno || venta.turnoId === turnoId

  return (
    // pb-44: en el celular la barra de cobro es fija y no tiene que tapar el final de la pantalla
    <div className={`min-h-screen p-4 md:pb-4 ${carrito.items.length > 0 || (ultimoVuelto ?? 0) > 0 ? 'pb-44' : ''}`}>
      <BarraSuperior
        usuario={usuario}
        onCerrarTurno={abrirCierre}
        onFiados={onFiados}
        onInventario={onInventario}
        onPanel={onPanel}
      />

      <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
        {/* ----- Columna izquierda: escáner y carrito ----- */}
        <section className="rounded-xl bg-superficie p-4 shadow md:col-span-2">
          <h1 className="mb-3 flex items-center gap-2 text-2xl font-bold">
            <LuShoppingCart className="text-blue-600" /> Venta
          </h1>
          <Escaner
            productos={productos}
            onEncontrado={agregar}
            onNoEncontrado={(codigo) => mostrarMensaje(`No existe un producto con el código ${codigo}`, 'error')}
            bloqueado={ventana !== null}
            senalEnfocar={senalEnfocar}
          />
          {mensaje && <Mensaje tipo={mensaje.tipo} texto={mensaje.texto} className="mt-2" />}
          {/* Celular: lo que más se vende, a un toque, justo debajo del escáner */}
          <div className="md:hidden">
            <VentaRapida
              compacto
              productos={productos.filter((p) => p.ventaRapida)}
              puedeEditar={false}
              onAgregar={agregar}
              onEditar={() => {}}
            />
          </div>
          <Carrito items={carrito.items} onCambiarCantidad={carrito.cambiarCantidad} onQuitar={carrito.quitar} />
        </section>

        {/* ----- Columna derecha ----- */}
        <aside className="flex flex-col gap-4">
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
          {resumen && <ResumenTurno resumen={resumen} />}
          <UltimasVentas ventas={ventas} puedeAnular={puedeAnular} onAnular={(venta) => setVentana({ tipo: 'anular', venta })} />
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
      {ventana?.tipo === 'cerrarTurno' && (
        <CerrarTurnoModal resumen={resumen} onCancelar={() => setVentana(null)} onTerminar={onTurnoCerrado} />
      )}
    </div>
  )
}
