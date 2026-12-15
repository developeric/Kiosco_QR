// Las routes solo dicen "qué URL va a qué controller" y qué middlewares pasan antes.
import { Router } from 'express'
import * as auth from '../controllers/auth.controller.js'
import { requiereLogin } from '../middlewares/auth.js'

export const authRoutes = Router()

authRoutes.get('/estado', auth.estado) //              ¿hay que crear el dueño?
authRoutes.post('/crear-dueno', auth.crearDueno) //    solo funciona una vez
authRoutes.get('/usuarios', auth.listarUsuarios) //    lista para el login
authRoutes.post('/login', auth.login)
authRoutes.patch('/mi-pin', requiereLogin, auth.cambiarMiPin)
