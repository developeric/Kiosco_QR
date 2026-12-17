import { useEffect, useState } from 'react'
// react-icons trae miles de íconos como componentes de React.
// "lu" es el set Lucide: se importa solo lo que se usa, así la app no pesa de más.
import { LuArrowLeft, LuCrown, LuDelete, LuLogIn, LuUserRound } from 'react-icons/lu'
import LogoKiosco from '../../components/LogoKiosco'
import { useConfigKiosco } from '../../hooks/useConfigKiosco'
// "* as authApi" junta todas las funciones del archivo en un objeto: authApi.login(), authApi.listarUsuarios()
import * as authApi from '../../api/auth.api'
import { ErrorApi } from '../../api/cliente'
import { guardarSesion } from '../../api/sesion'
import BotonInstalar from '../../components/BotonInstalar'
import BotonTema from '../../components/BotonTema'
import Mensaje from '../../components/Mensaje'
import type { Usuario } from '../../types'

// Las "props" son los datos que un componente recibe de su padre (App.tsx).
interface Props {
  onLogin: (usuario: Usuario) => void
}

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const TECLA = 'flex items-center justify-center rounded-lg bg-superficie-alt p-3 text-xl hover:bg-superficie-hover'

export default function Login({ onLogin }: Props) {
  const { nombre: nombreKiosco } = useConfigKiosco()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [elegido, setElegido] = useState<Usuario | null>(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  // Segundos que faltan para poder volver a intentar (bloqueo por PIN incorrecto)
  const [bloqueo, setBloqueo] = useState(0)

  // Cuenta regresiva: cada 1 segundo resta 1 mientras haya bloqueo.
  // La función que devuelve el efecto (clearInterval) se ejecuta al terminar: limpia el temporizador.
  useEffect(() => {
    if (bloqueo <= 0) return
    const id = setInterval(() => setBloqueo((s) => s - 1), 1000)
    return () => clearInterval(id)
  }, [bloqueo > 0]) // solo se vuelve a ejecutar cuando empieza o termina el bloqueo

  useEffect(() => {
    // .then se ejecuta cuando la Promise termina bien; .catch si falla.
    authApi
      .listarUsuarios()
      .then(setUsuarios)
      .catch((e) => setError(e.status === 0 ? 'Sin conexión. Para entrar necesitás internet (solo la primera vez en cada aparato: después la app te recuerda).' : e.message))
  }, [])

  const ingresar = async (e: React.FormEvent) => {
    e.preventDefault() // evita que el formulario recargue la página
    if (!elegido || !pin || bloqueo > 0) return

    setCargando(true)
    setError('')
    try {
      const { token, usuario } = await authApi.login(elegido.id, pin)
      guardarSesion(token, usuario)
      onLogin(usuario)
    } catch (err) {
      setError((err as Error).message)
      setPin('')
      // Si el servidor dice que está bloqueado, arranca la cuenta regresiva
      if (err instanceof ErrorApi && typeof err.datos.segundos === 'number') setBloqueo(err.datos.segundos)
    } finally {
      setCargando(false)
    }
  }

  const tocarNumero = (n: string) => setPin((p) => (p.length < 6 ? p + n : p))

  const volver = () => {
    setElegido(null)
    setPin('')
    setError('')
    setBloqueo(0) // el bloqueo es de ESE usuario: al elegir otro, se puede seguir
  }

  // "1:05" a partir de 65 segundos
  const reloj = `${Math.floor(bloqueo / 60)}:${String(bloqueo % 60).padStart(2, '0')}`

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="relative w-full max-w-sm rounded-xl bg-superficie p-6 shadow">
        <BotonTema className="absolute top-3 right-3" />

        <h1 className="mb-4 flex items-center justify-center gap-3 text-2xl font-bold">
          <LogoKiosco className="size-11" /> {nombreKiosco}
        </h1>

        {bloqueo > 0 ? (
          <Mensaje tipo="error" texto={`Usuario bloqueado por intentos fallidos. Probá de nuevo en ${reloj}`} className="mb-3" />
        ) : (
          error && <Mensaje tipo="error" texto={error} className="mb-3" />
        )}

        {!elegido ? (
          <>
            <p className="mb-2 text-texto-suave">¿Quién sos?</p>
            <div className="grid gap-2">
              {usuarios.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setElegido(u)}
                  className="flex items-center gap-3 rounded-lg bg-superficie-alt p-4 text-left text-lg hover:bg-superficie-hover"
                >
                  {u.rol === 'dueno' ? <LuCrown className="text-amber-500" /> : <LuUserRound className="text-texto-suave" />}
                  {u.nombre}
                  <span className="ml-auto text-sm text-texto-tenue">{u.rol === 'dueno' ? 'Dueño' : 'Empleado'}</span>
                </button>
              ))}
            </div>
            <BotonInstalar />
          </>
        ) : (
          // <form> con onSubmit: se envía con el botón o apretando Enter.
          <form onSubmit={ingresar}>
            <p className="mb-2 text-texto-suave">
              Hola <b className="text-texto">{elegido.nombre}</b>, ingresá tu PIN
            </p>
            <input
              type="password" // muestra puntitos en vez de los números
              inputMode="numeric" // en celulares abre el teclado numérico
              autoFocus
              disabled={bloqueo > 0}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} // borra todo lo que no sea número
              maxLength={6}
              className="mb-3 w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 text-center text-2xl tracking-widest outline-none"
            />
            <div className="mb-3 grid grid-cols-3 gap-2">
              {TECLAS.map((n) => (
                // type="button" para que tocarlo no envíe el formulario
                <button key={n} type="button" onClick={() => tocarNumero(n)} className={TECLA}>
                  {n}
                </button>
              ))}
              <button type="button" onClick={() => setPin((p) => p.slice(0, -1))} title="Borrar" className={TECLA}>
                <LuDelete />
              </button>
              <button type="button" onClick={() => tocarNumero('0')} className={TECLA}>
                0
              </button>
              <button
                type="submit"
                disabled={cargando || !pin || bloqueo > 0}
                title="Entrar"
                className="flex items-center justify-center rounded-lg bg-blue-600 p-3 text-xl text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <LuLogIn />
              </button>
            </div>
            <button
              type="button"
              onClick={volver}
              className="flex w-full items-center justify-center gap-1 text-sm text-texto-suave hover:underline"
            >
              <LuArrowLeft /> Elegir otro usuario
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
