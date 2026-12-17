import express, { Router } from 'express'
import * as productos from '../controllers/productos.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'
import { asegurarEsquema } from '../config/esquema.js'

export const productosRoutes = Router()
productosRoutes.use(requiereLogin) // todas estas rutas necesitan sesión iniciada
// Las columnas del envase retornable se crean solas la primera vez (base vieja)
productosRoutes.use((_req, _res, next) => {
  asegurarEsquema().then(() => next(), next)
})

// Cualquier usuario logueado (lo necesita la pantalla de venta)
productosRoutes.get('/', productos.listar)
productosRoutes.get('/codigo/:codigo', productos.buscarPorCodigo)

// Inventario: solo el dueño
productosRoutes.get('/exportar', soloDueno, productos.exportarExcel)
productosRoutes.post('/aumento', soloDueno, productos.aumentarPrecios)
// express.raw recibe el archivo "crudo" (bytes) en vez de JSON. Límite: 5 MB.
productosRoutes.post(
  '/importar',
  soloDueno,
  express.raw({ type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', limit: '5mb' }),
  productos.importarExcel,
)
productosRoutes.post('/', soloDueno, productos.crear)
productosRoutes.put('/:id', soloDueno, productos.editar)
productosRoutes.patch('/:id/precios', soloDueno, productos.cambiarPrecios)
productosRoutes.post('/:id/stock', soloDueno, productos.moverStock)
productosRoutes.delete('/:id', soloDueno, productos.desactivar)
