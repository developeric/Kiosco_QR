// Primera vez que se abre la app: se crea la cuenta del dueño. Esto aparece UNA sola vez:
// después el servidor no deja crear otro dueño.
import { useState } from 'react'
import { LuCrown } from 'react-icons/lu'
import LogoKiosco from '../../components/LogoKiosco'
import { useConfigKiosco } from '../../hooks/useConfigKiosco'
import * as authApi from '../../api/auth.api'
import { guardarSesion } from '../../api/sesion'
import BotonTema from '../../components/BotonTema'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import type { Usuario } from '../../types'

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 outline-none placeholder:text-texto-tenue focus:border-blue-600'

export default function CrearDueno({ onCreado }: { onCreado: (usuario: Usuario) => void }) {
  const { nombre: nombreKiosco } = useConfigKiosco()
  const [nombre, setNombre] = useState('')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Solo números en los campos de PIN
  const soloNumeros = (texto: string) => texto.replace(/\D/g, '').slice(0, 6)

  const crear = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (nombre.trim().length < 2) return setError('Escribí tu nombre (al menos 2 letras)')
    if (pin.length < 4) return setError('El PIN tiene que tener de 4 a 6 números')
    if (pin !== pin2) return setError('Los dos PIN no coinciden')

    setGuardando(true)
    try {
      const { token, usuario } = await authApi.crearDueno(nombre.trim(), pin)
      guardarSesion(token, usuario)
      onCreado(usuario)
    } catch (err) {
      setError((err as Error).message)
      setGuardando(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={crear} className="relative grid w-full max-w-sm gap-3 rounded-xl bg-superficie p-6 shadow">
        <BotonTema className="absolute top-3 right-3" />
        <h1 className="flex items-center justify-center gap-3 text-2xl font-bold">
          <LogoKiosco className="size-11" /> {nombreKiosco}
        </h1>
        <div className="rounded-lg bg-amber-100 p-3 text-sm text-black dark:bg-amber-900/40 dark:text-amber-100">
          <p className="flex items-center gap-2 font-bold">
            <LuCrown className="text-amber-600" /> Crear dueño
          </p>
          <p className="mt-1">Es la primera vez que se usa el sistema. Creá la cuenta del dueño: esto se hace una sola vez.</p>
        </div>

        <div>
          <label htmlFor="nombre" className="mb-1 block text-sm text-texto-suave">
            Tu nombre (usuario)
          </label>
          <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} autoFocus className={CAMPO} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pin" className="mb-1 block text-sm text-texto-suave">
              PIN (4 a 6 números)
            </label>
            <input
              id="pin"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(soloNumeros(e.target.value))}
              className={`${CAMPO} text-center tracking-widest`}
            />
          </div>
          <div>
            <label htmlFor="pin2" className="mb-1 block text-sm text-texto-suave">
              Repetí el PIN
            </label>
            <input
              id="pin2"
              type="password"
              inputMode="numeric"
              value={pin2}
              onChange={(e) => setPin2(soloNumeros(e.target.value))}
              className={`${CAMPO} text-center tracking-widest`}
            />
          </div>
        </div>
        <p className="text-xs text-texto-tenue">Si alguna vez te olvidás el PIN, se puede cambiar desde la PC (ver el README del server).</p>

        {error && <Mensaje tipo="error" texto={error} />}
        <button type="submit" disabled={guardando} className={boton.primario}>
          <LuCrown /> Crear dueño y entrar
        </button>
      </form>
    </div>
  )
}
