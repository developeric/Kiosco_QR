// Punto de entrada: carga la configuración y prende el servidor.
// "dotenv/config" tiene que ser el PRIMER import: lee el .env antes de que
// cualquier otro archivo (por ejemplo, la conexión a la base) use process.env.
import 'dotenv/config'
import { app } from './app.js'
import { MODO_NUBE } from './config/modo.js'
import { programarBackups } from './services/backup.service.js'
import { marcarComoPrincipal, programarSincronizacion } from './services/nube.service.js'

const PORT = Number(process.env.PORT) || 3000

// Sin esto los tokens se firmarían con "undefined": cualquiera podría armarse uno. Mejor no arrancar.
if (!process.env.JWT_SECRET || (MODO_NUBE && process.env.JWT_SECRET.length < 32)) {
  console.error('Falta JWT_SECRET en el .env (en la nube, de al menos 32 caracteres).')
  process.exit(1)
}

app.listen(PORT, () => {
  console.log(`API del kiosco escuchando en http://localhost:${PORT}`)
  if (MODO_NUBE) {
    // La base ya está en la nube: no hay backups con pg_dump ni copia que hacer.
    console.log('Modo nube: la base es Supabase (sin backups locales ni copia).')
    marcarComoPrincipal()
    return
  }
  // Tareas automáticas: backup diario en esta PC y copia a la nube (si está configurada)
  programarBackups()
  programarSincronizacion()
})
