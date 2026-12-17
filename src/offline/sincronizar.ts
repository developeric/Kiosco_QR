// Sube al servidor lo que se hizo sin conexión. Reglas:
//  - Siempre EN ORDEN y de a una (por ejemplo, el turno se abre antes de las ventas que se hicieron en él).
//  - Lo que se sube bien se saca de la cola. Lo que el servidor rechaza NO se descarta: queda a la vista con el motivo.
//  - Si se corta internet a mitad de camino, lo que falta sigue en la cola; repetir una operación nunca la duplica.
import { useSyncExternalStore } from 'react'
import { ErrorApi, pedir } from '../api/cliente'
import { cambiarOperacion, operaciones, pendientes, quitarOperacion, type OperacionPendiente } from './cola'
import { hayConexion, probarConexion } from './conexion'

export interface EstadoSync {
  sincronizando: boolean
  hecho: number // cuántas se subieron en esta pasada
  total: number
  mensaje: string | null // resultado de la última pasada
  sesionVencida: boolean
}

let estado: EstadoSync = { sincronizando: false, hecho: 0, total: 0, mensaje: null, sesionVencida: false }
const oyentes = new Set<() => void>()
const alTerminar = new Set<() => void>()
const poner = (cambios: Partial<EstadoSync>) => {
  estado = { ...estado, ...cambios }
  oyentes.forEach((o) => o())
}

export const useSincronizacion = () =>
  useSyncExternalStore(
    (cb) => (oyentes.add(cb), () => oyentes.delete(cb)),
    () => estado,
  )

// Las pantallas se enteran cuando termina una pasada para actualizar sus datos
export function alTerminarSincronizacion(fn: () => void) {
  alTerminar.add(fn)
  return () => {
    alTerminar.delete(fn)
  }
}

const cargaUtil = (o: OperacionPendiente) => ({ tipo: o.tipo, uuid: o.uuid, ocurridoEn: o.ocurridoEn, usuarioId: o.usuarioId, token: o.token, datos: o.datos })

export const limpiarMensaje = () => poner({ mensaje: null })

export async function sincronizar() {
  if (estado.sincronizando) return
  const cola = pendientes()
  if (cola.length === 0) return
  if (!hayConexion() && !(await probarConexion())) {
    poner({ mensaje: 'Todavía no hay conexión. Lo hecho sigue guardado en este dispositivo.' })
    return
  }

  poner({ sincronizando: true, hecho: 0, total: cola.length, mensaje: null, sesionVencida: false })
  let hechas = 0
  let rechazadas = 0
  let cortada = false

  for (const op of cola) {
    try {
      await pedir('/sincronizar', { method: 'POST', body: cargaUtil(op), timeoutMs: 20_000 })
      await quitarOperacion(op.seq)
      hechas++
      poner({ hecho: hechas })
    } catch (error) {
      const e = error as ErrorApi
      if (e.status === 0 || e.status >= 500) {
        cortada = true // sin conexión o el servidor no pudo: se detiene y queda todo lo que falta, para reintentar
        break
      }
      // 400-409: el servidor entendió el pedido y lo rechazó por una razón concreta. Se conserva con el motivo.
      rechazadas++
      await cambiarOperacion(op.seq, { estado: 'error', error: e.message })
    }
  }

  const faltan = pendientes().length
  const partes = [`Se subieron ${hechas} ${hechas === 1 ? 'operación' : 'operaciones'}.`]
  if (rechazadas > 0) partes.push(`${rechazadas} no se pudo subir: revisalo en "Ver detalle".`)
  if (cortada && faltan > 0) partes.push(`Se cortó la conexión: quedan ${faltan} para subir.`)
  poner({ sincronizando: false, mensaje: partes.join(' ') })
  alTerminar.forEach((fn) => fn())
}

// Volver a intentar las que fueron rechazadas (por ejemplo, después de arreglar el motivo)
export async function reintentarRechazadas() {
  for (const op of operaciones().filter((o) => o.estado === 'error')) await cambiarOperacion(op.seq, { estado: 'pendiente', error: undefined })
  return sincronizar()
}

export async function descartar(seq: number) {
  await quitarOperacion(seq)
}

// Copia de seguridad de lo que quedó sin subir, para guardarla en un archivo
export function copiaDeLaCola() {
  return JSON.stringify(operaciones().map(({ token: _t, ...resto }) => resto), null, 2)
}
