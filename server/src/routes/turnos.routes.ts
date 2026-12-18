import { Router } from 'express'
import * as turnos from '../controllers/turnos.controller.js'
import { asegurarEsquema } from '../config/esquema.js'
import { requiereLogin } from '../middlewares/auth.js'

export const turnosRoutes = Router()
turnosRoutes.use(requiereLogin)

// La tabla de gastos y retiros se crea sola la primera vez (base vieja)
turnosRoutes.use((_req, _res, next) => {
  asegurarEsquema().then(() => next(), next)
})

turnosRoutes.get('/actual', turnos.actual)
turnosRoutes.get('/actual/resumen', turnos.resumen)
turnosRoutes.post('/abrir', turnos.abrir)
turnosRoutes.post('/cerrar', turnos.cerrar)
