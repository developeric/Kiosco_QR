import { Router } from 'express'
import * as clientes from '../controllers/clientes.controller.js'
import { requiereLogin } from '../middlewares/auth.js'

// Fiados: los usan el dueño y los empleados (anotar, cobrar)
export const clientesRoutes = Router()
clientesRoutes.use(requiereLogin)

clientesRoutes.get('/', clientes.listar)
clientesRoutes.post('/', clientes.crear)
clientesRoutes.get('/:id/movimientos', clientes.movimientos)
clientesRoutes.post('/:id/pagos', clientes.registrarPago)
