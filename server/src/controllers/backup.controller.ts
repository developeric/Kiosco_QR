import type { Request, Response } from 'express'
import * as backupService from '../services/backup.service.js'

// GET /api/backup/ultimo -> cuándo se descargó la última copia (null si nunca)
export async function ultimo(_req: Request, res: Response) {
  res.json({ fecha: await backupService.ultimoBackup() })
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
