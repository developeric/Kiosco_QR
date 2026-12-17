// "Mi kiosco": el nombre y el logo de este local. Se ven en la pantalla de entrada, el menú y la app instalada.
import { useRef, useState } from 'react'
import { LuImagePlus, LuSave, LuTrash2 } from 'react-icons/lu'
import * as configApi from '../../api/config.api'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import { aplicarConfig, useConfigKiosco } from '../../hooks/useConfigKiosco'
import { fotoACuadradoPng } from '../../utils/imagen'

export default function SeccionKiosco() {
  const guardado = useConfigKiosco()
  const [nombre, setNombre] = useState(guardado.nombre)
  const [logo, setLogo] = useState<string | null>(guardado.logo)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [guardando, setGuardando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const elegirFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    e.target.value = '' // permite elegir de nuevo el mismo archivo
    if (!archivo) return
    setError('')
    setOk('')
    try {
      setLogo(await fotoACuadradoPng(archivo))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setOk('')
    if (!nombre.trim()) return setError('Escribí el nombre del kiosco')
    setGuardando(true)
    try {
      aplicarConfig(await configApi.guardar(nombre.trim(), logo))
      setOk('Listo: el nombre y el logo ya se ven en toda la app')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} className="max-w-md space-y-4">
      <p className="text-sm text-texto-suave">Cómo se llama tu kiosco. Aparece al entrar, en el menú y en la app instalada en el celular.</p>

      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Nombre del kiosco</span>
        <input
          value={nombre}
          onChange={(e) => (setNombre(e.target.value), setOk(''))}
          maxLength={40}
          className="w-full rounded-lg border-2 border-borde bg-superficie p-2"
          placeholder="Ej: Kiosco Don Pepe"
        />
      </label>

      <div>
        <span className="mb-1 block text-sm font-semibold">Logo</span>
        <div className="flex items-center gap-4">
          {/* Vista previa: así se va a ver (redondo). Sin foto, se usa el dibujo de la app. */}
          <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-superficie-alt ring-2 ring-borde">
            {logo ? <img src={logo} alt="Vista previa del logo" className="size-full object-cover" /> : <span className="px-2 text-center text-xs text-texto-tenue">Logo de la app</span>}
          </div>
          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => input.current?.click()} className={boton.secundario}>
              <LuImagePlus /> {logo ? 'Cambiar foto' : 'Subir foto'}
            </button>
            {logo && (
              <button type="button" onClick={() => (setLogo(null), setOk(''))} className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <LuTrash2 /> Quitar foto
              </button>
            )}
          </div>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={elegirFoto} className="hidden" />
        </div>
        <p className="mt-2 text-xs text-texto-tenue">Una imagen PNG o JPG. Se recorta al centro y se muestra en círculo.</p>
      </div>

      {error && <Mensaje tipo="error" texto={error} />}
      {ok && <Mensaje tipo="ok" texto={ok} />}
      <button disabled={guardando} className={boton.primario}>
        <LuSave /> {guardando ? 'Guardando…' : 'Guardar'}
      </button>
    </form>
  )
}
