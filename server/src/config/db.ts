// Conexión a la base de datos. Hay dos modos, según el .env:
//   - Con DATABASE_URL: PostgreSQL en internet (Supabase). Es el modo de Vercel.
//   - Sin DATABASE_URL: base LOCAL embebida (PGlite = PostgreSQL real, guardado en una carpeta de esta PC).
//     No necesita internet ni instalar nada: es el modo del kiosco que trabaja sin conexión.
import pg from 'pg'
import { crearPoolLocal } from './dbLocal.js'

export const MODO_LOCAL = !process.env.DATABASE_URL

// Postgres devuelve algunos tipos como texto para no perder precisión. Los convertimos:
pg.types.setTypeParser(1700, (valor) => parseFloat(valor)) // 1700 = NUMERIC (precios)
pg.types.setTypeParser(20, (valor) => parseInt(valor, 10)) // 20 = BIGINT (lo que devuelve COUNT)
pg.types.setTypeParser(1082, (valor) => valor) // 1082 = DATE: queda "2026-12-15", sin correrse por zona horaria

// Las bases en internet (Supabase) exigen conexión cifrada (SSL); la de tu PC, no.
// Se activa sola si la dirección no es local; DATABASE_SSL=true/false lo fuerza.
// El pooler de Supabase tiene dos puertos: 5432 = "modo sesión" (cada conexión ocupa un lugar fijo; el tope es de solo 15 en total)
// y 6543 = "modo transacción" (las conexiones se comparten). En Vercel hay muchas copias del servidor a la vez, y en modo sesión
// se agota el cupo (error EMAXCONNSESSION, que llegaba a la app como 500 intermitentes). Si la dirección apunta al 5432 del pooler,
// se usa el 6543: es la misma base y las mismas credenciales. Conviene igual corregir DATABASE_URL en Vercel.
let urlBase = process.env.DATABASE_URL ?? ''
if (/pooler\.supabase\.com:5432\b/.test(urlBase)) {
  console.warn('DATABASE_URL usa el puerto 5432 (modo sesión): se usa el 6543 (modo transacción). Corregí la variable en Vercel.')
  urlBase = urlBase.replace(/(pooler\.supabase\.com):5432\b/, '$1:6543')
}

const esLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? '')
const usarSsl = process.env.DATABASE_SSL ? process.env.DATABASE_SSL === 'true' : !esLocal

const poolNube = MODO_LOCAL ? null : new pg.Pool({
  connectionString: urlBase,
  // rejectUnauthorized:false acepta el certificado de Supabase sin verificar la cadena; igual viaja cifrado.
  ssl: usarSsl ? { rejectUnauthorized: false } : undefined,
  // En Vercel (muchas copias del servidor a la vez) cada una usa pocas conexiones para no agotar las de Supabase.
  max: Number(process.env.DB_MAX_CONEXIONES) || (process.env.VERCEL ? 3 : 10),
  // Si no consigue conexión en 10 s, falla con un error claro en vez de quedarse esperando hasta que Vercel corta.
  connectionTimeoutMillis: 10_000,
  // Las conexiones inactivas se cierran a los 10 s: en Vercel el servidor "se congela" entre pedidos y el pooler de
  // Supabase puede cortar conexiones viejas; así no se reusa una conexión muerta.
  idleTimeoutMillis: 10_000,
  keepAlive: true,
})
// Un corte momentáneo de la base no tiene que tirar abajo el servidor
poolNube?.on('error', (error) => console.error('Error en una conexión inactiva de la base:', error.message))

// Cada conexión nueva queda con un oyente de errores. Sin él, si una conexión EN USO se corta (el pooler la cerró, falló la red),
// Node lo trata como una excepción sin atrapar y tira abajo TODO el proceso: fallan también los demás pedidos que estaban en curso.
// Con el oyente, el corte llega solo como un error de esa consulta, que se puede reintentar o mostrar.
poolNube?.on('connect', (cliente) => {
  cliente.on('error', (error) => console.error('Error en una conexión en uso de la base:', error.message))
})

// Errores de conexión pasajeros (la conexión se cortó, el pooler la cerró...). NO son errores de la consulta.
const ERRORES_PASAJEROS = /Connection terminated|ECONNRESET|EPIPE|ETIMEDOUT|terminating connection|timeout exceeded when trying to connect|57P01|08006|08003/i

// Las LECTURAS (SELECT) que fallan por un corte pasajero se reintentan una vez con una conexión nueva.
// Las escrituras no se reintentan: si el corte llegó después de ejecutarse, quedarían duplicadas.
const consultaOriginal = poolNube ? (poolNube.query.bind(poolNube) as (...args: unknown[]) => Promise<unknown>) : null
if (poolNube && consultaOriginal) (poolNube as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async (...args: unknown[]) => {
  const texto = typeof args[0] === 'string' ? args[0] : ((args[0] as { text?: string })?.text ?? '')
  const esLectura = /^\s*(select|with)\b/i.test(texto) && !/\b(insert|update|delete)\b/i.test(texto)
  try {
    return await consultaOriginal(...args)
  } catch (error) {
    if (!esLectura || !ERRORES_PASAJEROS.test(String((error as Error)?.message ?? error) + ((error as { code?: string })?.code ?? ''))) throw error
    console.warn('Lectura reintentada tras un corte de conexión:', (error as Error).message)
    return consultaOriginal(...args)
  }
}


// En modo local, el "pool" es un adaptador con la misma forma (query / connect / release) sobre PGlite.
export const pool: pg.Pool = poolNube ?? (crearPoolLocal() as unknown as pg.Pool)

// Tipo de lo que se puede usar para hacer consultas: el pool o un cliente dentro de una transacción.
export type Consultable = pg.Pool | pg.PoolClient

// Ejecuta una función dentro de una TRANSACCIÓN: o se guarda todo, o nada.
// Se encarga del BEGIN, COMMIT, ROLLBACK y de devolver la conexión al pool,
// así los services no repiten ese código cada vez.
//
// <T> es el tipo de lo que devuelve la función que le pasamos (genérico).
export async function conTransaccion<T>(trabajo: (cliente: pg.PoolClient) => Promise<T>): Promise<T> {
  // Si la conexión estaba muerta, falla el BEGIN (todavía no se ejecutó nada): se descarta y se prueba con una nueva.
  let cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
  } catch (error) {
    cliente.release(true) // true = tirar esta conexión, no devolverla al pool
    if (!ERRORES_PASAJEROS.test(String((error as Error)?.message ?? error) + ((error as { code?: string })?.code ?? ''))) throw error
    console.warn('Transacción reintentada tras un corte de conexión:', (error as Error).message)
    cliente = await pool.connect()
    await cliente.query('BEGIN').catch((e) => {
      cliente.release(true)
      throw e
    })
  }
  try {
    const resultado = await trabajo(cliente)
    await cliente.query('COMMIT')
    return resultado
  } catch (error) {
    await cliente.query('ROLLBACK').catch(() => {}) // si algo falló, se deshace todo (si la conexión murió, no tapamos el error real)
    throw error // y el error sigue su camino hasta el middleware de errores
  } finally {
    cliente.release()
  }
}
