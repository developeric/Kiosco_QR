// Arma la aplicación de Express (middlewares + rutas) SIN prenderla.
// Separar "app" de "index" permite, más adelante, testear la API sin abrir un puerto.
import express from 'express'
import cors from 'cors'
import { rutas } from './routes/index.js'
import { manejarErrores } from './middlewares/errores.js'

export const app = express()

app.use(cors()) // permite que el frontend (puerto 5173) le hable a la API (puerto 3000)
app.use(express.json()) // convierte el body JSON en req.body

// Página de inicio: si alguien abre http://localhost:3000 sin ruta, le mostramos por dónde seguir.
app.get('/', (_req, res) => {
  res.json({ mensaje: 'API del kiosco funcionando', probar: ['/api/salud', '/api/auth/usuarios'] })
})

app.get('/api/salud', (_req, res) => {
  res.json({ ok: true })
})

// Todas las rutas de la API cuelgan de /api (ver routes/index.ts)
app.use('/api', rutas)

// Siempre al final: atrapa los errores de todas las rutas de arriba.
app.use(manejarErrores)
