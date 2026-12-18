// Datos del panel del dueño (solo lectura).
import { Router } from 'express'
import * as panel from '../controllers/panel.controller.js'
import { asegurarEsquema } from '../config/esquema.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const panelRoutes = Router()
panelRoutes.use(requiereLogin, soloDueno)

// La tabla de gastos y retiros se crea sola la primera vez (base vieja)
panelRoutes.use((_req, _res, next) => {
  asegurarEsquema().then(() => next(), next)
})

panelRoutes.get('/estado', panel.estado)
panelRoutes.get('/resumen', panel.resumen)
panelRoutes.get('/ventas', panel.ventas)
panelRoutes.get('/mas-vendidos', panel.masVendidos)
panelRoutes.get('/stock-bajo', panel.stockBajo)
panelRoutes.get('/turnos', panel.turnos)
panelRoutes.get('/precios', panel.precios)
panelRoutes.get('/fiados', panel.fiados)
