// "Mi kiosco": el nombre y el logo de este local. Se ven en la pantalla de entrada, el menú y la app instalada.
import { useEffect, useRef, useState } from 'react'
import { LuImagePlus, LuSave, LuTrash2 } from 'react-icons/lu'
import * as configApi from '../../api/config.api'
import Mensaje from '../../components/Mensaje'
import TildeRojo from '../../components/TildeRojo'
import { boton } from '../../components/botones'
import { aplicarConfig, useConfigKiosco } from '../../hooks/useConfigKiosco'
import { refrescarPendientes, usePendientes } from '../../hooks/usePendientes'
import { recordarWhatsapp } from '../../hooks/useWhatsapp'
import { fotoACuadradoPng } from '../../utils/imagen'
import { numeroParaMostrar } from '../../utils/whatsapp'

export default function SeccionKiosco() {
  const guardado = useConfigKiosco()
  const pendientes = usePendientes(true)
  const [nombre, setNombre] = useState(guardado.nombre)
  const [logo, setLogo] = useState<string | null>(guardado.logo)
  const [whatsapp, setWhatsapp] = useState('')
  const [whatsappListo, setWhatsappListo] = useState(false) // no se guarda el número hasta haber visto el que ya había
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [guardando, setGuardando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    configApi.obtenerWhatsapp().then((r) => {
      setWhatsapp(numeroParaMostrar(r.whatsapp))
      setWhatsappListo(true)
    }).catch(() => {})
  }, [])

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
      aplicarConfig(await configApi.guardar(nombre.trim(), logo, whatsappListo ? whatsapp.trim() : undefined))
      if (whatsappListo) {
        const guardadoAhora = await configApi.obtenerWhatsapp()
        recordarWhatsapp(guardadoAhora.whatsapp)
        setWhatsapp(numeroParaMostrar(guardadoAhora.whatsapp))
      }
      setOk('Listo: los cambios ya se ven en toda la app')
      void refrescarPendientes() // si completó algo que había dejado para después, se le saca el tilde rojo
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} className="max-w-md space-y-4">
      <p className="text-sm text-texto-suave">Cómo se llama tu kiosco y a qué WhatsApp querés recibir el resumen. El nombre aparece al entrar, en el menú y en la app instalada en el celular.</p>

      <label className="block">
        <span className="mb-1 flex items-center gap-2 text-sm font-semibold">Nombre del kiosco {pendientes.includes('local') && <TildeRojo />}</span>
        <input
          value={nombre}
          onChange={(e) => (setNombre(e.target.value), setOk(''))}
          maxLength={40}
          className="w-full rounded-lg border-2 border-borde bg-superficie p-2"
          placeholder="Ej: Kiosco Don Pepe"
        />
      </label>

      <label className="block">
        <span className="mb-1 flex items-center gap-2 text-sm font-semibold">WhatsApp para el resumen del día {pendientes.includes('whatsapp') && <TildeRojo />}</span>
        <input
          type="tel"
          inputMode="tel"
          value={whatsapp}
          onChange={(e) => (setWhatsapp(e.target.value.replace(/[^\d+\s()-]/g, '')), setOk(''))}
          maxLength={25}
          autoComplete="off"
          disabled={!whatsappListo}
          className="w-full rounded-lg border-2 border-borde bg-superficie p-2"
          placeholder="Ej: 11 2345 6789"
        />
        <span className="mt-1 block text-xs text-texto-tenue">Con el código de área, sin 0 ni 15. Al cerrar el turno y en el Panel aparece un botón que abre WhatsApp con el resumen ya escrito para este número. Dejalo vacío si no querés usarlo.</span>
      </label>

      <div>
        <span className="mb-1 flex items-center gap-2 text-sm font-semibold">Logo {pendientes.includes('logo') && <TildeRojo />}</span>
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
