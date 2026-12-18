// Primera vez que se abre la app: un asistente corto que deja el kiosco listo (nombre del local, dueño, PIN,
// WhatsApp y logo). Aparece UNA sola vez: después el servidor no deja crear otro dueño.
import { useRef, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuCheck, LuImagePlus, LuTrash2 } from 'react-icons/lu'
import * as authApi from '../../api/auth.api'
import { guardarSesion } from '../../api/sesion'
import InputPin from '../../components/InputPin'
import LogoKiosco from '../../components/LogoKiosco'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import { aplicarConfig } from '../../hooks/useConfigKiosco'
import { fotoACuadradoPng } from '../../utils/imagen'
import type { Usuario } from '../../types'

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 outline-none placeholder:text-texto-tenue focus:border-blue-600'
const PASOS = ['Tu local', 'Dueño', 'PIN', 'WhatsApp', 'Logo']

export default function CrearDueno({ onCreado }: { onCreado: (usuario: Usuario) => void }) {
  const [paso, setPaso] = useState(0)
  const [local, setLocal] = useState('')
  const [nombre, setNombre] = useState('')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [logo, setLogo] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const ultimo = paso === PASOS.length - 1

  // Devuelve el mensaje si el paso actual no está bien completado
  const revisar = (): string => {
    if (paso === 0 && local.trim().length < 2) return 'Escribí el nombre del local (al menos 2 letras)'
    if (paso === 1 && nombre.trim().length < 2) return 'Escribí tu nombre (al menos 2 letras)'
    if (paso === 2) {
      if (pin.length < 4) return 'El PIN tiene que tener de 4 a 6 números'
      if (pin !== pin2) return 'Los dos PIN no coinciden'
    }
    return ''
  }

  const elegirFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    e.target.value = '' // permite elegir de nuevo el mismo archivo
    if (!archivo) return
    setError('')
    try {
      setLogo(await fotoACuadradoPng(archivo))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const crear = async () => {
    setGuardando(true)
    try {
      const { token, usuario } = await authApi.crearDueno(nombre.trim(), pin, { nombre: local.trim(), logo, whatsapp: whatsapp.trim() })
      guardarSesion(token, usuario)
      aplicarConfig({ nombre: local.trim(), logo })
      onCreado(usuario)
    } catch (err) {
      const mensaje = (err as Error).message
      setError(mensaje)
      // Si el problema es del número, se vuelve a ese paso para corregirlo
      if (/WhatsApp/.test(mensaje)) setPaso(3)
      setGuardando(false)
    }
  }

  const siguiente = (e: React.FormEvent) => {
    e.preventDefault()
    const problema = revisar()
    setError(problema)
    if (paso === 2 && problema.includes('no coinciden')) setPin2('') // para escribirlo de nuevo sin tener que borrar
    if (problema) return
    if (ultimo) void crear()
    else setPaso(paso + 1)
  }

  const volver = () => {
    setError('')
    setPaso(paso - 1)
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={siguiente} className="relative grid w-full max-w-sm gap-4 rounded-xl bg-superficie p-6 shadow" autoComplete="off">
        <div className="flex flex-col items-center gap-2 text-center">
          {/* El logo del último paso se ve acá apenas se elige */}
          {logo ? <img src={logo} alt="" className="size-14 rounded-full object-cover ring-2 ring-borde" /> : <LogoKiosco className="size-14" />}
          <h1 className="text-xl font-bold">{local.trim() || 'Bienvenido'}</h1>
          <p className="text-sm text-texto-suave">Vamos a dejar todo listo. Son 5 pasos cortos.</p>
        </div>

        {/* Avance: una barrita por paso */}
        <div>
          <div className="flex gap-1.5" aria-hidden>
            {PASOS.map((p, i) => (
              <span key={p} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= paso ? 'bg-blue-600' : 'bg-superficie-alt'}`} />
            ))}
          </div>
          <p className="mt-1.5 text-xs font-semibold text-texto-suave">
            Paso {paso + 1} de {PASOS.length} · {PASOS[paso]}
          </p>
        </div>

        {paso === 0 && (
          <div>
            <label htmlFor="local" className="mb-1 block text-sm font-semibold">
              ¿Cómo se llama tu local?
            </label>
            <input id="local" autoFocus value={local} onChange={(e) => setLocal(e.target.value)} maxLength={40} className={CAMPO} placeholder="Ej: Kiosco Don Pepe" />
            <p className="mt-1 text-xs text-texto-tenue">Aparece al entrar, en el menú y en la app instalada en el celular.</p>
          </div>
        )}

        {paso === 1 && (
          <div>
            <label htmlFor="nombre" className="mb-1 block text-sm font-semibold">
              ¿Cómo te llamás?
            </label>
            <input id="nombre" autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} className={CAMPO} placeholder="Ej: Pepe" />
            <p className="mt-1 text-xs text-texto-tenue">Vas a ser el dueño: ves el Panel y manejás los precios, el inventario y los empleados.</p>
          </div>
        )}

        {paso === 2 && (
          <div className="grid gap-3">
            <div>
              <label htmlFor="pin" className="mb-1 block text-sm font-semibold">
                Elegí tu PIN (4 a 6 números)
              </label>
              <InputPin id="pin" valor={pin} onChange={setPin} className={`${CAMPO} text-center tracking-widest`} />
            </div>
            <div>
              <label htmlFor="pin2" className="mb-1 block text-sm font-semibold">
                Repetí el PIN
              </label>
              <InputPin id="pin2" valor={pin2} onChange={setPin2} className={`${CAMPO} text-center tracking-widest`} />
            </div>
            <p className="text-xs text-texto-tenue">Con este PIN entrás a la app. Anotalo en un lugar seguro: no se puede ver después.</p>
          </div>
        )}

        {paso === 3 && (
          <div>
            <label htmlFor="whatsapp" className="mb-1 block text-sm font-semibold">
              WhatsApp para el resumen del día
            </label>
            <input
              id="whatsapp"
              autoFocus
              type="tel"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value.replace(/[^\d+\s()-]/g, ''))}
              maxLength={25}
              className={CAMPO}
              placeholder="Ej: 11 2345 6789"
            />
            <p className="mt-1 text-xs text-texto-tenue">Con el código de área, sin 0 ni 15. Al cerrar el turno aparece un botón que abre WhatsApp con el resumen ya escrito. Podés dejarlo vacío y cargarlo después en Ajustes.</p>
          </div>
        )}

        {paso === 4 && (
          <div>
            <span className="mb-2 block text-sm font-semibold">Logo de tu local</span>
            <div className="flex items-center gap-4">
              <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-superficie-alt ring-2 ring-borde">
                {logo ? <img src={logo} alt="Vista previa del logo" className="size-full object-cover" /> : <span className="px-2 text-center text-xs text-texto-tenue">Logo de la app</span>}
              </div>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => input.current?.click()} className={boton.secundario}>
                  <LuImagePlus /> {logo ? 'Cambiar foto' : 'Subir foto'}
                </button>
                {logo && (
                  <button type="button" onClick={() => setLogo(null)} className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                    <LuTrash2 /> Quitar foto
                  </button>
                )}
              </div>
              <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={elegirFoto} className="hidden" />
            </div>
            <p className="mt-2 text-xs text-texto-tenue">Una imagen PNG o JPG; se recorta al centro y se muestra en círculo. Si no tenés, seguí sin logo y lo cargás después en Ajustes.</p>
          </div>
        )}

        {error && <Mensaje tipo="error" texto={error} />}

        <div className="grid gap-2">
          <button type="submit" disabled={guardando} className={ultimo ? boton.exito : boton.primario}>
            {ultimo ? (
              <>
                <LuCheck /> {guardando ? 'Creando…' : logo ? 'Terminar y entrar' : 'Terminar sin logo y entrar'}
              </>
            ) : (
              <>
                Siguiente <LuArrowRight />
              </>
            )}
          </button>
          {/* WhatsApp es opcional: se puede saltear sin escribir nada */}
          {paso === 3 && !whatsapp.trim() && (
            <button type="button" onClick={() => setPaso(4)} className="text-sm text-texto-suave underline">
              Ahora no
            </button>
          )}
          {paso > 0 && (
            <button type="button" onClick={volver} disabled={guardando} className="flex items-center justify-center gap-1 text-sm text-texto-suave">
              <LuArrowLeft /> Atrás
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
