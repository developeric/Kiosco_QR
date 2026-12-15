// Pantalla de ingreso del dueño: email y contraseña (el usuario de Supabase Authentication).
import { useState } from 'react'
import { LuEye, LuEyeOff, LuLoader, LuLogIn, LuStore } from 'react-icons/lu'
import BotonTema from '../../components/BotonTema'
import { supabase } from '../../lib/supabase'

function traducir(mensaje: string) {
  if (/invalid login credentials/i.test(mensaje)) return 'Email o contraseña incorrectos'
  if (/email not confirmed/i.test(mensaje)) return 'El email todavía no fue confirmado'
  if (/fetch|network/i.test(mensaje)) return 'Sin conexión a internet'
  return mensaje
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const ingresar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setEnviando(true)
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password: clave })
    if (error) setError(traducir(error.message))
    setEnviando(false) // si salió bien, useSesion detecta la sesión y App cambia de pantalla sola
  }

  const CAMPO =
    'w-full rounded-xl border-2 border-borde bg-superficie p-3 text-base outline-none placeholder:text-texto-tenue focus:border-blue-500'

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={ingresar} className="relative w-full max-w-sm rounded-2xl bg-superficie p-6 shadow-lg ring-1 ring-borde/60">
        <BotonTema className="absolute top-3 right-3" />
        <h1 className="mb-1 flex items-center gap-2 text-2xl font-bold">
          <LuStore className="text-blue-600" /> Mi kiosco
        </h1>
        <p className="mb-5 text-sm text-texto-suave">Ingresá para ver las ventas de tu kiosco.</p>

        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800 dark:bg-red-900/40 dark:text-red-300">
            {error}
          </p>
        )}

        <label htmlFor="email" className="mb-1 block text-sm text-texto-suave">
          Email
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${CAMPO} mb-3`}
        />

        <label htmlFor="clave" className="mb-1 block text-sm text-texto-suave">
          Contraseña
        </label>
        <div className="relative mb-4">
          <input
            id="clave"
            type={verClave ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            className={`${CAMPO} pr-12`}
          />
          <button
            type="button"
            onClick={() => setVerClave((v) => !v)}
            aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-lg text-texto-suave"
          >
            {verClave ? <LuEyeOff /> : <LuEye />}
          </button>
        </div>

        <button
          type="submit"
          disabled={enviando}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 p-3 text-base font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {enviando ? <LuLoader className="animate-spin" /> : <LuLogIn />} Ingresar
        </button>
      </form>
    </div>
  )
}
