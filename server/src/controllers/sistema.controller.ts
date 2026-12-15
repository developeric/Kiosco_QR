// Backups y nube (solo el dueño, desde Administración)
import type { Request, Response } from 'express'
import { MODO_NUBE } from '../config/modo.js'
import * as backupService from '../services/backup.service.js'
import * as nubeService from '../services/nube.service.js'
import { registrarAuditoria } from '../services/auditoria.service.js'

export async function estado(_req: Request, res: Response) {
  if (MODO_NUBE) {
    // Nada que consultar: no hay backups locales ni copia. Se devuelve el estado "vacío".
    const vacio = { carpeta: '', aGuardar: 0, ultimoOk: null, recientes: [] }
    return void res.json({
      backups: vacio,
      nube: { configurada: false, cadaMinutos: 0, ultimoIntento: null, ultimaExitosa: null },
      modoNube: true,
    })
  }
  const [backups, nube] = await Promise.all([backupService.estadoBackups(), nubeService.estadoNube()])
  res.json({ backups, nube, modoNube: MODO_NUBE })
}

export async function hacerBackup(req: Request, res: Response) {
  if (MODO_NUBE) return void res.status(400).json({ error: 'La base está en Supabase: los backups los hace Supabase.' })
  const resultado = await backupService.hacerBackup()
  await registrarAuditoria({ usuarioId: req.usuario!.id, accion: 'backup_manual', detalle: { ok: resultado.ok } })
  res.status(resultado.ok ? 200 : 500).json(resultado.ok ? resultado : { error: resultado.mensaje })
}

export async function sincronizar(_req: Request, res: Response) {
  if (MODO_NUBE) return void res.status(400).json({ error: 'La base ya está en la nube: no hay nada que copiar.' })
  const resultado = await nubeService.sincronizar()
  res.status(resultado.ok ? 200 : 503).json(resultado.ok ? resultado : { error: resultado.mensaje })
}
