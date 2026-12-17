// La cola de operaciones hechas sin conexión (abrir turno, vender, deshacer una venta).
// Se guarda en el dispositivo y se mantiene una copia en memoria para que las pantallas la lean al instante.
import { useSyncExternalStore } from 'react'
import { actualizarOperacion, borrarOperacion, guardarOperacion, leerOperaciones } from './almacen'

export type TipoOperacion = 'abrir_turno' | 'venta' | 'anular_venta'

export interface OperacionPendiente {
  seq: number // número de orden: se suben en este orden
  tipo: TipoOperacion
  uuid: string // identificador único: si se envía dos veces, el servidor no la duplica
  ocurridoEn: string // cuándo pasó de verdad (ISO)
  usuarioId: number
  usuarioNombre: string
  token: string | null // la sesión de quien lo hizo: así queda a su nombre aunque lo suba otra persona
  datos: Record<string, any>
  resumen: string // texto para mostrar: "Venta de $ 2 800 (efectivo)"
  estado: 'pendiente' | 'error'
  error?: string
}

let lista: OperacionPendiente[] = []
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((o) => o())

// Se carga una sola vez al abrir la app. Hasta que termina, las pantallas que la necesitan esperan.
const cargada: Promise<void> = leerOperaciones()
  .then((ops) => {
    lista = (ops as OperacionPendiente[]).sort((a, b) => a.seq - b.seq)
    avisar()
  })
  .catch(() => {})

export const colaLista = () => cargada
export const operaciones = () => lista
export const pendientes = () => lista.filter((o) => o.estado === 'pendiente')

export async function encolar(op: Omit<OperacionPendiente, 'seq' | 'estado'>): Promise<OperacionPendiente> {
  await cargada
  const nueva = { ...op, estado: 'pendiente' as const }
  // Si el guardado en el dispositivo falla, este error llega a quien cobra: NO se puede decir "quedó guardada".
  const seq = await guardarOperacion(nueva)
  const completa = { ...nueva, seq }
  lista = [...lista, completa]
  avisar()
  return completa
}

export async function cambiarOperacion(seq: number, cambios: Partial<OperacionPendiente>) {
  const actual = lista.find((o) => o.seq === seq)
  if (!actual) return
  const nueva = { ...actual, ...cambios }
  await actualizarOperacion(nueva)
  lista = lista.map((o) => (o.seq === seq ? nueva : o))
  avisar()
}

export async function quitarOperacion(seq: number) {
  await borrarOperacion(seq)
  lista = lista.filter((o) => o.seq !== seq)
  avisar()
}

export function useCola() {
  return useSyncExternalStore(
    (cb) => (oyentes.add(cb), () => oyentes.delete(cb)),
    () => lista,
  )
}
