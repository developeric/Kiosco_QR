import type { Request, Response } from 'express'
import { aplicarOperacion } from '../services/sincronizacion.service.js'

export async function aplicar(req: Request, res: Response) {
  res.json(await aplicarOperacion(req.usuario!, req.body))
}
