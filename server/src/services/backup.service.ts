// Backups locales con pg_dump (la herramienta oficial de PostgreSQL que se instaló junto con él).
// - Se hace uno automático por día (si la PC estuvo apagada, se hace apenas se prende).
// - El dueño puede hacer uno al instante desde Administración.
// - Se guardan los últimos 30 y los más viejos se borran solos.
// Para restaurar un backup: ver server/README.md ("Restaurar un backup").
import { execFile } from 'node:child_process'
import { mkdir, readdir, stat, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { pool } from '../config/db.js'

// promisify convierte una función de "callback" en una que devuelve Promise (para usar await).
const ejecutar = promisify(execFile)

// Carpeta de backups: la del .env o, si no hay, "KioscoBackups" en la carpeta del usuario
// (ej.: C:\Users\patin\KioscoBackups). Fuera del proyecto, para que no se borre con él.
export const CARPETA = process.env.BACKUP_DIR || path.join(homedir(), 'KioscoBackups')
const A_GUARDAR = Number(process.env.BACKUPS_A_GUARDAR) || 30
const PREFIJO = 'kiosco-'
const HORAS_ENTRE_BACKUPS = 24

let enCurso = false // evita que se hagan dos backups al mismo tiempo

// "2026-12-15_14-30" con la hora LOCAL de la PC (sin ":" porque Windows no los permite en nombres de archivo)
function marcaDeTiempo() {
  const d = new Date()
  const dos = (n: number) => String(n).padStart(2, '0') // 5 -> "05"
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}_${dos(d.getHours())}-${dos(d.getMinutes())}`
}

export async function hacerBackup() {
  if (enCurso) return { ok: false, mensaje: 'Ya se está haciendo un backup' }
  enCurso = true
  const archivo = path.join(CARPETA, `${PREFIJO}${marcaDeTiempo()}.dump`)

  try {
    await mkdir(CARPETA, { recursive: true }) // crea la carpeta si no existe
    // --format=custom: formato comprimido que después se restaura con pg_restore
    // --no-owner: el backup se puede restaurar con cualquier usuario de Postgres
    await ejecutar(
      process.env.PG_DUMP_PATH || 'pg_dump',
      ['--format=custom', '--no-owner', '--file', archivo, '--dbname', process.env.DATABASE_URL!],
      { timeout: 5 * 60_000 },
    )
    const { size } = await stat(archivo)
    await pool.query('INSERT INTO backups (archivo, bytes, ok) VALUES ($1, $2, TRUE)', [archivo, size])
    await borrarViejos()
    return { ok: true, archivo, bytes: size }
  } catch (error: any) {
    // ENOENT = no se encontró el programa pg_dump
    const mensaje =
      error.code === 'ENOENT'
        ? 'No se encontró pg_dump. Revisá que la carpeta "bin" de PostgreSQL esté en el Path de Windows (o poné PG_DUMP_PATH en el .env).'
        : String(error.stderr || error.message).slice(0, 500)
    await pool.query('INSERT INTO backups (archivo, ok, mensaje) VALUES ($1, FALSE, $2)', [archivo, mensaje])
    return { ok: false, mensaje }
  } finally {
    enCurso = false
  }
}

// Deja solo los últimos A_GUARDAR backups
async function borrarViejos() {
  const archivos = (await readdir(CARPETA)).filter((a) => a.startsWith(PREFIJO) && a.endsWith('.dump')).sort() // por nombre = por fecha
  const sobran = archivos.slice(0, Math.max(archivos.length - A_GUARDAR, 0))
  for (const a of sobran) await unlink(path.join(CARPETA, a)).catch(() => {}) // si falla uno, seguimos
}

export async function estadoBackups() {
  const { rows } = await pool.query(
    `SELECT id, fecha, archivo, bytes, ok, mensaje FROM backups ORDER BY fecha DESC LIMIT 10`,
  )
  const ultimoOk = rows.find((b) => b.ok) ?? null
  return { carpeta: CARPETA, aGuardar: A_GUARDAR, ultimoOk, recientes: rows.map((b) => ({ ...b, bytes: b.bytes === null ? null : Number(b.bytes) })) }
}

// Backup automático: cada hora se fija si pasaron 24 horas desde el último que salió bien.
// Así, si la PC se apaga de noche, el backup se hace al otro día cuando se prende.
export function programarBackups() {
  const revisar = async () => {
    try {
      const { rows } = await pool.query(
        `SELECT COUNT(*) AS cantidad FROM backups WHERE ok AND fecha > now() - make_interval(hours => $1)`,
        [HORAS_ENTRE_BACKUPS],
      )
      if (rows[0].cantidad === 0) {
        const r = await hacerBackup()
        console.log(r.ok ? `Backup automático guardado en ${r.archivo}` : `Backup automático falló: ${r.mensaje}`)
      }
    } catch (error) {
      console.error('No se pudo revisar los backups:', error)
    }
  }
  setTimeout(revisar, 60_000) // el primero, un minuto después de prender el servidor
  setInterval(revisar, 60 * 60_000) // después, cada hora
}
