// Datos del panel del dueño (solo lectura).
import { Router } from 'express'
import * as panel from '../controllers/panel.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const panelRoutes = Router()
panelRoutes.use(requiereLogin, soloDueno)

panelRoutes.get('/estado', panel.estado)
panelRoutes.get('/resumen', panel.resumen)
panelRoutes.get('/ventas', panel.ventas)
panelRoutes.get('/mas-vendidos', panel.masVendidos)
panelRoutes.get('/stock-bajo', panel.stockBajo)
panelRoutes.get('/turnos', panel.turnos)
panelRoutes.get('/fiados', panel.fiados)
