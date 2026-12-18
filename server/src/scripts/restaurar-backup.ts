// Restaura una copia de seguridad (la que se descarga en Ajustes → Copia de seguridad) en una base de datos VACÍA.
// Uso (en la raíz del proyecto, con DATABASE_URL en .env apuntando a la base nueva):
//   1) Crear las tablas:   pegar db/supabase.sql en el SQL Editor de Supabase (o psql -f db/supabase.sql)
//   2) Restaurar:          npm run restaurar-backup -- C:\ruta\kiosco-backup-2026-12-15.json.gz
// Por seguridad se niega si la base ya tiene datos: nunca pisa nada. Todo se carga en una sola transacción:
// o queda completo o no cambia nada.
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { pool } from '../config/db.js'
import { asegurarEsquema } from '../config/esquema.js'

const ruta = process.argv[2]
if (!ruta) {
  console.log('Uso: npm run restaurar-backup -- ruta/al/archivo.json.gz')
  process.exit(1)
}

const bytes = readFileSync(ruta)
const texto = (bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes).toString('utf8') // acepta .json.gz o .json
const copia = JSON.parse(texto) as { app?: string; version?: number; fecha?: string; tablas?: Record<string, Record<string, unknown>[]> }
if (copia.app !== 'kiosco' || !copia.tablas) {
  console.log('Ese archivo no es una copia de seguridad de este sistema.')
  process.exit(1)
}
console.log(`Copia del ${copia.fecha} (${Object.keys(copia.tablas).length} tablas).`)

// Columnas y tablas más nuevas que el db/supabase.sql (las crea la propia app): se agregan antes de cargar.
// Va ANTES de tomar la conexión de abajo: con la base local hay una sola conexión y no se pueden tener dos a la vez.
await asegurarEsquema()

const db = await pool.connect()
try {
  // 1) La base tiene que tener las tablas y estar vacía
  const { rows: existentes } = await db.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'`,
  )
  const enBase = new Set<string>(existentes.map((t) => t.table_name))
  // Las tablas principales tienen que existir (si no, falta ejecutar db/supabase.sql). Las demás que la base no tenga
  // (tablas viejas de versiones anteriores) se omiten: no las usa esta versión.
  const principales = ['usuarios', 'categorias', 'productos', 'clientes', 'turnos', 'ventas', 'venta_items']
  const sinTabla = principales.filter((t) => !enBase.has(t))
  if (sinTabla.length > 0) {
    console.log(`A la base le faltan tablas principales: ${sinTabla.join(', ')}.\nPrimero ejecutá db/supabase.sql en esta base y volvé a correr esto.`)
    process.exit(1)
  }
  for (const t of Object.keys(copia.tablas)) {
    if (!enBase.has(t)) {
      console.log(`  (se omite la tabla "${t}": ya no existe en esta versión)`)
      delete copia.tablas[t]
    }
  }
  for (const t of ['usuarios', 'productos', 'ventas', 'turnos', 'clientes']) {
    const { rows } = await db.query(`SELECT COUNT(*)::int AS n FROM "${t}"`)
    if (rows[0].n > 0) {
      console.log(`La base ya tiene datos (tabla ${t}). Por seguridad no se restaura encima: usá una base nueva y vacía.`)
      process.exit(1)
    }
  }

  // Si la copia trae columnas que la base no tiene, se avisa (esas se perderían)
  for (const [tabla, filas] of Object.entries(copia.tablas)) {
    if (filas.length === 0) continue
    const { rows: columnas } = await db.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1`, [tabla])
    const conocidas = new Set(columnas.map((c) => c.column_name))
    const sobran = Object.keys(filas[0]).filter((c) => !conocidas.has(c))
    if (sobran.length > 0) throw new Error(`la tabla ${tabla} no tiene las columnas ${sobran.join(', ')}: la base tiene un esquema más viejo que la copia`)
  }

  // 2) Orden de carga: primero las tablas de las que otras dependen (claves foráneas)
  const { rows: fk } = await db.query(
    `SELECT c.conrelid::regclass::text AS hija, c.confrelid::regclass::text AS padre
     FROM pg_constraint c WHERE c.contype = 'f' AND c.connamespace = current_schema()::regnamespace`,
  )
  const pendientes = new Set(Object.keys(copia.tablas))
  const orden: string[] = []
  while (pendientes.size > 0) {
    const lista = [...pendientes].filter((t) => fk.every((f) => f.hija.replace(/"/g, '') !== t || f.padre.replace(/"/g, '') === t || !pendientes.has(f.padre.replace(/"/g, ''))))
    if (lista.length === 0) throw new Error('Dependencias circulares entre tablas: no se puede ordenar la carga')
    lista.forEach((t) => (pendientes.delete(t), orden.push(t)))
  }

  // 3) Cargar todo en una transacción. Antes se vacían las tablas que traen filas de fábrica (la configuración, por ejemplo)
  //    para que se carguen las de la copia; las tablas principales ya se comprobó que están vacías.
  await db.query('BEGIN')
  for (const tabla of [...orden].reverse()) await db.query(`DELETE FROM "${tabla}"`)
  let total = 0
  for (const tabla of orden) {
    const filas = copia.tablas[tabla]
    for (let i = 0; i < filas.length; i += 2000) {
      // json_populate_recordset convierte cada fila del JSON a los tipos de la tabla (números, fechas...)
      await db.query(`INSERT INTO "${tabla}" OVERRIDING SYSTEM VALUE SELECT * FROM json_populate_recordset(null::"${tabla}", $1::json)`, [JSON.stringify(filas.slice(i, i + 2000))])
    }
    total += filas.length
    // Los ids automáticos siguen desde el último que había (si no, el próximo producto chocaría con uno restaurado)
    const { rows: secuencia } = await db.query(`SELECT pg_get_serial_sequence('"${tabla}"', 'id') AS nombre`)
    if (secuencia[0]?.nombre) await db.query(`SELECT setval($1, COALESCE((SELECT MAX(id) FROM "${tabla}"), 1), (SELECT COUNT(*) > 0 FROM "${tabla}"))`, [secuencia[0].nombre])
    console.log(`  ${tabla}: ${filas.length}`)
  }
  await db.query('COMMIT')
  console.log(`Listo: se restauraron ${total} filas.`)
} catch (error) {
  await db.query('ROLLBACK').catch(() => {})
  console.log('No se pudo restaurar (no se cambió nada):', (error as Error).message)
  process.exitCode = 1
} finally {
  db.release()
  await pool.end()
}
