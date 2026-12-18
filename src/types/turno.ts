// El turno abierto de la caja (hay uno solo a la vez). Puede ser de otro usuario.
export interface Turno {
  id: number
  inicio: string
  efectivoInicial: number
  usuarioId: number
  usuarioNombre: string
}

// Resumen del turno abierto (GET /api/turnos/actual/resumen)
export interface ResumenTurno {
  turnoId: number
  inicio: string
  usuarioNombre: string
  efectivoInicial: number
  cantidadVentas: number
  totalVendido: number
  ventasEfectivo: number
  ventasTransferencia: number
  ventasFiado: number // lo fiado: NO entra a la caja
  cobrosFiadoEfectivo: number // clientes que pagaron lo que debían
  cobrosFiadoTransferencia: number
  devoluciones: number // ventas de otros turnos anuladas en este: la plata salió de esta caja
  devolucionesEfectivo: number
  devolucionesTransferencia: number
  gastos: number // efectivo que salió del cajón para pagar cosas (repartidor, pan...)
  retiros: number // efectivo que sacó el dueño
  deberiaHaberEfectivo: number // lo que tiene que haber en el cajón
  deberiaHaberTransferencia: number // lo que tendría que haber llegado por transferencia
  ganancia: number | null // null si el usuario no es el dueño
}

// Un gasto o retiro de efectivo del turno
export interface MovimientoCaja {
  id: number
  tipo: 'gasto' | 'retiro'
  monto: number
  motivo: string
  fecha: string
  anulado: boolean
  usuarioId: number
  usuarioNombre: string
}

// Respuesta al cerrar el turno (arqueo)
export interface CierreTurno {
  turnoId: number
  de: string // de quién era el turno
  efectivoInicial: number
  esperado: number // efectivo que debía haber en el cajón
  esperadoTransferencia: number // transferencias que tenían que haber llegado
  contado: number
  diferencia: number // negativo = falta plata
}
