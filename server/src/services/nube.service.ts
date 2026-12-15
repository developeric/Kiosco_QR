// Copia de la base local a Supabase (la nube).
//
// La base PRINCIPAL es la de la PC: así se puede vender aunque se corte internet.
// Cada pocos minutos se copian a Supabase las filas que cambiaron. Como cada tabla tiene
// "actualizado_en" (lo mantiene un trigger), sabemos qué cambió desde la última copia.
//
// Detalles importantes:
// - Es una copia de UNA sola dirección (PC -> nube). En la nube no se escribe nada a mano.
// - Se usa "upsert" (INSERT ... ON CONFLICT DO UPDATE): si la fila no existe en la nube se
//   crea, y si existe se actualiza. Por eso copiar la misma fila dos veces no hace daño.
// - Se vuelve a copiar con 10 minutos de margen hacia atrás: una transacción larga puede
//   guardar filas con una hora "vieja" justo después de una copia; con el margen no se pierden.
// - Si no hay internet, se anota el error y se reintenta en la próxima vuelta.
import pg from 'pg'
import { pool } from '../config/db.js'

// Orden: primero las tablas "padre" y después las que apuntan a ellas (claves foráneas).
const TABLAS = [
  'usuarios',
  'categorias',
  'clientes',
  'productos',
  'turnos',
  'ventas',
  'venta_items',
  'pagos_cliente',
  'movimientos_stock',
  'auditoria',
]
const MARGEN_MINUTOS = 10
const FILAS_POR_TANDA = 500
const MINUTOS_ENTRE_COPIAS = Number(process.env.SYNC_MINUTOS) || 5

let poolNube: pg.Pool | null = null
let enCurso = false

export const nubeConfigurada = () => Boolean(process.env.SUPABASE_DB_URL)

function conexionNube() {
  if (!poolNube) {
    const url = process.env.SUPABASE_DB_URL!
    const esLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url) // para pruebas con una base en la misma PC
    poolNube = new pg.Pool({
      connectionString: url,
      // Supabase exige conexión cifrada (SSL). "rejectUnauthorized: false" acepta su certificado
      // sin verificar la cadena completa; la conexión igual viaja cifrada.
      ssl: esLocal ? false : { rejectUnauthorized: false },
      max: 2,
      connectionTimeoutMillis: 15_000,
    })
    poolNube.on('error', () => {}) // un corte de internet no tiene que tirar abajo el servidor
  }
  return poolNube
}

// Copia a la nube las filas de una tabla que cambiaron desde "desde".
async function copiarTabla(nube: pg.PoolClient, tabla: string, desde: Date | null, hasta: Date) {
  let copiadas = 0
  let ultimoId = 0
  // Vamos de a tandas (por id) para no traer miles de filas de una sola vez.
  while (true) {
    const { rows } = await pool.query(
      `SELECT * FROM ${tabla}
       WHERE ($1::timestamptz IS NULL OR actualizado_en > $1) AND actualizado_en <= $2 AND id > $3
       ORDER BY id LIMIT ${FILAS_POR_TANDA}`,
      [desde, hasta, ultimoId],
    )
    if (rows.length === 0) break

    const columnas = Object.keys(rows[0])
    const valores: unknown[] = []
    // Armamos "($1, $2, ...), ($9, $10, ...)" con un grupo por fila
    const grupos = rows.map((fila, i) => {
      columnas.forEach((c) => valores.push(fila[c]))
      return `(${columnas.map((_, j) => `$${i * columnas.length + j + 1}`).join(', ')})`
    })
    const actualizar = columnas.filter((c) => c !== 'id').map((c) => `${c} = EXCLUDED.${c}`)

    // OVERRIDING SYSTEM VALUE: deja insertar el id que viene de la PC
    // (en la nube el id también es "GENERATED ALWAYS", que normalmente no lo permite).
    await nube.query(
      `INSERT INTO ${tabla} (${columnas.join(', ')}) OVERRIDING SYSTEM VALUE
       VALUES ${grupos.join(', ')}
       ON CONFLICT (id) DO UPDATE SET ${actualizar.join(', ')}`,
      valores,
    )
    copiadas += rows.length
    ultimoId = rows[rows.length - 1].id
  }
  return copiadas
}

