import { pedir, ErrorApi } from './cliente'
import { encolar, operaciones, pendientes } from '../offline/cola'
import { datosBase, calcularVenta, nombreDeCliente, nuevoUuid, resumenDeVenta, superponerVentas } from '../offline/operaciones'
import { envaseCobrado, precioFinal } from '../utils/envase'
import type { ItemCarrito, Pago, Venta, VentaCreada } from '../types'


export const listar = async (limite = 5) => superponerVentas(await pedir<Venta[]>(`/ventas?limite=${limite}`))

// Cobrar. Con internet va directo al servidor. Sin internet (o con operaciones esperando subirse, para no desordenarlas)
// queda guardada en el dispositivo y se sube después. En los dos casos lleva su identificador único:
// si el pedido llegó pero se cortó la respuesta, al repetirlo el servidor NO la guarda dos veces.
export async function crear(items: ItemCarrito[], pago: Pago, turnoId?: number): Promise<VentaCreada & { pendiente?: boolean }> {
  const uuid = nuevoUuid()
  const pedidoItems = items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad, traeEnvase: i.traeEnvase !== false }))

  if (pendientes().length === 0) {
    try {
      return await pedir<VentaCreada>('/ventas', { method: 'POST', body: { uuid, items: pedidoItems, pago }, timeoutMs: 10_000 })
    } catch (error) {
      if (!(error instanceof ErrorApi) || error.status !== 0) throw error // un rechazo del servidor (stock, turno...) se muestra tal cual
    }
  }

  // Sin conexión: se guarda en el dispositivo
  const venta = calcularVenta(items, pago)
  const op = await encolar({
    ...datosBase(),
    uuid,
    tipo: 'venta',
    datos: {
      turnoId: turnoId && turnoId > 0 ? turnoId : null,
      items: items.map((i) => ({ productoId: i.productoId, nombre: i.nombre, cantidad: i.cantidad, precioVenta: precioFinal(i), envaseCobrado: envaseCobrado(i), traeEnvase: i.traeEnvase !== false })),
      pago,
      clienteNombre: await nombreDeCliente(pago.clienteId),
    },
    resumen: resumenDeVenta(venta),
  })
  return { ...venta, id: -op.seq, pendiente: true }
}

// Anular. Una venta que todavía no se subió (id negativo) se deshace dejando anotada la anulación en la cola:
// al subirse quedan las dos cosas registradas, igual que si hubiera habido internet.
export async function anular(id: number, motivo: string) {
  if (id < 0) {
    const venta = operaciones().find((o) => o.seq === -id && o.tipo === 'venta')
    if (!venta) throw new ErrorApi('Esa venta ya se subió: actualizá la pantalla y probá de nuevo', 409)
    await encolar({
      ...datosBase(),
      tipo: 'anular_venta',
      datos: { ventaUuid: venta.uuid, motivo },
      resumen: `Deshacer la venta del ${new Date(venta.ocurridoEn).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`,
    })
    return { ok: true }
  }
  return pedir<{ ok: boolean }>(`/ventas/${id}/anular`, { method: 'POST', body: { motivo } })
}
