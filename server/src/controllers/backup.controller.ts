import type { Request, Response } from 'express'
import { MODO_LOCAL } from '../config/db.js'
import * as backupService from '../services/backup.service.js'
import { estadoDeCopias, hacerCopiaAutomatica } from '../services/copiasAutomaticas.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

// GET /api/backup/ultimo -> cuándo se descargó la última copia (null si nunca)
export async function ultimo(_req: Request, res: Response) {
  // En el kiosco local, además, dónde se guardan solas las copias (se muestra en Ajustes)
  res.json({ fecha: await backupService.ultimoBackup(), automaticas: MODO_LOCAL ? estadoDeCopias() : null })
}

// GET /api/backup -> descarga todo lo que hay en la base (solo el dueño)
export async function descargar(req: Request, res: Response) {
  const archivo = await backupService.generarBackup(req.usuario!.id)
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }) // 2026-12-15
  res.setHeader('Content-Type', 'application/gzip')
  res.setHeader('Content-Disposition', `attachment; filename="kiosco-backup-${fecha}.json.gz"`)
  res.setHeader('Cache-Control', 'no-store')
  res.send(archivo)
}

// POST /api/backup/ahora -> hace una copia automática ahora mismo (solo en el kiosco local)
export async function ahora(_req: Request, res: Response) {
  if (!MODO_LOCAL) throw new ErrorHttp(400, 'Esta instalación no guarda copias en la PC: usá "Descargar copia"')
  const guardadas = await hacerCopiaAutomatica(true)
  if (guardadas === 0) throw new ErrorHttp(500, 'No se pudo guardar la copia. Revisá que las carpetas de copias existan y tengan lugar.')
  res.json({ ok: true, automaticas: estadoDeCopias(), fecha: await backupService.ultimoBackup() })
}
