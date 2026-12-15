export interface Turno {
  id: number
  inicio: string
  efectivoInicial: number
}

// Resumen del turno abierto (GET /api/turnos/actual/resumen)
export interface ResumenTurno {
  turnoId: number
  inicio: string
  efectivoInicial: number
  cantidadVentas: number
  totalVendido: number
  ventasEfectivo: number
  ventasTransferencia: number
  deberiaHaber: number // efectivo inicial + todas las ventas (efectivo y transferencias)
  ganancia: number | null // null si el usuario no es el dueño
}

// Respuesta al cerrar el turno (arqueo)
export interface CierreTurno {
  turnoId: number
  esperado: number
  contado: number
  diferencia: number // negativo = falta plata
}
