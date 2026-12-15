import { Router } from 'express'
import * as ventas from '../controllers/ventas.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const ventasRoutes = Router()
ventasRoutes.use(requiereLogin)

ventasRoutes.post('/', ventas.crear)
ventasRoutes.get('/', ventas.listar)
ventasRoutes.post('/:id/anular', soloDueno, ventas.anular)
