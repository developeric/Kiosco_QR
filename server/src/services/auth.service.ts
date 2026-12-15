import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { conTransaccion, pool } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { errorNombreRepetido } from '../utils/usuarios.js'
import { registrarAuditoria } from './auditoria.service.js'

// Cada 5 PIN incorrectos el usuario se bloquea, y cada vez por más tiempo:
// 1er bloqueo 30 s, 2do 1 min, 3ro 5 min, 4to en adelante 10 min.
const INTENTOS_POR_BLOQUEO = 5
const SEGUNDOS_BLOQUEO = [30, 60, 300, 600]

export interface DatosUsuario {
  id: number
  nombre: string
  rol: 'dueno' | 'empleado'
}

// Crea el token de sesión. NO tiene vencimiento: la sesión dura hasta que la persona
// toque "Salir". Para poder cortarla igual (cambio de PIN, baja), el token lleva
// "v" = version_sesion; si en la base cambia, el token deja de valer (ver middlewares/auth.ts).
export function crearToken(usuario: DatosUsuario, versionSesion: number) {
  return jwt.sign({ id: usuario.id, nombre: usuario.nombre, rol: usuario.rol, v: versionSesion }, process.env.JWT_SECRET!)
}

// ¿Ya existe el dueño? Si no, la app muestra "Crear dueño".
export async function estado() {
  const { rows } = await pool.query(`SELECT COUNT(*) AS cantidad FROM usuarios WHERE rol = 'dueno' AND activo`)
  return { necesitaDueno: rows[0].cantidad === 0 }
}

// Crea el dueño. Solo funciona UNA vez: después el índice uq_un_solo_dueno lo impide.
export async function crearDueno(nombre: string, pin: string) {
  const pinHash = await bcrypt.hash(pin, 10) // 10 = "costo": cuánto trabajo cuesta calcularlo
  try {
    return await conTransaccion(async (db) => {
      const { rows } = await db.query(
        `INSERT INTO usuarios (nombre, rol, pin_hash) VALUES ($1, 'dueno', $2)
         RETURNING id, nombre, rol, version_sesion`,
        [nombre, pinHash],
      )
      const u = rows[0]
      await registrarAuditoria({ usuarioId: u.id, accion: 'dueno_creado', entidad: 'usuarios', entidadId: u.id }, db)
      return { token: crearToken(u, u.version_sesion), usuario: { id: u.id, nombre: u.nombre, rol: u.rol } }
    })
  } catch (error: any) {
    if (error.code === '23505' && error.constraint === 'uq_un_solo_dueno') throw new ErrorHttp(409, 'El dueño ya fue creado')
    return errorNombreRepetido(error)
  }
}

// Lista para la pantalla de login (nunca el hash del PIN)
export async function listarUsuarios() {
  const { rows } = await pool.query(
    `SELECT id, nombre, rol FROM usuarios WHERE activo ORDER BY rol = 'dueno' DESC, nombre`, // primero el dueño
  )
  return rows
}

