// Punto de entrada: carga la configuración y prende el servidor.
// "dotenv/config" tiene que ser el PRIMER import: lee el .env antes de que
// cualquier otro archivo (por ejemplo, la conexión a la base) use process.env.
import 'dotenv/config'
import { app } from './app.js'
import { programarBackups } from './services/backup.service.js'
import { programarSincronizacion } from './services/nube.service.js'

const PORT = Number(process.env.PORT) || 3000

app.listen(PORT, () => {
  console.log(`API del kiosco escuchando en http://localhost:${PORT}`)
  // Tareas automáticas: backup diario en esta PC y copia a la nube (si está configurada)
  programarBackups()
  programarSincronizacion()
})
