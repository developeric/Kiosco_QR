// Junta todas las rutas de la API. En app.ts se montan bajo "/api".
import { Router } from 'express'
import { authRoutes } from './auth.routes.js'
import { usuariosRoutes } from './usuarios.routes.js'
import { productosRoutes } from './productos.routes.js'
import { categoriasRoutes } from './categorias.routes.js'
import { clientesRoutes } from './clientes.routes.js'
import { panelRoutes } from './panel.routes.js'
import { turnosRoutes } from './turnos.routes.js'
import { ventasRoutes } from './ventas.routes.js'
import { reportesRoutes } from './reportes.routes.js'
import { configRoutes } from './config.routes.js'
import { backupRoutes } from './backup.routes.js'
import { cajaRoutes } from './caja.routes.js'
import { sincronizacionRoutes } from './sincronizacion.routes.js'

export const rutas = Router()

rutas.use('/auth', authRoutes)
rutas.use('/usuarios', usuariosRoutes)
rutas.use('/productos', productosRoutes)
rutas.use('/categorias', categoriasRoutes)
rutas.use('/clientes', clientesRoutes)
rutas.use('/panel', panelRoutes)
rutas.use('/turnos', turnosRoutes)
rutas.use('/caja', cajaRoutes)
rutas.use('/backup', backupRoutes)
rutas.use('/ventas', ventasRoutes)
rutas.use('/reportes', reportesRoutes)
rutas.use('/config', configRoutes)
rutas.use('/sincronizar', sincronizacionRoutes)
