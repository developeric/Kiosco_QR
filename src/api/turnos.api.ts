import { pedir, ErrorApi } from './cliente'
import { encolar, pendientes } from '../offline/cola'
import { aperturaPendiente, datosBase, superponerResumen, turnoSintetico } from '../offline/operaciones'
import { formatearPesos } from '../utils/dinero'
import type { CierreTurno, ResumenTurno, Turno } from '../types'

// El turno abierto de la caja (de quien sea) o null.
// Si este dispositivo abrió el turno sin conexión y todavía no se subió, se muestra ese.
export async function actual() {
  const turno = await pedir<Turno | null>('/turnos/actual')
  const apertura = aperturaPendiente()
  return !turno && apertura ? turnoSintetico(apertura) : turno
}

export async function resumen() {
  const base = await pedir<ResumenTurno>('/turnos/actual/resumen').catch((e) => {
    // Turno abierto sin conexión que todavía no existe en el servidor: no hay resumen guardado, se arma desde cero
    if (aperturaPendiente()) return null
    throw e
  })
  const r = await superponerResumen(base)
  if (!r) throw new ErrorApi('No hay un turno abierto', 404)
  return r
}

// Abrir el turno. Sin conexión queda guardado en el dispositivo y se sube después (mismo cuidado que al cobrar).
export async function abrir(efectivoInicial: number): Promise<Turno> {
  const base = datosBase()
  if (pendientes().length === 0) {
    try {
      return await pedir<Turno>('/turnos/abrir', { method: 'POST', body: { efectivoInicial, uuid: base.uuid }, timeoutMs: 10_000 })
    } catch (error) {
      if (!(error instanceof ErrorApi) || error.status !== 0) throw error
    }
  }
  const op = await encolar({ ...base, tipo: 'abrir_turno', datos: { efectivoInicial }, resumen: `Abrir el turno con ${formatearPesos(efectivoInicial)}` })
  return turnoSintetico(op)
}

export const cerrar = (efectivoContado: number, observaciones?: string) => {
  // El arqueo se hace con los números del servidor: antes tienen que estar subidas todas las ventas de este dispositivo
  const n = pendientes().length
  if (n > 0) {
    throw new ErrorApi(
      `Antes de cerrar el turno hay que subir lo hecho sin conexión (${n} ${n === 1 ? 'operación' : 'operaciones'} sin subir). Hacelo desde el aviso de arriba.`,
      409,
    )
  }
  return pedir<CierreTurno>('/turnos/cerrar', { method: 'POST', body: { efectivoContado, observaciones } })
}
