// Copias de seguridad AUTOMÁTICAS del kiosco local: una por día en una carpeta de la PC (y, si se configuró, también en una
// segunda, por ejemplo un pendrive). Se hace al arrancar, cada hora si todavía no hay una de hoy, y al cerrar cada turno.
// Quedan las últimas 30. Si una carpeta no está disponible (pendrive sacado), se avisa en el log y se sigue con la otra.
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { MODO_LOCAL, pool } from '../config/db.js'
import { CARPETA_DATOS } from '../config/dbLocal.js'
import { armarCopia, fechaHoy } from './backup.service.js'

const DIAS_GUARDADOS = 30
const PREFIJO = 'kiosco-copia-'

export const carpetasDeCopias = (): string[] =>
  [process.env.COPIAS_DIR || path.join(CARPETA_DATOS, 'copias'), process.env.COPIAS_EXTRA_DIR || ''].filter(Boolean).map((c) => path.resolve(c))

function limpiarViejas(carpeta: string) {
  const archivos = readdirSync(carpeta).filter((a) => a.startsWith(PREFIJO) && a.endsWith('.json.gz')).sort()
  for (const a of archivos.slice(0, Math.max(0, archivos.length - DIAS_GUARDADOS))) unlinkSync(path.join(carpeta, a))
}

let haciendo = false
// forzar = true: reemplaza la de hoy con una más nueva (al cerrar un turno). Devuelve en cuántas carpetas se guardó.
export async function hacerCopiaAutomatica(forzar = false): Promise<number> {
  if (haciendo) return 0
  haciendo = true
  try {
    const nombre = `${PREFIJO}${fechaHoy()}.json.gz`
    const pendientes = carpetasDeCopias().filter((c) => forzar || !existsSync(path.join(c, nombre)))
    if (pendientes.length === 0) return 0
    const { archivo, tablas } = await armarCopia()
    let guardadas = 0
    for (const carpeta of pendientes) {
      try {
        mkdirSync(carpeta, { recursive: true })
        writeFileSync(path.join(carpeta, nombre), archivo)
        limpiarViejas(carpeta)
        guardadas++
      } catch (error) {
        console.error(`No se pudo guardar la copia en ${carpeta}:`, (error as Error).message)
      }
    }
    if (guardadas > 0) {
      await pool.query(`INSERT INTO backups (archivo, bytes, ok, mensaje) VALUES ($1, $2, TRUE, $3)`, [nombre, archivo.length, `automática, ${tablas} tablas`])
      console.log(`Copia de seguridad guardada (${guardadas} ${guardadas === 1 ? 'carpeta' : 'carpetas'}).`)
    }
    return guardadas
  } catch (error) {
    console.error('No se pudo hacer la copia automática:', (error as Error).message)
    return 0
  } finally {
    haciendo = false
  }
}

export function iniciarCopiasAutomaticas() {
  if (!MODO_LOCAL) return
  const t1 = setTimeout(() => void hacerCopiaAutomatica(), 20_000)
  const t2 = setInterval(() => void hacerCopiaAutomatica(), 60 * 60 * 1000)
  t1.unref()
  t2.unref()
}
