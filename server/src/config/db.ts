// Conexión a PostgreSQL.
// Pool mantiene varias conexiones abiertas y las reutiliza (mucho más rápido que abrir una por consulta).
import pg from 'pg'

// Postgres devuelve algunos tipos como texto para no perder precisión. Los convertimos:
pg.types.setTypeParser(1700, (valor) => parseFloat(valor)) // 1700 = NUMERIC (precios)
pg.types.setTypeParser(20, (valor) => parseInt(valor, 10)) // 20 = BIGINT (lo que devuelve COUNT)
pg.types.setTypeParser(1082, (valor) => valor) // 1082 = DATE: queda "2026-12-15", sin correrse por zona horaria

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
})

// Tipo de lo que se puede usar para hacer consultas: el pool o un cliente dentro de una transacción.
export type Consultable = pg.Pool | pg.PoolClient

// Ejecuta una función dentro de una TRANSACCIÓN: o se guarda todo, o nada.
// Se encarga del BEGIN, COMMIT, ROLLBACK y de devolver la conexión al pool,
// así los services no repiten ese código cada vez.
//
// <T> es el tipo de lo que devuelve la función que le pasamos (genérico).
export async function conTransaccion<T>(trabajo: (cliente: pg.PoolClient) => Promise<T>): Promise<T> {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await trabajo(cliente)
    await cliente.query('COMMIT')
    return resultado
  } catch (error) {
    await cliente.query('ROLLBACK') // si algo falló, se deshace todo
    throw error // y el error sigue su camino hasta el middleware de errores
  } finally {
    cliente.release()
  }
}
