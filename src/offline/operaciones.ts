// Crear operaciones para la cola y "superponer" lo pendiente sobre los datos guardados:
// aunque una venta todavía no se haya subido, el stock, el resumen del turno y las últimas ventas
// tienen que reflejarla, para que quien vende vea lo mismo que si hubiera internet.
import { leerCache } from './almacen'
import { operaciones, type OperacionPendiente } from './cola'
import { leerSesion, leerToken } from '../api/sesion'
import { formatearPesos } from '../utils/dinero'
import type { Cliente, ItemCarrito, MedioPago, Pago, Producto, ResumenTurno, Turno, Venta, VentaCreada } from '../types'
import { precioFinal, subtotal } from '../utils/envase'

const redondear = (n: number) => Math.round(n * 100) / 100

export function nuevoUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Navegadores viejos o páginas sin https: se arma igual desde números aleatorios del sistema
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// Datos comunes de toda operación: quién, cuándo y con qué sesión
export function datosBase() {
  const usuario = leerSesion()
  if (!usuario) throw new Error('Tenés que iniciar sesión')
  return { uuid: nuevoUuid(), ocurridoEn: new Date().toISOString(), usuarioId: usuario.id, usuarioNombre: usuario.nombre, token: leerToken() }
}

// ----- Lo que se le muestra a quien cobra (lo mismo que contestaría el servidor) -----
export function calcularVenta(items: ItemCarrito[], pago: Pago): VentaCreada & { medioPago: MedioPago } {
  const total = redondear(items.reduce((s, i) => s + subtotal(i), 0))
  const efectivo = pago.efectivo ?? 0
  const transferencia = pago.transferencia ?? 0
  const fiado = pago.clienteId ? redondear(total - efectivo - transferencia) : 0
  const medioPago: MedioPago = fiado > 0 ? 'fiado' : efectivo > 0 && transferencia > 0 ? 'mixto' : transferencia > 0 ? 'transferencia' : 'efectivo'
  return { id: 0, total, medioPago, fiado, vuelto: pago.pagaCon != null ? redondear(pago.pagaCon - efectivo) : null }
}

export async function nombreDeCliente(clienteId: number | undefined): Promise<string | null> {
  if (!clienteId) return null
  const copia = await leerCache<Cliente[]>(`${leerSesion()?.id ?? 0}:/clientes`)
  return copia?.valor.find((c) => c.id === clienteId)?.nombre ?? null
}

export function resumenDeVenta(v: { total: number; medioPago: string }) {
  return `Venta de ${formatearPesos(v.total)} (${v.medioPago})`
}

// ----- Lo pendiente, ya interpretado -----
interface VentaPendiente {
  op: OperacionPendiente
  anulada: boolean
  motivo: string | null
}

function ventasPendientes(): VentaPendiente[] {
  const ops = operaciones()
  return ops
    .filter((o) => o.tipo === 'venta')
    .map((op) => {
      const anulacion = ops.find((o) => o.tipo === 'anular_venta' && o.datos.ventaUuid === op.uuid)
      return { op, anulada: !!anulacion, motivo: (anulacion?.datos.motivo as string | undefined) ?? null }
    })
}

export const aperturaPendiente = () => operaciones().filter((o) => o.tipo === 'abrir_turno').at(-1) ?? null

export function turnoSintetico(op: OperacionPendiente): Turno {
  // id 0 = todavía no existe en el servidor; cuando se suba, pasa a tener su número real
  return { id: 0, inicio: op.ocurridoEn, efectivoInicial: op.datos.efectivoInicial, usuarioId: op.usuarioId, usuarioNombre: op.usuarioNombre }
}

export function superponerProductos(productos: Producto[]): Producto[] {
  const vendidos = new Map<number, number>()
  for (const { op, anulada } of ventasPendientes()) {
    if (anulada) continue // vendida y deshecha: el stock vuelve a quedar igual
    for (const i of op.datos.items as ItemCarrito[]) vendidos.set(i.productoId, (vendidos.get(i.productoId) ?? 0) + i.cantidad)
  }
  if (vendidos.size === 0) return productos
  return productos.map((p) => (vendidos.has(p.id) ? { ...p, stock: Math.round((p.stock - vendidos.get(p.id)!) * 1000) / 1000 } : p))
}

