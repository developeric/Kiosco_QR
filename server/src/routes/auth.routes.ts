// Las routes solo dicen "qué URL va a qué controller" y qué middlewares pasan antes.
import { Router } from 'express'
import * as auth from '../controllers/auth.controller.js'

export const authRoutes = Router()

authRoutes.get('/usuarios', auth.listarUsuarios) // GET  /api/auth/usuarios
authRoutes.post('/login', auth.login) //             POST /api/auth/login
