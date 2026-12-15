import { Router } from 'express'
import * as turnos from '../controllers/turnos.controller.js'
import { requiereLogin } from '../middlewares/auth.js'

export const turnosRoutes = Router()
turnosRoutes.use(requiereLogin)

turnosRoutes.get('/actual', turnos.actual)
turnosRoutes.get('/actual/resumen', turnos.resumen)
turnosRoutes.post('/abrir', turnos.abrir)
turnosRoutes.post('/cerrar', turnos.cerrar)
