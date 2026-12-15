import { pedir } from './cliente'
import type { CierreTurno, ResumenTurno, Turno } from '../types'

// El turno abierto de la caja (de quien sea) o null
export const actual = () => pedir<Turno | null>('/turnos/actual')

export const resumen = () => pedir<ResumenTurno>('/turnos/actual/resumen')

export const abrir = (efectivoInicial: number) => pedir<Turno>('/turnos/abrir', { method: 'POST', body: { efectivoInicial } })

export const cerrar = (efectivoContado: number, observaciones?: string) =>
  pedir<CierreTurno>('/turnos/cerrar', { method: 'POST', body: { efectivoContado, observaciones } })
