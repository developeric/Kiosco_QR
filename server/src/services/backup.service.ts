// Copia de seguridad: TODO lo que hay en la base (productos, ventas, turnos, clientes, usuarios...) en un solo archivo.
// Es un JSON comprimido (.json.gz): cada tabla es una lista de filas. Se restaura con "npm run restaurar-backup" (ver scripts/restaurar-backup.ts).
// Las tablas se leen directo con json_agg de Postgres, así los números y fechas quedan exactos (sin pasar por JavaScript).
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pool } from '../config/db.js'
import { asegurarEsquema } from '../config/esquema.js'
import { registrarAuditoria } from './auditoria.service.js'

export const VERSION_BACKUP = 1

export async function listarTablas(): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE' ORDER BY table_name`,
  )
  return rows.map((r) => r.table_name)
}

// Arma el archivo con todas las tablas (sin anotar nada en la base)
// "huella" identifica el CONTENIDO (sin la fecha ni el registro de copias): si no cambió nada, es la misma
export async function armarCopia(): Promise<{ archivo: Buffer; tablas: number; huella: string }> {
  await asegurarEsquema() // que estén también las tablas y columnas más nuevas
  const tablas = await listarTablas()
  const hash = createHash('sha256')
  const partes: string[] = [`{"app":"kiosco","version":${VERSION_BACKUP},"fecha":${JSON.stringify(new Date().toISOString())},"tablas":{`]

  // Las tablas se leen de a una, sin transacción compartida: para un kiosco no hace falta una "foto" exacta del segundo.
  // (Si se está vendiendo justo en ese momento, el archivo puede traer una venta de más en una tabla que en otra; la restauración lo tolera.)
  for (let i = 0; i < tablas.length; i++) {
    const t = tablas[i]
    const { rows } = await pool.query(`SELECT COALESCE(json_agg(t), '[]'::json)::text AS datos FROM "${t}" t`)
    partes.push(`${i ? ',' : ''}${JSON.stringify(t)}:${rows[0].datos}`)
    if (t !== 'backups') hash.update(t + rows[0].datos)
  }
  partes.push('}}')

  return { archivo: gzipSync(Buffer.from(partes.join(''), 'utf8')), tablas: tablas.length, huella: hash.digest('hex') }
}

export async function generarBackup(usuarioId: number): Promise<Buffer> {
  const { archivo, tablas } = await armarCopia()
  // Queda anotado cuándo se hizo (tabla "backups"), así Ajustes puede avisar si hace mucho que no se descarga una copia
  await pool.query(`INSERT INTO backups (archivo, bytes, ok, mensaje) VALUES ($1, $2, TRUE, $3)`, [`kiosco-backup-${fechaHoy()}.json.gz`, archivo.length, `${tablas} tablas`])
  await registrarAuditoria({ usuarioId, accion: 'backup_descargado', entidad: 'backup', detalle: { tablas, bytes: archivo.length } })
  return archivo
}

export async function ultimoBackup(): Promise<string | null> {
  const { rows } = await pool.query(`SELECT fecha FROM backups WHERE ok ORDER BY fecha DESC LIMIT 1`)
  return rows[0]?.fecha ?? null
}

export const fechaHoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })
