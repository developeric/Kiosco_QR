// Copias de seguridad AUTOMÁTICAS del kiosco local: una por HORA, en dos carpetas dentro de cada ubicación:
//     ultima/       la copia más reciente
//     anteultima/   la anterior a esa
// Cada vez que se hace una nueva, la "ultima" pasa a "anteultima" (y la que estaba ahí se borra). Así, aunque la última
// salga mal, queda la anterior. Ubicaciones: datos\copias y, si se configuró (copias-extra.txt), por ejemplo un pendrive.
// Si el contenido no cambió desde la copia anterior (no se vendió ni se tocó nada), no se hace otra: así las dos carpetas
// no terminan siendo la misma foto. También se hace una al cerrar cada turno, o cuando el dueño toca "Hacer copia ahora".
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { MODO_LOCAL, pool } from '../config/db.js'
import { CARPETA_DATOS } from '../config/dbLocal.js'
import { armarCopia } from './backup.service.js'

const PREFIJO = 'kiosco-copia-'
const CADA_MINUTOS = Number(process.env.COPIAS_CADA_MINUTOS) || 60
// Copias muy seguidas (ej. dos cierres de turno) no empujan a la anterior: con una por hora, 30 minutos
const MINIMO_PARA_ROTAR_MS = (Math.min(30, CADA_MINUTOS / 2)) * 60 * 1000

export const carpetasDeCopias = (): string[] =>
  [process.env.COPIAS_DIR || path.join(CARPETA_DATOS, 'copias'), process.env.COPIAS_EXTRA_DIR || ''].filter(Boolean).map((c) => path.resolve(c))

const archivosDe = (carpeta: string) => (existsSync(carpeta) ? readdirSync(carpeta).filter((a) => a.startsWith(PREFIJO) && a.endsWith('.json.gz')) : [])

// Para mostrar en Ajustes: cuándo se hizo la última y la anteúltima de cada ubicación
export function estadoDeCopias() {
  const fechaDe = (carpeta: string): string | null => {
    const a = archivosDe(carpeta).sort().at(-1)
    return a ? statSync(path.join(carpeta, a)).mtime.toISOString() : null
  }
  return carpetasDeCopias().map((c) => ({ carpeta: c, ultima: fechaDe(path.join(c, 'ultima')), anteultima: fechaDe(path.join(c, 'anteultima')) }))
}

function guardarEn(base: string, nombre: string, archivo: Buffer, rotar: boolean) {
  const ultima = path.join(base, 'ultima')
  const anteultima = path.join(base, 'anteultima')
  mkdirSync(ultima, { recursive: true })
  mkdirSync(anteultima, { recursive: true })
  // 1) Primero se escribe la nueva en un archivo temporal: si el disco falla acá, no se perdió ninguna de las anteriores
  const temporal = path.join(ultima, nombre + '.tmp')
  writeFileSync(temporal, archivo)
  const actuales = archivosDe(ultima)
  const reciente = actuales.length > 0 && Date.now() - statSync(path.join(ultima, actuales.sort().at(-1)!)).mtimeMs < MINIMO_PARA_ROTAR_MS
  if (rotar && actuales.length > 0 && !reciente) {
    // 2) La "ultima" pasa a ser la "anteultima"
    for (const a of archivosDe(anteultima)) rmSync(path.join(anteultima, a))
    for (const a of actuales) renameSync(path.join(ultima, a), path.join(anteultima, a))
  } else {
    // Muy seguida (o primera vez): la nueva reemplaza a la última y la anteúltima no se toca
    for (const a of actuales) rmSync(path.join(ultima, a))
  }
  renameSync(temporal, path.join(ultima, nombre))
}

let haciendo = false
let huellaAnterior: string | null = null

// forzar = true: se hace aunque no haya cambiado nada (botón "Hacer copia ahora", cierre de turno).
// Devuelve en cuántas ubicaciones se guardó (0 = no hizo falta o falló).
export async function hacerCopiaAutomatica(forzar = false): Promise<number> {
  if (haciendo) return 0
  haciendo = true
  try {
    const { archivo, tablas, huella } = await armarCopia()
    if (!forzar && huella === huellaAnterior) return 0 // no cambió nada desde la copia anterior
    const ahora = new Date().toLocaleString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).slice(0, 16).replace(' ', '_').replace(':', '-')
    const nombre = `${PREFIJO}${ahora}.json.gz`
    let guardadas = 0
    for (const carpeta of carpetasDeCopias()) {
      try {
        guardarEn(carpeta, nombre, archivo, true)
        guardadas++
      } catch (error) {
        console.error(`No se pudo guardar la copia en ${carpeta}:`, (error as Error).message)
      }
    }
    if (guardadas > 0) {
      huellaAnterior = huella
      await pool.query(`INSERT INTO backups (archivo, bytes, ok, mensaje) VALUES ($1, $2, TRUE, $3)`, [nombre, archivo.length, `automática, ${tablas} tablas`])
      console.log(`Copia de seguridad guardada (${guardadas} ${guardadas === 1 ? 'ubicación' : 'ubicaciones'}).`)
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
  const t2 = setInterval(() => void hacerCopiaAutomatica(), CADA_MINUTOS * 60 * 1000)
  t1.unref()
  t2.unref()
}
