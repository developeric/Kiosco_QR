import type { Request, Response } from 'express'
import { MODO_LOCAL } from '../config/db.js'
import * as backupService from '../services/backup.service.js'
import { carpetasDeCopias } from '../services/copiasAutomaticas.js'

// GET /api/backup/ultimo -> cuándo se descargó la última copia (null si nunca)
export async function ultimo(_req: Request, res: Response) {
  // En el kiosco local, además, dónde se guardan solas las copias (se muestra en Ajustes)
  res.json({ fecha: await backupService.ultimoBackup(), automaticas: MODO_LOCAL ? carpetasDeCopias() : null })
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
