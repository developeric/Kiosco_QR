// Herramienta de emergencia: si el dueño se olvidó el PIN, se le pone uno nuevo desde la PC.
// Uso (en la raíz del proyecto, con DATABASE_URL en .env):  npm run resetear-pin-dueno -- 1234
// Solo puede hacerlo alguien con acceso a la PC y a la base: por eso no está en la app.
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'

const pin = process.argv[2] // process.argv = lo que se escribió en la terminal; [2] es el primer dato
if (!pin || !/^\d{4,6}$/.test(pin)) {
  console.log('Uso: npm run resetear-pin-dueno -- 1234   (PIN de 4 a 6 números)')
  process.exit(1)
}

const hash = await bcrypt.hash(pin, 10)
const { rows } = await pool.query(
  `UPDATE usuarios SET pin_hash = $1, version_sesion = version_sesion + 1,
          intentos_fallidos = 0, nivel_bloqueo = 0, bloqueado_hasta = NULL
   WHERE rol = 'dueno' AND activo RETURNING nombre`,
  [hash],
)
await pool.query(`INSERT INTO auditoria (accion, detalle) VALUES ('pin_dueno_reseteado_desde_pc', '{}')`)
console.log(rows[0] ? `Listo: el PIN de ${rows[0].nombre} es el nuevo.` : 'No hay dueño creado todavía.')
await pool.end()
