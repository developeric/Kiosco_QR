import type { Request, Response } from 'express'
import * as configService from '../services/config.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

const PREFIJO_PNG = 'data:image/png;base64,'
const MAX_LOGO = 400_000 // caracteres: el navegador lo achica a 256x256, normalmente pesa menos de 100 KB

export async function obtener(_req: Request, res: Response) {
  res.json(await configService.obtenerConfig())
}

// Número de WhatsApp (solo con sesión iniciada): lo usan el dueño y los empleados para mandar el resumen.
export async function obtenerWhatsapp(_req: Request, res: Response) {
  res.json({ whatsapp: await configService.obtenerWhatsapp() })
}

// Deja solo los dígitos y lo lleva a formato internacional de Argentina (celular): 11 2345-6789 -> 5491123456789.
// Devuelve null si está vacío, o undefined si no se entiende.
export function normalizarWhatsapp(entrada: unknown): string | null | undefined {
  const texto = String(entrada ?? '').trim()
  if (texto === '') return null
  let d = texto.replace(/\D/g, '').replace(/^00/, '')
  if (d.startsWith('54')) {
    if (d.length === 12) d = '549' + d.slice(2) // 54 + 10 dígitos: falta el 9 de los celulares
    return d.length === 13 && d.startsWith('549') ? d : undefined
  }
  d = d.replace(/^0/, '') // el 0 del código de área
  return d.length === 10 ? '549' + d : undefined
}

// Las tres validaciones se comparten con el asistente de primer uso (auth.controller)
export function validarNombreKiosco(entrada: unknown): string {
  const nombre = String(entrada ?? '').trim()
  if (!nombre) throw new ErrorHttp(400, 'El nombre del kiosco es obligatorio')
  if (nombre.length > 40) throw new ErrorHttp(400, 'El nombre puede tener hasta 40 caracteres')
  return nombre
}

export function validarLogo(entrada: unknown): string | null {
  const logo = entrada ?? null
  if (logo !== null) {
    if (typeof logo !== 'string' || !logo.startsWith(PREFIJO_PNG) || !/^[A-Za-z0-9+/=]+$/.test(logo.slice(PREFIJO_PNG.length))) {
      throw new ErrorHttp(400, 'El logo tiene que ser una imagen PNG')
    }
    if (logo.length > MAX_LOGO) throw new ErrorHttp(400, 'La imagen es demasiado pesada')
  }
  return logo
}

// null = vacío (sin número)
export function validarWhatsapp(entrada: unknown): string | null {
  const whatsapp = normalizarWhatsapp(entrada)
  if (whatsapp === undefined) throw new ErrorHttp(400, 'El número de WhatsApp no es válido. Escribilo con código de área, sin 0 ni 15 (ej: 11 2345 6789)')
  return whatsapp
}

export async function pendientes(_req: Request, res: Response) {
  res.json({ pendientes: await configService.obtenerPendientes() })
}

export async function descartarPendiente(req: Request, res: Response) {
  if (!configService.esPasoOmitible(req.body.clave)) throw new ErrorHttp(400, 'Ese paso no existe')
  await configService.descartarPendiente(req.body.clave)
  res.json({ pendientes: await configService.obtenerPendientes() })
}

export async function guardar(req: Request, res: Response) {
  const nombre = validarNombreKiosco(req.body.nombre)
  const logo = validarLogo(req.body.logo)
  // El número es opcional en el pedido: si no viene, no se toca
  const whatsapp = req.body.whatsapp === undefined ? undefined : validarWhatsapp(req.body.whatsapp)
  res.json(await configService.guardarConfig(req.usuario!.id, nombre, logo, whatsapp))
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
