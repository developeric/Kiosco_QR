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
  deberiaHaberEfectivo: number // lo que tiene que haber en el cajón
  deberiaHaberTransferencia: number // lo que tendría que haber llegado por transferencia
  ganancia: number | null // null si el usuario no es el dueño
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