export async function login(usuarioId: number, pin: string) {
  // Todo dentro de una transacción con FOR UPDATE: si alguien prueba PINs muy rápido
  // en dos pestañas, los intentos se cuentan bien (uno espera al otro).
  const resultado = await conTransaccion(async (db) => {
    const { rows } = await db.query(
      `SELECT id, nombre, rol, pin_hash, intentos_fallidos, nivel_bloqueo, version_sesion,
              CEIL(EXTRACT(EPOCH FROM (bloqueado_hasta - now()))) AS segundos_bloqueo
       FROM usuarios WHERE id = $1 AND activo FOR UPDATE`,
      [usuarioId],
    )
    const u = rows[0]
    if (!u) return { tipo: 'no_existe' as const }

    // ¿Sigue bloqueado? (los segundos los calcula Postgres, con su propio reloj)
    if (u.segundos_bloqueo > 0) return { tipo: 'bloqueado' as const, segundos: Number(u.segundos_bloqueo) }

    if (await bcrypt.compare(pin, u.pin_hash)) {
      // PIN correcto: se borran los fallos y el nivel de bloqueo
      await db.query('UPDATE usuarios SET intentos_fallidos = 0, nivel_bloqueo = 0, bloqueado_hasta = NULL WHERE id = $1', [u.id])
      return { tipo: 'ok' as const, usuario: { id: u.id, nombre: u.nombre, rol: u.rol } as DatosUsuario, version: u.version_sesion }
    }

    // PIN incorrecto
    const intentos = u.intentos_fallidos + 1
    if (intentos % INTENTOS_POR_BLOQUEO === 0) {
      const nivel = u.nivel_bloqueo + 1
      const segundos = SEGUNDOS_BLOQUEO[Math.min(nivel, SEGUNDOS_BLOQUEO.length) - 1]
      await db.query(
        `UPDATE usuarios SET intentos_fallidos = $1, nivel_bloqueo = $2,
                bloqueado_hasta = now() + make_interval(secs => $3) WHERE id = $4`,
        [intentos, nivel, segundos, u.id],
      )
      await registrarAuditoria({ usuarioId: u.id, accion: 'usuario_bloqueado', entidad: 'usuarios', entidadId: u.id, detalle: { segundos, nivel } }, db)
      return { tipo: 'bloqueado' as const, segundos, recienBloqueado: true }
    }
    await db.query('UPDATE usuarios SET intentos_fallidos = $1 WHERE id = $2', [intentos, u.id])
    return { tipo: 'pin_incorrecto' as const, restantes: INTENTOS_POR_BLOQUEO - (intentos % INTENTOS_POR_BLOQUEO) }
  })

  // Los errores se tiran DESPUÉS de la transacción: si se tiraran adentro, el ROLLBACK
  // borraría el contador de intentos fallidos que acabamos de guardar.
  switch (resultado.tipo) {
    case 'no_existe':
      throw new ErrorHttp(401, 'Usuario o PIN incorrecto')
    case 'bloqueado':
      throw new ErrorHttp(
        429, // 429 = "demasiados intentos"
        resultado.recienBloqueado ? 'Demasiados intentos fallidos. Usuario bloqueado.' : 'Usuario bloqueado por intentos fallidos.',
        { segundos: resultado.segundos },
      )
    case 'pin_incorrecto':
      throw new ErrorHttp(401, `PIN incorrecto. Te quedan ${resultado.restantes} intento(s) antes del bloqueo.`, {
        restantes: resultado.restantes,
      })
    case 'ok':
      return { token: crearToken(resultado.usuario, resultado.version), usuario: resultado.usuario }
  }
}

// Cambiar el PIN propio (pide el actual). Cierra las demás sesiones abiertas y devuelve un token nuevo.
export async function cambiarMiPin(usuarioId: number, pinActual: string, pinNuevo: string) {
  const { rows } = await pool.query('SELECT pin_hash FROM usuarios WHERE id = $1 AND activo', [usuarioId])
  if (!rows[0] || !(await bcrypt.compare(pinActual, rows[0].pin_hash))) throw new ErrorHttp(400, 'El PIN actual no es correcto')
  if (pinActual === pinNuevo) throw new ErrorHttp(400, 'El PIN nuevo tiene que ser distinto al actual')

  const pinHash = await bcrypt.hash(pinNuevo, 10)
  const actualizado = await pool.query(
    `UPDATE usuarios SET pin_hash = $1, version_sesion = version_sesion + 1, intentos_fallidos = 0, nivel_bloqueo = 0, bloqueado_hasta = NULL
     WHERE id = $2 RETURNING id, nombre, rol, version_sesion`,
    [pinHash, usuarioId],
  )
  const u = actualizado.rows[0]
  await registrarAuditoria({ usuarioId, accion: 'pin_cambiado', entidad: 'usuarios', entidadId: usuarioId })
  return { token: crearToken(u, u.version_sesion) }
}
