// Resumen por WhatsApp: se arma el texto y se abre WhatsApp con el mensaje ya escrito para ese número.
// WhatsApp no deja que una web mande mensajes sola: la persona toca "Enviar" en WhatsApp.
import { formatearPesos } from './dinero'
import type { CierreTurno, ResumenTurno } from '../types'
import type { Resumen } from '../types/panel'

export const enlaceWhatsapp = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`

// 5491123456789 -> "11 2345 6789" (como lo escribe la persona)
export function numeroParaMostrar(numero: string | null): string {
  if (!numero) return ''
  const local = numero.startsWith('549') ? numero.slice(3) : numero
  return local.length === 10 ? `${local.slice(0, 2)} ${local.slice(2, 6)} ${local.slice(6)}` : local
}

const fechaLarga = () => new Date().toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'long', day: 'numeric', month: 'long' })

export function textoCierreTurno(kiosco: string, r: ResumenTurno, c: CierreTurno): string {
  const estado = c.diferencia === 0 ? 'Caja justa ✅' : c.diferencia < 0 ? `Faltan ${formatearPesos(-c.diferencia)} ⚠️` : `Sobran ${formatearPesos(c.diferencia)} ⚠️`
  return [
    `*${kiosco}* · Cierre de turno`,
    `${fechaLarga()} · turno de ${c.de}`,
    '',
    `Vendido: ${formatearPesos(r.totalVendido)} (${r.cantidadVentas} ${r.cantidadVentas === 1 ? 'venta' : 'ventas'})`,
    `• Efectivo: ${formatearPesos(r.ventasEfectivo)}`,
    `• Transferencias: ${formatearPesos(r.ventasTransferencia)}`,
    ...(r.ventasFiado > 0 ? [`• Fiado: ${formatearPesos(r.ventasFiado)}`] : []),
    ...(r.cobrosFiadoEfectivo + r.cobrosFiadoTransferencia > 0 ? [`Cobrado de fiados: ${formatearPesos(r.cobrosFiadoEfectivo + r.cobrosFiadoTransferencia)}`] : []),
    ...(r.gastos > 0 ? [`Gastos: -${formatearPesos(r.gastos)}`] : []),
    ...(r.retiros > 0 ? [`Retiros: -${formatearPesos(r.retiros)}`] : []),
    '',
    `Efectivo que debía haber: ${formatearPesos(c.esperado)}`,
    `Efectivo contado: ${formatearPesos(c.contado)}`,
    estado,
    ...(c.esperadoTransferencia > 0 ? [`Transferencias que deberían haber llegado: ${formatearPesos(c.esperadoTransferencia)}`] : []),
  ].join('\n')
}

export function textoResumenPeriodo(kiosco: string, titulo: string, r: Resumen): string {
  return [
    `*${kiosco}* · Resumen ${titulo}`,
    '',
    `Vendido: ${formatearPesos(r.total)} (${r.ventas} ${r.ventas === 1 ? 'venta' : 'ventas'})`,
    `Ganancia: ${formatearPesos(r.ganancia)}`,
    '',
    `• Efectivo: ${formatearPesos(r.efectivo)}`,
    `• Transferencias: ${formatearPesos(r.transferencia)}`,
    `• Fiado (a cobrar): ${formatearPesos(r.fiado)}`,
    `• Cobrado de fiados: ${formatearPesos(r.cobros_fiado)}`,
    ...(r.anuladas > 0 ? ['', `Ventas anuladas: ${r.anuladas} por ${formatearPesos(r.anuladas_monto)}`] : []),
  ].join('\n')
}