export async function sincronizar() {
  if (!nubeConfigurada()) return { ok: false, mensaje: 'La nube no está configurada (falta SUPABASE_DB_URL en el .env)' }
  if (enCurso) return { ok: false, mensaje: 'Ya se está sincronizando' }
  enCurso = true

  // Hasta dónde copiamos: "ahora" según la base local. Desde: la última copia buena menos el margen.
  const { rows: [{ ahora }] } = await pool.query('SELECT now() AS ahora')
  const { rows: [ultima] } = await pool.query('SELECT hasta FROM sincronizaciones WHERE ok ORDER BY id DESC LIMIT 1')
  const desde: Date | null = ultima ? new Date(new Date(ultima.hasta).getTime() - MARGEN_MINUTOS * 60_000) : null

  let nube: pg.PoolClient | null = null
  try {
    nube = await conexionNube().connect()
    await nube.query('BEGIN') // en la nube, todo o nada
    let filas = 0
    for (const tabla of TABLAS) filas += await copiarTabla(nube, tabla, desde, ahora)
    await nube.query('COMMIT')

    // "Latido": anota en la nube cuándo fue la última copia, para que el celular del dueño
    // muestre "actualizado hace X minutos". Fuera de la transacción y con catch: si todavía no se
    // ejecutó db/supabase_movil.sql (la tabla no existe), no pasa nada.
    await nube
      .query(
        `INSERT INTO nube_estado (id, ultima_copia, principal) VALUES (1, now(), FALSE)
         ON CONFLICT (id) DO UPDATE SET ultima_copia = EXCLUDED.ultima_copia, principal = FALSE`,
      )
      .catch(() => {})

    await pool.query('INSERT INTO sincronizaciones (ok, filas, hasta) VALUES (TRUE, $1, $2)', [filas, ahora])
    return { ok: true, filas }
  } catch (error: any) {
    await nube?.query('ROLLBACK').catch(() => {})
    let mensaje = String(error.message).slice(0, 400)
    if (error.code === '42P01') mensaje = 'En Supabase faltan las tablas: ejecutá db/supabase.sql en el SQL Editor.'
    else if (['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(error.code) || /timeout/i.test(mensaje)) {
      mensaje = 'Sin conexión con Supabase (¿hay internet?). Se reintenta solo.'
    } else if (error.code === '28P01') mensaje = 'Usuario o contraseña de Supabase incorrectos (revisá SUPABASE_DB_URL).'
    await pool.query('INSERT INTO sincronizaciones (ok, mensaje) VALUES (FALSE, $1)', [mensaje])
    return { ok: false, mensaje }
  } finally {
    nube?.release()
    enCurso = false
  }
}

export async function estadoNube() {
  const { rows } = await pool.query(
    `SELECT fecha, ok, filas, mensaje FROM sincronizaciones ORDER BY id DESC LIMIT 1`,
  )
  const { rows: ok } = await pool.query(`SELECT fecha, filas FROM sincronizaciones WHERE ok ORDER BY id DESC LIMIT 1`)
  return {
    configurada: nubeConfigurada(),
    cadaMinutos: MINUTOS_ENTRE_COPIAS,
    ultimoIntento: rows[0] ?? null,
    ultimaExitosa: ok[0] ?? null,
  }
}

// Copia automática cada SYNC_MINUTOS (por defecto 5)
export function programarSincronizacion() {
  if (!nubeConfigurada()) {
    console.log('Nube: sin configurar (SUPABASE_DB_URL vacío). Los datos quedan solo en esta PC.')
    return
  }
  const vuelta = async () => {
    const r = await sincronizar().catch((e) => ({ ok: false, mensaje: String(e) }))
    if (!r.ok) console.log(`Nube: ${r.mensaje}`)
  }
  setTimeout(vuelta, 20_000)
  setInterval(vuelta, MINUTOS_ENTRE_COPIAS * 60_000)
  console.log(`Nube: copia a Supabase cada ${MINUTOS_ENTRE_COPIAS} minutos`)
}

// Modo nube: la base de Supabase ES la principal. Se anota para que el celular del dueño no muestre
// el aviso de "la PC no envía datos". Necesita haber ejecutado db/nube_principal.sql (si no, se ignora).
export function marcarComoPrincipal() {
  pool
    .query(
      `INSERT INTO nube_estado (id, ultima_copia, principal) VALUES (1, now(), TRUE)
       ON CONFLICT (id) DO UPDATE SET principal = TRUE, ultima_copia = now()`,
    )
    .catch(() => console.log('Aviso: ejecutá db/nube_principal.sql en Supabase para que el panel del dueño sepa que la base es la principal.'))
}