export async function superponerResumen(base: ResumenTurno | null): Promise<ResumenTurno | null> {
  const vigentes = ventasPendientes().filter((v) => !v.anulada)
  const apertura = aperturaPendiente()
  let r = base
  if (!r) {
    if (!apertura) return null
    r = {
      turnoId: 0, inicio: apertura.ocurridoEn, usuarioNombre: apertura.usuarioNombre, efectivoInicial: apertura.datos.efectivoInicial,
      cantidadVentas: 0, totalVendido: 0, ventasEfectivo: 0, ventasTransferencia: 0, ventasFiado: 0,
      cobrosFiadoEfectivo: 0, cobrosFiadoTransferencia: 0, devoluciones: 0, devolucionesEfectivo: 0, devolucionesTransferencia: 0, gastos: 0, retiros: 0,
      deberiaHaberEfectivo: apertura.datos.efectivoInicial, deberiaHaberTransferencia: 0, ganancia: leerSesion()?.rol === 'dueno' ? 0 : null,
    }
  }
  if (vigentes.length === 0) return r

  // Costo de cada producto (solo lo guarda la copia del dueño) para estimar la ganancia
  const costos = new Map<number, number>()
  if (r.ganancia !== null) {
    const copia = await leerCache<Producto[]>(`${leerSesion()?.id ?? 0}:/productos`)
    copia?.valor.forEach((p) => p.precioCompra != null && costos.set(p.id, p.precioCompra))
  }
  const sumado = { ...r }
  for (const { op } of vigentes) {
    const items = op.datos.items as ItemCarrito[]
    const v = calcularVenta(items, op.datos.pago as Pago)
    const ef = (op.datos.pago as Pago).efectivo ?? 0
    const tr = (op.datos.pago as Pago).transferencia ?? 0
    sumado.cantidadVentas += 1
    sumado.totalVendido = redondear(sumado.totalVendido + v.total)
    sumado.ventasEfectivo = redondear(sumado.ventasEfectivo + ef)
    sumado.ventasTransferencia = redondear(sumado.ventasTransferencia + tr)
    sumado.ventasFiado = redondear(sumado.ventasFiado + v.fiado)
    sumado.deberiaHaberEfectivo = redondear(sumado.deberiaHaberEfectivo + ef)
    sumado.deberiaHaberTransferencia = redondear(sumado.deberiaHaberTransferencia + tr)
    if (sumado.ganancia !== null) sumado.ganancia = redondear(sumado.ganancia + items.reduce((s, i) => s + (precioFinal(i) - (costos.get(i.productoId) ?? precioFinal(i))) * i.cantidad, 0))
  }
  return sumado
}

export function superponerVentas(ventas: Venta[]): Venta[] {
  const propias: Venta[] = ventasPendientes()
    .map(({ op, anulada, motivo }) => {
      const pago = op.datos.pago as Pago
      const v = calcularVenta(op.datos.items, pago)
      return {
        id: -op.seq,
        fecha: op.ocurridoEn,
        turnoId: (op.datos.turnoId as number | undefined) ?? 0,
        total: v.total,
        medioPago: v.medioPago,
        montoEfectivo: pago.efectivo ?? 0,
        montoTransferencia: pago.transferencia ?? 0,
        montoFiado: v.fiado,
        cliente: (op.datos.clienteNombre as string | null) ?? null,
        anulada,
        motivoAnulacion: motivo,
        anuladaPor: anulada ? op.usuarioNombre : null,
        vendedor: op.usuarioNombre,
        items: (op.datos.items as ItemCarrito[]).map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, precioVenta: precioFinal(i) })),
        pendiente: true,
      } satisfies Venta
    })
    .reverse() // la más nueva primero
  return propias.length ? [...propias, ...ventas] : ventas
}
