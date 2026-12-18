// Arranque local del servidor (npm run dev:api). En Vercel se usa vercel.ts.
// "dotenv/config" va primero: carga el archivo .env ANTES de que cualquier otro archivo
// (por ejemplo, la conexión a la base) use process.env.
import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { app } from './app.js'
import { MODO_LOCAL, pool } from './config/db.js'
import { CARPETA_DATOS } from './config/dbLocal.js'
import { iniciarCopiasAutomaticas } from './services/copiasAutomaticas.js'

const PORT = Number(process.env.PORT) || 3000

// En el kiosco local no hay que escribir ningún .env: la clave para firmar las sesiones se crea sola la primera vez
// y queda guardada junto a los datos.
if (MODO_LOCAL && !process.env.JWT_SECRET) {
  const archivo = path.join(CARPETA_DATOS, 'clave-sesiones.txt')
  if (!existsSync(archivo)) writeFileSync(archivo, randomBytes(48).toString('hex'))
  process.env.JWT_SECRET = readFileSync(archivo, 'utf8').trim()
}

// Sin esto los tokens se firmarían con "undefined": cualquiera podría armarse uno. Mejor no arrancar.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Falta JWT_SECRET en el .env (de al menos 32 caracteres).')
  process.exit(1)
}

// En el kiosco local solo se puede entrar desde esta misma PC (127.0.0.1), no desde otros dispositivos de la red.
const alArrancar = () => {
  console.log(`Kiosco funcionando en http://localhost:${PORT}`)
  iniciarCopiasAutomaticas()
}
const servidor = MODO_LOCAL ? app.listen(PORT, '127.0.0.1', alArrancar) : app.listen(PORT, alArrancar)

// Al cerrar el programa se termina de escribir la base antes de salir (así no queda a medias).
if (MODO_LOCAL) {
  let cerrando = false
  const cerrar = () => {
    if (cerrando) return
    cerrando = true
    console.log('Cerrando el kiosco...')
    servidor.close()
    void pool.end().finally(() => process.exit(0))
  }
  process.on('SIGINT', cerrar)
  process.on('SIGTERM', cerrar)
}
