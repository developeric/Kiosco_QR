// Base de datos del propio dispositivo (IndexedDB) para trabajar sin internet.
// Dos cajones:
//   - "cola":  lo que se hizo sin conexión y todavía NO se subió. Es lo más valioso: nunca se borra solo.
//   - "cache": la última copia de lo que se consultó (productos, clientes, turno...) para poder seguir vendiendo.
const NOMBRE = 'kiosco-local'
const VERSION = 1

let abierta: Promise<IDBDatabase> | null = null

function abrir(): Promise<IDBDatabase> {
  abierta ??= new Promise((ok, mal) => {
    const pedido = indexedDB.open(NOMBRE, VERSION)
    pedido.onupgradeneeded = () => {
      const db = pedido.result
      db.createObjectStore('cola', { keyPath: 'seq', autoIncrement: true })
      db.createObjectStore('cache')
    }
    pedido.onsuccess = () => ok(pedido.result)
    pedido.onerror = () => {
      abierta = null
      mal(pedido.error ?? new Error('No se pudo abrir el almacenamiento del dispositivo'))
    }
  })
  return abierta
}

async function tx<T>(cajon: 'cola' | 'cache', modo: IDBTransactionMode, accion: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir()
  return new Promise((ok, mal) => {
    const t = db.transaction(cajon, modo)
    const r = accion(t.objectStore(cajon))
    // En escritura se espera a que la transacción termine (los datos ya están guardados en disco), no solo a que se pida.
    t.oncomplete = () => ok(r.result)
    t.onerror = () => mal(t.error ?? new Error('Error al guardar en el dispositivo'))
    t.onabort = () => mal(t.error ?? new Error('Se canceló el guardado en el dispositivo'))
  })
}

// ----- cache -----
export const guardarCache = (clave: string, valor: unknown) => tx('cache', 'readwrite', (s) => s.put({ valor, guardadoEn: Date.now() }, clave)).catch(() => {})
export async function leerCache<T>(clave: string): Promise<{ valor: T; guardadoEn: number } | null> {
  try {
    return ((await tx('cache', 'readonly', (s) => s.get(clave))) as { valor: T; guardadoEn: number } | undefined) ?? null
  } catch {
    return null
  }
}
export const vaciarCache = () => tx('cache', 'readwrite', (s) => s.clear()).catch(() => {})

// ----- cola (si esto falla, hay que avisarlo: no se puede prometer que la venta quedó guardada) -----
export const guardarOperacion = (op: object) => tx('cola', 'readwrite', (s) => s.add(op)) as Promise<number>
export const actualizarOperacion = (op: object) => tx('cola', 'readwrite', (s) => s.put(op))
export const borrarOperacion = (seq: number) => tx('cola', 'readwrite', (s) => s.delete(seq))
export const leerOperaciones = () => tx('cola', 'readonly', (s) => s.getAll()) as Promise<unknown[]>
