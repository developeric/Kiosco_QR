import { Router } from 'express'
import * as config from '../controllers/config.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const configRoutes = Router()

// Leer es público: la pantalla de entrada necesita el nombre y el logo antes de que alguien inicie sesión.
configRoutes.get('/', config.obtener)
configRoutes.get('/manifest.webmanifest', config.manifest)
// El número de WhatsApp no es público: hace falta haber iniciado sesión
configRoutes.get('/whatsapp', requiereLogin, config.obtenerWhatsapp)
configRoutes.put('/', requiereLogin, soloDueno, config.guardar)
// Pasos del asistente de primer uso que quedaron para después (solo el dueño los ve)
configRoutes.get('/pendientes', requiereLogin, soloDueno, config.pendientes)
configRoutes.post('/pendientes/descartar', requiereLogin, soloDueno, config.descartarPendiente)
