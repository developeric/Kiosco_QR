import { Router } from 'express'
import * as reportes from '../controllers/reportes.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const reportesRoutes = Router()
// Se pueden encadenar middlewares: primero login, después que sea dueño.
reportesRoutes.use(requiereLogin, soloDueno)

reportesRoutes.get('/ventas-por-dia', reportes.ventasPorDia)
reportesRoutes.get('/mas-vendidos', reportes.masVendidos)
reportesRoutes.get('/stock-bajo', reportes.stockBajo)
reportesRoutes.get('/auditoria', reportes.auditoria)
reportesRoutes.get('/turnos', reportes.turnos)
