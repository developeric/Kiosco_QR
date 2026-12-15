import { Router } from 'express'
import * as ventas from '../controllers/ventas.controller.js'
import { requiereLogin } from '../middlewares/auth.js'

export const ventasRoutes = Router()
ventasRoutes.use(requiereLogin)

ventasRoutes.post('/', ventas.crear)
ventasRoutes.get('/', ventas.listar)
// Anular: dueño y empleados (los empleados, solo ventas del turno actual; lo controla el service)
ventasRoutes.post('/:id/anular', ventas.anular)
