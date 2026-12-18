// Arma la aplicación de Express (middlewares + rutas) SIN prenderla.
// Separar "app" de "index" permite, más adelante, testear la API sin abrir un puerto.
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { MODO_LOCAL } from './config/db.js'
import { rutas } from './routes/index.js'
import { manejarErrores } from './middlewares/errores.js'

export const app = express()

// La API y la web viven en el mismo dominio (Vercel): no hace falta CORS.
app.use(express.json({ limit: '1mb' })) // convierte el body JSON en req.body (1 MB: alcanza para el logo del kiosco)

// En el kiosco local, este mismo servidor entrega también la web (la carpeta "dist" que arma "npm run build").
// En Vercel no: ahí la web la sirve Vercel.
const carpetaWeb = fileURLToPath(new URL('../../dist', import.meta.url))
const sirveLaWeb = MODO_LOCAL && existsSync(path.join(carpetaWeb, 'index.html'))
if (sirveLaWeb) {
  // El service worker y el index no se guardan en el caché del navegador: así una versión nueva se ve al instante
  app.use(express.static(carpetaWeb, { setHeaders: (res, archivo) => { if (/(sw\.js|index\.html)$/.test(archivo)) res.setHeader('Cache-Control', 'no-cache') } }))
} else {
  // Página de inicio: si alguien abre http://localhost:3000 sin ruta, le mostramos por dónde seguir.
  app.get('/', (_req, res) => {
    res.json({ mensaje: 'API del kiosco funcionando', probar: ['/api/salud', '/api/auth/usuarios'] })
  })
}

app.get('/api/salud', (_req, res) => {
  res.json({ ok: true })
})

// Todas las rutas de la API cuelgan de /api (ver routes/index.ts)
app.use('/api', rutas)

// Cualquier otra dirección de la web (/caja, /panel...) abre la misma página: de ahí sigue la app.
if (sirveLaWeb) {
  app.get(/^\/(?!api\/)(?!.*\.[a-z0-9]+$).*/i, (_req, res) => res.sendFile(path.join(carpetaWeb, 'index.html')))
}

// Siempre al final: atrapa los errores de todas las rutas de arriba.
app.use(manejarErrores)
