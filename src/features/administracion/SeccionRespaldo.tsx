// Backups en la PC y copia a la nube (Supabase): estado y botones para hacerlo al instante.
import { useEffect, useState } from 'react'
import { LuCloud, LuCloudOff, LuDatabaseBackup, LuHardDrive, LuRefreshCw } from 'react-icons/lu'
import * as sistemaApi from '../../api/sistema.api'
import Mensaje, { type TipoMensaje } from '../../components/Mensaje'
import { boton } from '../../components/botones'
import type { EstadoSistema } from '../../types'

// "hace 5 minutos", "hace 2 horas"...
function hace(fecha: string) {
  const minutos = Math.round((Date.now() - new Date(fecha).getTime()) / 60_000)
  if (minutos < 1) return 'recién'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 48) return `hace ${horas} h`
  return `hace ${Math.round(horas / 24)} días`
}

const tamano = (bytes: number | null) => (bytes === null ? '' : bytes > 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`)
const fechaLarga = (f: string) => new Date(f).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function SeccionRespaldo() {
  const [estado, setEstado] = useState<EstadoSistema | null>(null)
  const [trabajando, setTrabajando] = useState<'' | 'backup' | 'nube'>('')
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: TipoMensaje } | null>(null)

  const cargar = () => sistemaApi.estado().then(setEstado).catch((e) => setMensaje({ texto: e.message, tipo: 'error' }))
  useEffect(() => {
    cargar()
  }, [])

  const backupAhora = async () => {
    setTrabajando('backup')
    try {
      const r = await sistemaApi.hacerBackup()
      setMensaje({ texto: `Backup guardado (${tamano(r.bytes)})`, tipo: 'ok' })
    } catch (err) {
      setMensaje({ texto: (err as Error).message, tipo: 'error' })
    }
    setTrabajando('')
    cargar()
  }

  const sincronizarAhora = async () => {
    setTrabajando('nube')
    try {
      const r = await sistemaApi.sincronizar()
      setMensaje({ texto: `Copia a la nube lista (${r.filas} filas revisadas)`, tipo: 'ok' })
    } catch (err) {
      setMensaje({ texto: (err as Error).message, tipo: 'error' })
    }
    setTrabajando('')
    cargar()
  }

  if (!estado) return <p className="text-texto-suave">Cargando…</p>
  // Servidor en la nube: la base es Supabase, que hace sus propios backups
  if (estado.modoNube) {
    return (
      <div className="rounded-lg border border-borde p-4">
        <h3 className="mb-2 flex items-center gap-2 font-semibold">
          <LuCloud className="text-blue-600" /> Tus datos están en la nube
        </h3>
        <p className="text-sm text-texto-suave">
          Este sistema guarda todo directamente en Supabase, así que no hace falta copiar nada ni tener la PC prendida. Los backups de la base los
          hace Supabase.
        </p>
      </div>
    )
  }
  const { backups, nube } = estado
  const ultimoFallo = backups.recientes[0] && !backups.recientes[0].ok ? backups.recientes[0] : null

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {mensaje && <Mensaje tipo={mensaje.tipo} texto={mensaje.texto} className="md:col-span-2" />}

      {/* ----- Backup local ----- */}
      <div className="rounded-lg border border-borde p-4">
        <h3 className="mb-2 flex items-center gap-2 font-semibold">
          <LuHardDrive className="text-blue-600" /> Backup en esta PC
        </h3>
        {backups.ultimoOk ? (
          <p className="text-sm">
            Último: <b>{fechaLarga(backups.ultimoOk.fecha)}</b> ({hace(backups.ultimoOk.fecha)}) · {tamano(backups.ultimoOk.bytes)}
          </p>
        ) : (
          <p className="text-sm text-amber-600 dark:text-amber-400">Todavía no hay ningún backup.</p>
        )}
        {ultimoFallo && <Mensaje tipo="error" texto={`El último intento falló: ${ultimoFallo.mensaje}`} className="mt-2" />}
        <p className="mt-2 text-xs break-all text-texto-tenue">
          Carpeta: {backups.carpeta}. Se hace uno automático por día y se guardan los últimos {backups.aGuardar}.
        </p>
        <button onClick={backupAhora} disabled={trabajando !== ''} className={`${boton.primario} mt-3 w-full`}>
          <LuDatabaseBackup className={trabajando === 'backup' ? 'animate-pulse' : ''} /> {trabajando === 'backup' ? 'Haciendo backup…' : 'Hacer backup ahora'}
        </button>
      </div>

      {/* ----- Nube ----- */}
      <div className="rounded-lg border border-borde p-4">
        <h3 className="mb-2 flex items-center gap-2 font-semibold">
          {nube.configurada ? <LuCloud className="text-blue-600" /> : <LuCloudOff className="text-texto-tenue" />} Copia en la nube
        </h3>
        {!nube.configurada ? (
          <p className="text-sm text-texto-suave">
            Sin configurar: los datos quedan solo en esta PC. Para activarla hay que poner la conexión de Supabase en el archivo .env del
            servidor (ver README).
          </p>
        ) : (
          <>
            {nube.ultimaExitosa ? (
              <p className="text-sm">
                Última copia: <b>{fechaLarga(nube.ultimaExitosa.fecha)}</b> ({hace(nube.ultimaExitosa.fecha)})
              </p>
            ) : (
              <p className="text-sm text-amber-600 dark:text-amber-400">Todavía no se hizo ninguna copia.</p>
            )}
            {nube.ultimoIntento && !nube.ultimoIntento.ok && (
              <Mensaje tipo="error" texto={nube.ultimoIntento.mensaje ?? 'Falló la última copia'} className="mt-2" />
            )}
            <p className="mt-2 text-xs text-texto-tenue">Se copia sola cada {nube.cadaMinutos} minutos. Si no hay internet, se reintenta.</p>
            <button onClick={sincronizarAhora} disabled={trabajando !== ''} className={`${boton.primario} mt-3 w-full`}>
              <LuRefreshCw className={trabajando === 'nube' ? 'animate-spin' : ''} /> {trabajando === 'nube' ? 'Copiando…' : 'Copiar ahora'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
