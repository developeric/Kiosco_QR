import { Router } from 'express'
import * as backup from '../controllers/backup.controller.js'
import { requiereLogin, soloDueno } from '../middlewares/auth.js'

// La copia de seguridad tiene todo (incluidos los PIN encriptados): solo el dueño
export const backupRoutes = Router()
backupRoutes.use(requiereLogin, soloDueno)

backupRoutes.get('/ultimo', backup.ultimo)
backupRoutes.get('/', backup.descargar)
backupRoutes.post('/ahora', backup.ahora)
