import type { Request, Response } from 'express'
import * as configService from '../services/config.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

const PREFIJO_PNG = 'data:image/png;base64,'
const MAX_LOGO = 400_000 // caracteres: el navegador lo achica a 256x256, normalmente pesa menos de 100 KB

export async function obtener(_req: Request, res: Response) {
  res.json(await configService.obtenerConfig())
}

export async function guardar(req: Request, res: Response) {
  const nombre = String(req.body.nombre ?? '').trim()
  if (!nombre) throw new ErrorHttp(400, 'El nombre del kiosco es obligatorio')
  if (nombre.length > 40) throw new ErrorHttp(400, 'El nombre puede tener hasta 40 caracteres')

  const logo = req.body.logo ?? null
  if (logo !== null) {
    if (typeof logo !== 'string' || !logo.startsWith(PREFIJO_PNG) || !/^[A-Za-z0-9+/=]+$/.test(logo.slice(PREFIJO_PNG.length))) {
      throw new ErrorHttp(400, 'El logo tiene que ser una imagen PNG')
    }
    if (logo.length > MAX_LOGO) throw new ErrorHttp(400, 'La imagen es demasiado pesada')
  }
  res.json(await configService.guardarConfig(req.usuario!.id, nombre, logo))
}

// Manifest de la app instalada: lleva el nombre de ESTE kiosco. Es público (el navegador lo pide sin sesión).
export async function manifest(_req: Request, res: Response) {
  const { nombre } = await configService.obtenerConfig()
  res.type('application/manifest+json').json({
    name: nombre,
    short_name: nombre.length > 12 ? nombre.slice(0, 12) : nombre,
    description: 'Ventas, inventario, caja y panel de tu kiosco',
    lang: 'es-AR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f1f5f9',
    theme_color: '#1d4ed8',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  })
}
