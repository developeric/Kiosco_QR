import { Router } from 'express'
import * as usuarios from '../controllers/usuarios.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

export const usuariosRoutes = Router()
usuariosRoutes.use(requiereLogin, soloDueno) // todo esto es solo para el dueño

usuariosRoutes.get('/', usuarios.listar)
usuariosRoutes.post('/', usuarios.crearEmpleado)
usuariosRoutes.patch('/:id/pin', usuarios.resetearPin)
usuariosRoutes.post('/:id/desbloquear', usuarios.desbloquear)
usuariosRoutes.post('/:id/entrar', usuarios.entrarComo)
usuariosRoutes.delete('/:id', usuarios.darDeBaja)
