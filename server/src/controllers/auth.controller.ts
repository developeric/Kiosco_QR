// Los controllers leen la petición (req), validan los datos, llaman al service
// y mandan la respuesta (res). No tienen SQL: eso vive en los services.
import type { Request, Response } from 'express'
import * as authService from '../services/auth.service.js' // "* as" trae todas las funciones juntas
import * as categoriasService from '../services/categorias.service.js'
import * as configService from '../services/config.service.js'
import { validarLogo, validarNombreKiosco, validarWhatsapp } from './config.controller.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerId } from '../utils/numeros.js'
import { validarNombreUsuario, validarPin } from '../utils/usuarios.js'

export async function estado(_req: Request, res: Response) {
  res.json(await authService.estado())
}

const MAX_CATEGORIAS = 20

// Nombres de categorías que manda el asistente: sin repetir (sin importar mayúsculas), de 1 a 50 letras, hasta 20.
function validarCategoriasIniciales(entrada: unknown): string[] {
  if (entrada === undefined || entrada === null) return []
  if (!Array.isArray(entrada)) throw new ErrorHttp(400, 'Las categorías no son válidas')
  if (entrada.length > MAX_CATEGORIAS) throw new ErrorHttp(400, `Como máximo ${MAX_CATEGORIAS} categorías`)
  const vistas = new Set<string>()
  const nombres: string[] = []
  for (const x of entrada) {
    const nombre = String(x ?? '').trim()
    if (!nombre || nombre.length > 50) throw new ErrorHttp(400, 'Cada categoría tiene que tener de 1 a 50 caracteres')
    if (vistas.has(nombre.toLowerCase())) continue
    vistas.add(nombre.toLowerCase())
    nombres.push(nombre)
  }
  return nombres
}

export async function crearDueno(req: Request, res: Response) {
  const nombre = validarNombreUsuario(req.body.nombre)
  const pin = validarPin(req.body.pin)

  // Asistente de primer uso: opcionalmente trae los datos del local, las categorías y qué pasos se omitieron.
  // Se valida TODO antes de crear nada.
  const omitidos = Array.isArray(req.body.omitidos) ? req.body.omitidos.filter(configService.esPasoOmitible) : []
  const categorias = validarCategoriasIniciales(req.body.categorias)
  const kiosco = req.body.kiosco
  const datos =
    kiosco && typeof kiosco === 'object'
      ? {
          // Si se omitió el nombre del local queda uno genérico ("Mi kiosco") hasta que lo complete
          nombre: omitidos.includes('local') && !String(kiosco.nombre ?? '').trim() ? configService.NOMBRE_POR_DEFECTO : validarNombreKiosco(kiosco.nombre),
          logo: validarLogo(kiosco.logo),
          whatsapp: validarWhatsapp(kiosco.whatsapp),
        }
      : null

  const sesion = await authService.crearDueno(nombre, pin)
  if (datos) await configService.guardarConfig(sesion.usuario.id, datos.nombre, datos.logo, datos.whatsapp)
  for (const categoria of categorias) await categoriasService.crearCategoria(categoria)
  await configService.marcarPendientes(omitidos) // los que ya estén hechos se descartan solos al consultarlos
  res.status(201).json(sesion)
}

export async function listarUsuarios(_req: Request, res: Response) {
  res.json(await authService.listarUsuarios())
}

export async function login(req: Request, res: Response) {
  const usuarioId = leerId(req.body.usuarioId)
  if (!usuarioId || !req.body.pin) throw new ErrorHttp(400, 'Faltan usuario o PIN')
  res.json(await authService.login(usuarioId, String(req.body.pin)))
}

export async function cambiarMiPin(req: Request, res: Response) {
  const pinActual = String(req.body.pinActual ?? '')
  const pinNuevo = validarPin(req.body.pinNuevo, 'El PIN nuevo')
  res.json(await authService.cambiarMiPin(req.usuario!.id, pinActual, pinNuevo))
}
