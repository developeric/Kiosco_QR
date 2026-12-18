// Primera vez que se abre la app: un asistente corto que deja el kiosco listo (nombre del local, dueño, PIN,
// WhatsApp, logo y categorías). Aparece UNA sola vez: después el servidor no deja crear otro dueño.
// El dueño y el PIN son obligatorios (sin ellos nadie puede entrar). Los demás pasos se pueden OMITIR con el botón de
// arriba a la derecha: quedan pendientes y la app avisa con un tilde rojo hasta que se completen.
import { useRef, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuCheck, LuImagePlus, LuSkipForward, LuTrash2 } from 'react-icons/lu'
import * as authApi from '../../api/auth.api'
import type { PasoPendiente } from '../../api/auth.api'
import { guardarSesion } from '../../api/sesion'
import InputPin from '../../components/InputPin'
import LogoKiosco from '../../components/LogoKiosco'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import { aplicarConfig } from '../../hooks/useConfigKiosco'
import { CATEGORIAS_INICIALES, NOMBRES_INICIALES } from '../../utils/categoriasIniciales'
import { fotoACuadradoPng } from '../../utils/imagen'
import type { Usuario } from '../../types'

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 outline-none placeholder:text-texto-tenue focus:border-blue-600'
const PASOS = ['Tu local', 'Dueño', 'PIN', 'WhatsApp', 'Logo', 'Categorías']
// Qué se guarda como "pendiente" si el paso queda sin completar (el dueño y el PIN no se pueden omitir)
const CLAVE_PASO: (PasoPendiente | null)[] = ['local', null, null, 'whatsapp', 'logo', 'categorias']
const ETIQUETA_PENDIENTE: Record<PasoPendiente, string> = {
  local: 'el nombre del local',
  whatsapp: 'el WhatsApp',
  logo: 'el logo',
  categorias: 'las categorías',
}

