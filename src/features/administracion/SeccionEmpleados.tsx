// Empleados: crear, resetear PIN, entrar como, desbloquear y dar de baja.
import { useEffect, useState } from 'react'
import { LuCrown, LuKeyRound, LuLockOpen, LuLogIn, LuUserPlus, LuUserRound, LuUserX } from 'react-icons/lu'
import * as usuariosApi from '../../api/usuarios.api'
import Mensaje, { type TipoMensaje } from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import type { Usuario, UsuarioAdmin } from '../../types'
import { esTactil } from '../../utils/tactil'

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 outline-none placeholder:text-texto-tenue focus:border-blue-600'
const ACCION = 'inline-flex h-8 w-8 items-center justify-center rounded hover:bg-superficie-hover'
const soloNumeros = (t: string) => t.replace(/\D/g, '').slice(0, 6)

// Qué ventana está abierta
type Ventana = { tipo: 'crear' } | { tipo: 'pin'; empleado: UsuarioAdmin } | { tipo: 'pinCreado'; nombre: string; pin: string } | null

interface Props {
  onEntrarComo: (token: string, usuario: Usuario) => void
}

export default function SeccionEmpleados({ onEntrarComo }: Props) {
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [ventana, setVentana] = useState<Ventana>(null)
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: TipoMensaje } | null>(null)
  const [verBajas, setVerBajas] = useState(false)
  // Campos de los formularios
  const [nombre, setNombre] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  const cargar = () => usuariosApi.listar().then(setUsuarios).catch((e) => setMensaje({ texto: e.message, tipo: 'error' }))
  useEffect(() => {
    cargar()
  }, [])

  const cerrar = () => {
    setVentana(null)
    setNombre('')
    setPin('')
    setError('')
  }

  // Ejecuta una acción, muestra el resultado y recarga la lista
  const accion = async (hacer: () => Promise<unknown>, textoOk: string) => {
    try {
      await hacer()
      setMensaje({ texto: textoOk, tipo: 'ok' })
      cargar()
    } catch (err) {
      setMensaje({ texto: (err as Error).message, tipo: 'error' })
    }
  }

  const crear = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await usuariosApi.crearEmpleado(nombre, pin)
      // Mostramos el PIN UNA vez para que lo anote: después queda cifrado y no se puede ver.
      setVentana({ tipo: 'pinCreado', nombre: nombre.trim(), pin })
      setNombre('')
      setPin('')
      setError('')
      cargar()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const resetear = async (e: React.FormEvent) => {
    e.preventDefault()
    if (ventana?.tipo !== 'pin') return
    try {
      await usuariosApi.resetearPin(ventana.empleado.id, pin)
      setVentana({ tipo: 'pinCreado', nombre: ventana.empleado.nombre, pin })
      setPin('')
      setError('')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const entrar = async (u: UsuarioAdmin) => {
    if (!window.confirm(`¿Entrar como ${u.nombre}? Vas a salir de tu sesión de dueño (para volver, entrá con tu PIN).`)) return
    try {
      const { token, usuario } = await usuariosApi.entrarComo(u.id)
      onEntrarComo(token, usuario)
    } catch (err) {
      setMensaje({ texto: (err as Error).message, tipo: 'error' })
    }
  }

  const activos = usuarios.filter((u) => u.activo)
  const bajas = usuarios.filter((u) => !u.activo)

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-texto-suave">Cada empleado entra con su nombre y su PIN. Todo lo que hace queda en la auditoría.</p>
        <button onClick={() => setVentana({ tipo: 'crear' })} className={`${boton.primario} py-2`}>
          <LuUserPlus /> Nuevo empleado
        </button>
      </div>
      {mensaje && <Mensaje tipo={mensaje.tipo} texto={mensaje.texto} className="mb-3" />}

      <div className="divide-y divide-borde rounded-lg border border-borde">
        {activos.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="flex items-center gap-2">
              {u.rol === 'dueno' ? <LuCrown className="text-amber-500" /> : <LuUserRound className="text-texto-suave" />}
              <b>{u.nombre}</b>
              <span className="text-xs text-texto-tenue">{u.rol === 'dueno' ? 'Dueño' : 'Empleado'}</span>
              {u.segundosBloqueo > 0 && (
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-800 dark:bg-red-900/40 dark:text-red-300">bloqueado</span>
              )}
            </span>
            {u.rol === 'empleado' && (
              <span className="whitespace-nowrap">
                {u.segundosBloqueo > 0 && (
                  <button onClick={() => accion(() => usuariosApi.desbloquear(u.id), `${u.nombre} desbloqueado`)} title="Desbloquear" className={`${ACCION} text-amber-600`}>
                    <LuLockOpen />
                  </button>
                )}
                <button onClick={() => setVentana({ tipo: 'pin', empleado: u })} title="Cambiar su PIN" className={`${ACCION} text-blue-600`}>
                  <LuKeyRound />
                </button>
                <button onClick={() => entrar(u)} title={`Entrar como ${u.nombre}`} className={`${ACCION} text-green-600`}>
                  <LuLogIn />
                </button>
                <button
                  onClick={() =>
                    window.confirm(`¿Dar de baja a ${u.nombre}? No va a poder entrar más (sus ventas se conservan).`) &&
                    accion(() => usuariosApi.darDeBaja(u.id), `${u.nombre} dado de baja`)
                  }
                  title="Dar de baja"
                  className={`${ACCION} text-red-500`}
                >
                  <LuUserX />
                </button>
              </span>
            )}
          </div>
        ))}
      </div>
      {activos.length === 1 && <p className="mt-2 text-sm text-texto-tenue">Todavía no hay empleados.</p>}

      {bajas.length > 0 && (
        <div className="mt-3">
          <button onClick={() => setVerBajas((v) => !v)} className="text-sm text-texto-suave hover:underline">
            {verBajas ? 'Ocultar' : 'Ver'} dados de baja ({bajas.length})
          </button>
          {verBajas && (
            <ul className="mt-1 text-sm text-texto-tenue">
              {bajas.map((u) => (
                <li key={u.id}>• {u.nombre}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ----- Ventanas ----- */}
      {(ventana?.tipo === 'crear' || ventana?.tipo === 'pin') && (
        <Modal
          titulo={ventana.tipo === 'crear' ? 'Nuevo empleado' : `Nuevo PIN para ${ventana.empleado.nombre}`}
          icono={ventana.tipo === 'crear' ? <LuUserPlus className="text-blue-600" /> : <LuKeyRound className="text-blue-600" />}
        >
          <form onSubmit={ventana.tipo === 'crear' ? crear : resetear} className="grid gap-3">
            {ventana.tipo === 'crear' && (
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus={!esTactil()} maxLength={40} placeholder="Nombre (usuario)" className={CAMPO} />
            )}
            <input
              value={pin}
              onChange={(e) => setPin(soloNumeros(e.target.value))}
              autoFocus={ventana.tipo === 'pin' && !esTactil()}
              inputMode="numeric"
              placeholder="PIN (4 a 6 números)"
              className={`${CAMPO} text-center tracking-widest`}
            />
            {error && <Mensaje tipo="error" texto={error} />}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={cerrar} className={boton.secundario}>
                Cancelar
              </button>
              <button type="submit" disabled={pin.length < 4 || (ventana.tipo === 'crear' && nombre.trim().length < 2)} className={boton.primario}>
                Guardar
              </button>
            </div>
          </form>
        </Modal>
      )}
      {ventana?.tipo === 'pinCreado' && (
        <Modal titulo="Anotá el PIN" icono={<LuKeyRound className="text-green-600" />}>
          <p className="text-texto-suave">
            El PIN de <b className="text-texto">{ventana.nombre}</b> es:
          </p>
          <p className="my-3 text-center text-4xl font-bold tracking-[0.3em] tabular-nums">{ventana.pin}</p>
          <p className="mb-3 text-sm text-texto-tenue">Por seguridad se guarda cifrado: después no se puede volver a ver, solo cambiar.</p>
          <button onClick={cerrar} className={`${boton.primario} w-full`}>
            Listo, ya lo anoté
          </button>
        </Modal>
      )}
    </div>
  )
}
