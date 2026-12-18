import { Router } from 'express'
import * as caja from '../controllers/caja.controller.js'
import { requiereLogin } from '../middlewares/auth.js'

// Gastos y retiros de efectivo del turno: los usan el dueño y los empleados
export const cajaRoutes = Router()
cajaRoutes.use(requiereLogin)

cajaRoutes.get('/movimientos', caja.listar)
cajaRoutes.post('/movimientos', caja.registrar)
cajaRoutes.post('/movimientos/:id/anular', caja.anular)
