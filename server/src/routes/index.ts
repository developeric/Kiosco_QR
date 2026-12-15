// Junta todas las rutas de la API. En app.ts se montan bajo "/api".
import { Router } from 'express'
import { authRoutes } from './auth.routes.js'
import { productosRoutes } from './productos.routes.js'
import { categoriasRoutes } from './categorias.routes.js'
import { turnosRoutes } from './turnos.routes.js'
import { ventasRoutes } from './ventas.routes.js'
import { reportesRoutes } from './reportes.routes.js'

export const rutas = Router()

rutas.use('/auth', authRoutes)
rutas.use('/productos', productosRoutes)
rutas.use('/categorias', categoriasRoutes)
rutas.use('/turnos', turnosRoutes)
rutas.use('/ventas', ventasRoutes)
rutas.use('/reportes', reportesRoutes)
