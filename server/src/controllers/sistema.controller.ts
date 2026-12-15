// Backups y nube (solo el dueño, desde Administración)
import type { Request, Response } from 'express'
import * as backupService from '../services/backup.service.js'
import * as nubeService from '../services/nube.service.js'
import { registrarAuditoria } from '../services/auditoria.service.js'

export async function estado(_req: Request, res: Response) {
  const [backups, nube] = await Promise.all([backupService.estadoBackups(), nubeService.estadoNube()])
  res.json({ backups, nube })
}

export async function hacerBackup(req: Request, res: Response) {
  const resultado = await backupService.hacerBackup()
  await registrarAuditoria({ usuarioId: req.usuario!.id, accion: 'backup_manual', detalle: { ok: resultado.ok } })
  res.status(resultado.ok ? 200 : 500).json(resultado.ok ? resultado : { error: resultado.mensaje })
}

export async function sincronizar(_req: Request, res: Response) {
  const resultado = await nubeService.sincronizar()
  res.status(resultado.ok ? 200 : 503).json(resultado.ok ? resultado : { error: resultado.mensaje })
}
