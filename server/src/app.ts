// Arma la aplicación de Express (middlewares + rutas) SIN prenderla.
// Separar "app" de "index" permite, más adelante, testear la API sin abrir un puerto.
import express from 'express'
import cors from 'cors'
import { rutas } from './routes/index.js'
import { manejarErrores } from './middlewares/errores.js'

export const app = express()

// CORS: qué páginas pueden hablarle a la API. En tu PC alcanza con permitir todo; en internet
// se limita a las direcciones de CORS_ORIGIN (separadas por coma), ej.: https://kiosco-caja.vercel.app
const origenes = process.env.CORS_ORIGIN?.split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean)
app.use(cors(origenes?.length ? { origin: origenes } : undefined))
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
