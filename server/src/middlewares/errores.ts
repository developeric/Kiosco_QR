// Manejador general de errores. Express 5 manda acá cualquier error que se tire
// en un controller o service (también los de funciones async).
// Se reconoce porque recibe 4 parámetros: el primero es el error.
import type { NextFunction, Request, Response } from 'express'
import { ErrorHttp } from '../utils/ErrorHttp.js'

export function manejarErrores(error: Error, req: Request, res: Response, _next: NextFunction) {
  // Errores "esperados" (datos inválidos, no encontrado, etc.): devolvemos su código y mensaje.
  // instanceof pregunta si el error fue creado con la clase ErrorHttp.
  if (error instanceof ErrorHttp) {
    // "...error.datos" agrega los datos extra (si hay) al JSON: { error, segundos: 30 }
    return res.status(error.status).json({ error: error.message, ...error.datos })
  }

  // Errores que tira Express al leer el body: archivo muy grande o JSON mal escrito.
  // "as any" porque estas propiedades no están en el tipo Error estándar.
  const { type } = error as any
  if (type === 'entity.too.large') return res.status(413).json({ error: 'El archivo es demasiado grande (máximo 5 MB)' })
  if (type === 'entity.parse.failed') return res.status(400).json({ error: 'Los datos enviados no son un JSON válido' })

  // Errores inesperados (se cayó la base, un bug...): los mostramos en la terminal
  // y al cliente le mandamos un mensaje genérico, sin detalles internos.
  // Se anota qué pedido falló y el código del error (por ejemplo ECONNRESET o 57P01) para poder encontrar la causa en los logs.
  console.error(`[500] ${req.method} ${req.originalUrl} · código: ${(error as { code?: string }).code ?? '—'} ·`, error)
  // Al dueño (ya autenticado) se le muestra además el detalle técnico: sirve para encontrar la causa sin abrir los logs.
  // A empleados o a quien no inició sesión no se le muestra nada interno.
  const detalle = req.usuario?.rol === 'dueno' ? { detalle: error.message, codigo: (error as { code?: string }).code ?? null } : {}
  res.status(500).json({ error: 'Error interno del servidor', ...detalle })
}
