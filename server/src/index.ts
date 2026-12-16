// Arranque local del servidor (npm run dev:api). En Vercel se usa vercel.ts.
// "dotenv/config" va primero: carga el archivo .env ANTES de que cualquier otro archivo
// (por ejemplo, la conexión a la base) use process.env.
import 'dotenv/config'
import { app } from './app.js'

const PORT = Number(process.env.PORT) || 3000

// Sin esto los tokens se firmarían con "undefined": cualquiera podría armarse uno. Mejor no arrancar.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Falta JWT_SECRET en el .env (de al menos 32 caracteres).')
  process.exit(1)
}

app.listen(PORT, () => {
  console.log(`API del kiosco escuchando en http://localhost:${PORT}`)
})
