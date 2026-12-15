// Pantalla principal de venta. Solo "orquesta": maneja los datos y conecta las piezas
// (BarraSuperior, Escaner, Carrito, PanelCobro, VentaRapida...), que viven cada una en su archivo.
import { useEffect, useState } from 'react'
import { LuShoppingCart } from 'react-icons/lu'
import * as productosApi from '../../api/productos.api'
import * as turnosApi from '../../api/turnos.api'
import * as ventasApi from '../../api/ventas.api'
import Mensaje, { type TipoMensaje } from '../../components/Mensaje'
import { formatearPesos } from '../../utils/dinero'
import type { MedioPago, Producto, ResumenTurno as Resumen, Usuario, Venta } from '../../types'
import CerrarTurnoModal from '../turnos/CerrarTurnoModal'
import ResumenTurno from '../turnos/ResumenTurno'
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
  onSalir: () => void
  onInventario?: () => void // solo llega si es el dueño
}

export default function PantallaVenta({ usuario, onSalir, onInventario }: Props) {
  const carrito = useCarrito()
  const [productos, setProductos] = useState<Producto[]>([])
  const [ventas, setVentas] = useState<Venta[]>([])
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: TipoMensaje } | null>(null)
  const [cobrando, setCobrando] = useState(false)

  // Ventanas abiertas
  const [cerrandoTurno, setCerrandoTurno] = useState(false)
  const [editando, setEditando] = useState<Producto | null>(null)

  const mostrarMensaje = (texto: string, tipo: TipoMensaje) => {
    setMensaje({ texto, tipo })
    setTimeout(() => setMensaje(null), 2500)
  }

  // Trae productos, últimas ventas y el resumen del turno.
  // Promise.all hace las peticiones AL MISMO TIEMPO y espera a que terminen todas.
  const cargarDatos = async () => {
    try {
      const [listaProductos, ultimasVentas, resumenTurno] = await Promise.all([
        productosApi.listar(),
        ventasApi.listar(5),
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
    if (producto.stock <= 0) mostrarMensaje(`Ojo: "${producto.nombre}" figura sin stock`, 'error')
  }

  const cobrar = async (medioPago: MedioPago) => {
    if (carrito.items.length === 0 || cobrando) return // "cobrando" evita cobrar dos veces por doble click
    setCobrando(true)
    try {
      const venta = await ventasApi.crear(
        medioPago,
        carrito.items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
      )
      carrito.vaciar()
      mostrarMensaje(`Venta cobrada: ${formatearPesos(venta.total)} (${medioPago})`, 'ok')
      await cargarDatos() // actualiza stock, últimas ventas y resumen del turno
    } catch (err) {
      // Si falla (ej.: se cayó el servidor), el carrito NO se borra: se puede reintentar.
      mostrarMensaje((err as Error).message, 'error')
    } finally {
      setCobrando(false)
    }
  }

  const abrirCierre = async () => {
    setCerrandoTurno(true)
    // Pedimos el resumen de nuevo, por si alguien anuló una venta mientras tanto.
    try {
      setResumen(await turnosApi.resumen())
    } catch {
      /* si falla, se usa el último resumen que teníamos */
    }
  }

  const precioGuardado = (actualizado: Producto) => {
    setProductos((lista) => lista.map((p) => (p.id === actualizado.id ? actualizado : p)))
    carrito.actualizarPrecio(actualizado.id, actualizado.precioVenta)
    mostrarMensaje(`Nuevo precio de "${actualizado.nombre}": ${formatearPesos(actualizado.precioVenta)}`, 'ok')
    setEditando(null)
  }

  return (
    <div className="min-h-screen p-4">
      <BarraSuperior usuario={usuario} onCerrarTurno={abrirCierre} onSalir={onSalir} onInventario={onInventario} />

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
            bloqueado={cerrandoTurno || editando !== null}
          />
          {mensaje && <Mensaje tipo={mensaje.tipo} texto={mensaje.texto} className="mt-2" />}
          <Carrito items={carrito.items} onCambiarCantidad={carrito.cambiarCantidad} onQuitar={carrito.quitar} />
        </section>

        {/* ----- Columna derecha ----- */}
        <aside className="flex flex-col gap-4">
          <PanelCobro total={carrito.total} deshabilitado={carrito.items.length === 0 || cobrando} onCobrar={cobrar} />
          <VentaRapida
            productos={productos.filter((p) => p.ventaRapida)}
            puedeEditar={usuario.rol === 'dueno'}
            onAgregar={agregar}
            onEditar={setEditando}
          />
          {resumen && <ResumenTurno resumen={resumen} />}
          <UltimasVentas ventas={ventas} />
        </aside>
      </div>

      {/* ----- Ventanas ----- */}
      {editando && <EditarPrecioModal producto={editando} onCancelar={() => setEditando(null)} onGuardado={precioGuardado} />}
      {cerrandoTurno && (
        <CerrarTurnoModal resumen={resumen} onCancelar={() => setCerrandoTurno(false)} onTerminar={onSalir} />
      )}
    </div>
  )
}
