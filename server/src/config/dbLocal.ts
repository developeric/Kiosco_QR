// Base de datos LOCAL: PGlite es PostgreSQL de verdad (compilado a WebAssembly) que guarda todo en una carpeta de esta PC.
// No hace falta instalar nada ni tener internet. Este archivo lo hace verse como el "pool" de la librería pg
// (query / connect / release), así el resto del servidor no se entera de cuál de las dos bases está usando.
import { AsyncLocalStorage } from 'node:async_hooks'
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, unlinkSync, writeSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite, type Results } from '@electric-sql/pglite'

export const CARPETA_DATOS = path.resolve(process.env.DATOS_DIR || 'datos')

// PGlite trabaja con UNA conexión. Para que dos pedidos a la vez no se mezclen (por ejemplo, una transacción a medio hacer),
// todo pasa por un candado: el que tiene el turno puede usar la base y los demás esperan.
class Candado {
  private cola: Promise<void> = Promise.resolve()
  tomar(): Promise<() => void> {
    let liberar!: () => void
    const turno = new Promise<void>((ok) => (liberar = ok))
    const espera = this.cola
    this.cola = this.cola.then(() => turno)
    // Si algo se queda con la base tomada para siempre, mejor un error claro que una app congelada
    const limite = new Promise<never>((_, mal) => {
      const t = setTimeout(() => mal(new Error('La base de datos está ocupada (una operación quedó trabada)')), 30_000)
      t.unref()
      void espera.then(() => clearTimeout(t))
    })
    return Promise.race([espera, limite]).then(() => liberar)
  }
}

interface Resultado {
  rows: Record<string, unknown>[]
  rowCount: number
  fields: unknown[]
}
const aResultado = (r: Results): Resultado => ({ rows: r.rows as Record<string, unknown>[], rowCount: r.affectedRows ?? r.rows.length, fields: r.fields })

function leerConsulta(args: unknown[]): { texto: string; valores: unknown[] } {
  const primero = args[0]
  if (typeof primero === 'string') return { texto: primero, valores: (args[1] as unknown[]) ?? [] }
  const o = primero as { text: string; values?: unknown[] }
  return { texto: o.text, valores: o.values ?? [] }
}

// Dentro de una transacción (entre connect y release), las consultas que se hagan por el "pool" general
// pertenecen a esa misma transacción: se ejecutan en ella en vez de esperar un turno que nunca llegaría.
// (Con la base en internet esas consultas salen por otra conexión; acá, al haber una sola, se suman a la transacción.)
interface ClienteLocal {
  query: (...args: unknown[]) => Promise<Resultado>
  release: () => void
  devuelto: boolean
}
const transaccionActual = new AsyncLocalStorage<ClienteLocal>()

// Dos programas escribiendo a la vez en la misma carpeta de datos podrían corromper la base. Por eso, al abrirla se deja un
// archivo "abierto.lock" con el número de proceso: si ya hay otro kiosco funcionando con esos datos, este se niega a arrancar.
function tomarCarpeta() {
  const archivo = path.join(CARPETA_DATOS, 'abierto.lock')
  for (let intento = 0; intento < 2; intento++) {
    try {
      const fd = openSync(archivo, 'wx')
      writeSync(fd, String(process.pid))
      closeSync(fd)
      const soltar = () => {
        try {
          unlinkSync(archivo)
        } catch {
          /* ya no está */
        }
      }
      process.on('exit', soltar)
      return
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      const otro = Number(readFileSync(archivo, 'utf8'))
      let vivo = false
      try {
        process.kill(otro, 0) // no mata nada: solo pregunta si ese proceso existe
        vivo = otro !== process.pid
      } catch {
        vivo = false
      }
      if (vivo) {
        console.error('El kiosco ya está abierto en esta PC (o se está usando esa carpeta de datos). Cerralo antes de abrirlo de nuevo.')
        process.exit(1)
      }
      unlinkSync(archivo) // quedó de un cierre brusco (corte de luz): se descarta y se reintenta
    }
  }
}

export function crearPoolLocal() {
  mkdirSync(CARPETA_DATOS, { recursive: true })
  tomarCarpeta()
  // Mismas conversiones que le hacemos a pg: precios como número, COUNT como entero y fechas como texto "2026-12-15"
  // Plantilla: una base ya creada (con sus tablas) que viene dentro del paquete de Windows viejos. Crear la base desde cero
  // necesita mucha memoria de una vez (más de la que tiene un programa de 32 bits); copiar una ya hecha, no.
  const carpetaBase = path.join(CARPETA_DATOS, 'base')
  const plantilla = process.env.PLANTILLA_BASE
  if (plantilla && !existsSync(carpetaBase) && existsSync(plantilla)) {
    cpSync(plantilla, carpetaBase, { recursive: true })
    console.log('Base de datos inicial copiada desde la plantilla')
  }
  const bd = new PGlite(carpetaBase, {
    parsers: { 1700: (v: string) => parseFloat(v), 20: (v: string) => parseInt(v, 10), 1082: (v: string) => v },
  })
  const candado = new Candado()

  // Sin valores se usa "exec", que acepta varias sentencias juntas (las migraciones lo necesitan); con valores, "query".
  async function ejecutar(args: unknown[]): Promise<Resultado> {
    const { texto, valores } = leerConsulta(args)
    if (valores.length === 0) {
      const resultados = await bd.exec(texto)
      const ultimo = resultados[resultados.length - 1]
      return ultimo ? aResultado(ultimo) : { rows: [], rowCount: 0, fields: [] }
    }
    return aResultado(await bd.query(texto, valores as unknown[]))
  }

  // La primera vez, la base está vacía: se crean las tablas con db/supabase.sql
  const lista = (async () => {
    await bd.waitReady
    const { rows } = await bd.query<{ existe: boolean }>(`SELECT to_regclass('usuarios') IS NOT NULL AS existe`)
    if (!rows[0].existe) {
      const sql = readFileSync(fileURLToPath(new URL('../../../db/supabase.sql', import.meta.url)), 'utf8')
      await bd.exec(sql)
      console.log('Base de datos nueva creada en', CARPETA_DATOS)
    }
  })()

  return {
    async query(...args: unknown[]) {
      const enCurso = transaccionActual.getStore()
      if (enCurso && !enCurso.devuelto) return enCurso.query(...args)
      await lista
      const liberar = await candado.tomar()
      try {
        return await ejecutar(args)
      } finally {
        liberar()
      }
    },
    // Quien pide un "cliente" (para una transacción) se queda con la base hasta hacer release(): nadie se mete en el medio.
    connect(): Promise<ClienteLocal & { on: () => void }> {
      const cliente: ClienteLocal & { on: () => void } = {
        query: (...args: unknown[]) => ejecutar(args),
        release: () => {},
        devuelto: false,
        on: () => {},
      }
      // enterWith va ANTES de cualquier await: así vale para quien llamó a connect() y para todo lo que haga después
      transaccionActual.enterWith(cliente)
      return (async () => {
        await lista
        const liberar = await candado.tomar().catch((error) => {
          cliente.devuelto = true
          throw error
        })
        cliente.release = () => {
          if (cliente.devuelto) return
          cliente.devuelto = true
          liberar()
        }
        return cliente
      })()
    },
    on: () => {},
    async end() {
      await lista
      const liberar = await candado.tomar()
      await bd.close()
      liberar()
    },
  }
}
