// Arma la aplicación de Express (middlewares + rutas) SIN prenderla.
// Separar "app" de "index" permite, más adelante, testear la API sin abrir un puerto.
import express from 'express'
import { rutas } from './routes/index.js'
import { manejarErrores } from './middlewares/errores.js'

export const app = express()

// La API y la web viven en el mismo dominio (Vercel): no hace falta CORS.
app.use(express.json()) // convierte el body JSON en req.body

// Página de inicio: si alguien abre http://localhost:3000 sin ruta, le mostramos por dónde seguir.
app.get('/', (_req, res) => {
  res.json({ mensaje: 'API del kiosco funcionando', probar: ['/api/salud', '/api/auth/usuarios'] })
})

app.get('/api/salud', (_req, res) => {
  res.json({ ok: true })
})

// TEMPORAL (diagnóstico): prueba la conexión a la base y muestra el error con datos sensibles enmascarados. SE BORRA ENSEGUIDA.
app.get('/api/diag-db', async (_req, res) => {
  const { pool } = await import('./config/db.js')
  const t = Date.now()
  try {
    const r = await pool.query('select count(*)::int as n from usuarios')
    res.json({ ok: true, ms: Date.now() - t, usuarios: r.rows[0].n, pool: { total: pool.totalCount, libres: pool.idleCount, esperando: pool.waitingCount } })
  } catch (e) {
    const err = e as Error & { code?: string }
    const limpio = String(err.message).replace(/postgres\.[a-z0-9]+/gi, 'postgres.***').replace(/[a-z0-9.-]+\.supabase\.com/gi, '***.supabase.com')
    res.status(500).json({ ok: false, ms: Date.now() - t, codigo: err.code ?? null, mensaje: limpio, pool: { total: pool.totalCount, libres: pool.idleCount, esperando: pool.waitingCount } })
  }
})

// Todas las rutas de la API cuelgan de /api (ver routes/index.ts)
app.use('/api', rutas)

// Siempre al final: atrapa los errores de todas las rutas de arriba.
app.use(manejarErrores)
