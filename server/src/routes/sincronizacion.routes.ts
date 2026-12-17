import { Router } from 'express'
import * as sincronizacion from '../controllers/sincronizacion.controller.js'
import { requiereLogin } from '../middlewares/auth.js'

export const sincronizacionRoutes = Router()
sincronizacionRoutes.use(requiereLogin)
sincronizacionRoutes.post('/', sincronizacion.aplicar)