export default function CrearDueno({ onCreado }: { onCreado: (usuario: Usuario) => void }) {
  const [paso, setPaso] = useState(0)
  const [local, setLocal] = useState('')
  const [nombre, setNombre] = useState('')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [logo, setLogo] = useState<string | null>(null)
  const [categorias, setCategorias] = useState<string[]>(NOMBRES_INICIALES) // todas tildadas para empezar
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const ultimo = paso === PASOS.length - 1
  const omitible = CLAVE_PASO[paso] !== null

  // Lo que quedaría sin hacer con lo que hay cargado hasta ahora
  const pendientes = (cats = categorias): PasoPendiente[] => {
    const lista: PasoPendiente[] = []
    if (!local.trim()) lista.push('local')
    if (!whatsapp.trim()) lista.push('whatsapp')
    if (!logo) lista.push('logo')
    if (cats.length === 0) lista.push('categorias')
    return lista
  }

  // Devuelve el mensaje si el paso actual no está bien completado
  const revisar = (): string => {
    if (paso === 0 && local.trim().length < 2) return 'Escribí el nombre del local (al menos 2 letras) o tocá Omitir'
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

  const crear = async (cats = categorias) => {
    setGuardando(true)
    try {
      const { token, usuario } = await authApi.crearDueno(nombre.trim(), pin, { nombre: local.trim(), logo, whatsapp: whatsapp.trim() }, cats, pendientes(cats))
      guardarSesion(token, usuario)
      aplicarConfig({ nombre: local.trim() || 'Mi kiosco', logo })
      onCreado(usuario)
    } catch (err) {
      const mensaje = (err as Error).message
      setError(mensaje)
      // Si el problema es del número, se vuelve a ese paso para corregirlo
      if (/WhatsApp/.test(mensaje)) setPaso(3)
      setGuardando(false)
    }
  }

  // "Omitir": borra lo que hubiera en este paso, lo deja pendiente y sigue
  const omitir = () => {
    setError('')
    if (paso === 0) setLocal('')
    if (paso === 3) setWhatsapp('')
    if (paso === 4) setLogo(null)
    if (paso === 5) setCategorias([])
    if (ultimo) void crear([])
    else setPaso(paso + 1)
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
        {/* Omitir: arriba a la derecha. Deja el paso para después (queda un tilde rojo hasta completarlo) */}
        {omitible && (
          <button
            type="button"
            onClick={omitir}
            disabled={guardando}
            title="Dejar este paso para después"
            className="absolute top-3 right-3 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-texto-suave hover:bg-superficie-hover disabled:opacity-50"
          >
            Omitir <LuSkipForward />
          </button>
        )}
        <div className="flex flex-col items-center gap-2 text-center">
          {/* El logo del último paso se ve acá apenas se elige */}
          {logo ? <img src={logo} alt="" className="size-14 rounded-full object-cover ring-2 ring-borde" /> : <LogoKiosco className="size-14" />}
          <h1 className="text-xl font-bold">{local.trim() || 'Bienvenido'}</h1>
          <p className="text-sm text-texto-suave">Vamos a dejar todo listo. Son 6 pasos cortos.</p>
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
            <p className="mt-1 text-xs text-texto-tenue">Aparece al entrar, en el menú y en la app instalada en el celular. Si lo omitís, se llama &quot;Mi kiosco&quot; hasta que lo cambies en Ajustes.</p>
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
            <p className="mt-1 text-xs text-texto-tenue">Con el código de área, sin 0 ni 15. Al cerrar el turno aparece un botón que abre WhatsApp con el resumen ya escrito. Si lo omitís, lo cargás después en Ajustes.</p>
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
            <p className="mt-2 text-xs text-texto-tenue">Una imagen PNG o JPG; se recorta al centro y se muestra en círculo. Si no tenés, omitilo y lo cargás después en Ajustes.</p>
          </div>
        )}

        {paso === 5 && (
          <div>
            <span className="mb-1 block text-sm font-semibold">Categorías de tu kiosco</span>
            <p className="mb-2 text-xs text-texto-tenue">
              Ordenan tu inventario y sirven para subir precios de una categoría entera. Te dejamos unas de ejemplo: tildá las que quieras y después las podés cambiar, borrar o sumar otras desde Inventario.
            </p>
            <ul className="grid max-h-64 gap-1 overflow-y-auto pr-1">
              {CATEGORIAS_INICIALES.map((c) => {
                const marcada = categorias.includes(c.nombre)
                return (
                  <li key={c.nombre}>
                    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-2 ${marcada ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/30' : 'border-borde'}`}>
                      <input
                        type="checkbox"
                        checked={marcada}
                        onChange={() => setCategorias(marcada ? categorias.filter((n) => n !== c.nombre) : [...categorias, c.nombre])}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600"
                      />
                      <span className="min-w-0 text-sm">
                        <span className="font-medium">{c.nombre}</span>
                        <span className="block text-xs text-texto-tenue">{c.detalle}</span>
                        {c.especial === 'retornable' && <span className="mt-0.5 block text-xs font-medium text-blue-700 dark:text-blue-300">Sus productos pueden ser retornables: se cobra el envase si el cliente no trae el suyo.</span>}
                        {c.especial === 'peso' && <span className="mt-0.5 block text-xs font-medium text-blue-700 dark:text-blue-300">Para lo que se vende por kilo: al vender escribís los kilos y el precio se calcula solo.</span>}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* En el último paso: lo que va a quedar pendiente, con tilde rojo */}
        {ultimo && pendientes().length > 0 && (
          <div className="rounded-lg bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-200">
            <p className="mb-1 font-semibold">Te va a quedar pendiente (lo completás después):</p>
            <ul className="grid gap-0.5">
              {pendientes().map((k) => (
                <li key={k} className="flex items-center gap-1.5">
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-red-600 text-white"><LuCheck className="size-3" /></span> {ETIQUETA_PENDIENTE[k]}
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <Mensaje tipo="error" texto={error} />}

        <div className="grid gap-2">
          <button type="submit" disabled={guardando} className={ultimo ? boton.exito : boton.primario}>
            {ultimo ? (
              <>
                <LuCheck /> {guardando ? 'Creando…' : 'Terminar y entrar'}
              </>
            ) : (
              <>
                Siguiente <LuArrowRight />
              </>
            )}
          </button>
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
