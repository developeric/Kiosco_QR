import { Router } from 'express'
import * as config from '../controllers/config.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const configRoutes = Router()

// Leer es público: la pantalla de entrada necesita el nombre y el logo antes de que alguien inicie sesión.
configRoutes.get('/', config.obtener)
configRoutes.get('/manifest.webmanifest', config.manifest)
configRoutes.put('/', requiereLogin, soloDueno, config.guardar)
