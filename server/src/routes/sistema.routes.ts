import { Router } from 'express'
import * as sistema from '../controllers/sistema.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const sistemaRoutes = Router()
sistemaRoutes.use(requiereLogin, soloDueno)

sistemaRoutes.get('/estado', sistema.estado)
sistemaRoutes.post('/backup', sistema.hacerBackup)
sistemaRoutes.post('/sincronizar', sistema.sincronizar)
