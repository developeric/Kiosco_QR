import { Router } from 'express'
import * as categorias from '../controllers/categorias.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const categoriasRoutes = Router()
categoriasRoutes.use(requiereLogin)

categoriasRoutes.get('/', categorias.listar)
categoriasRoutes.post('/', soloDueno, categorias.crear)
