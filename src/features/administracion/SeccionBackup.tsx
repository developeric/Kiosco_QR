// Copia de seguridad: descarga TODO (productos, ventas, turnos, fiados, usuarios...) en un archivo para guardar aparte.
import { useEffect, useState } from 'react'
import { LuDownload, LuTriangleAlert } from 'react-icons/lu'
import * as backupApi from '../../api/backup.api'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import { hace } from '../../utils/fechas'

const DIAS_AVISO = 7 // si pasaron más días desde la última copia, se avisa

export default function SeccionBackup() {
  const [ultimo, setUltimo] = useState<string | null>(null)
  const [automaticas, setAutomaticas] = useState<string[] | null>(null)
  const [cargado, setCargado] = useState(false) // para no avisar "nunca" mientras todavía se está consultando
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => {
    backupApi.infoBackup().then((r) => (setUltimo(r.fecha), setAutomaticas(r.automaticas))).catch(() => {}).finally(() => setCargado(true))
  }, [])

  const dias = ultimo ? (Date.now() - new Date(ultimo).getTime()) / 86_400_000 : null

  const descargar = async () => {
    setDescargando(true)
    setError('')
    setOk('')
    try {
      await backupApi.descargarBackup()
      setUltimo(await backupApi.ultimoBackup())
      setOk('Listo: se descargó la copia. Guardala en un lugar seguro (tu Google Drive, un pendrive...).')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setDescargando(false)
    }
  }

  return (
    <div className="max-w-md space-y-4">
      <p className="text-sm text-texto-suave">
        Una copia de todo lo que hay en el sistema: productos, ventas, turnos, fiados, empleados y ajustes. Si algún día se pierde o se borra algo por error, con este archivo se puede recuperar.
      </p>

      <div className="rounded-lg bg-superficie-alt p-3 text-sm">
        {!cargado ? (
          <p>Revisando…</p>
        ) : ultimo ? (
          <p>
            Última copia: <b>{hace(ultimo)}</b>
          </p>
        ) : (
          <p>Todavía no se hizo ninguna copia.</p>
        )}
      </div>

      {automaticas && (
        <div className="rounded-lg bg-green-100 p-3 text-sm text-green-900 dark:bg-green-900/30 dark:text-green-200">
          <p className="font-semibold">El sistema guarda una copia solo todos los días</p>
          <p className="mt-1">Y otra al cerrar cada turno. Se guardan las últimas 30, en:</p>
          <ul className="mt-1 list-disc pl-5 break-all">
            {automaticas.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {cargado && !automaticas && (dias === null || dias > DIAS_AVISO) && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          <LuTriangleAlert className="mt-0.5 shrink-0" />
          {dias === null ? 'Conviene hacer una copia ahora y repetirla una vez por semana.' : `Pasaron más de ${DIAS_AVISO} días: conviene hacer una copia nueva.`}
        </p>
      )}

      {error && <Mensaje tipo="error" texto={error} />}
      {ok && <Mensaje tipo="ok" texto={ok} />}
      <button onClick={descargar} disabled={descargando} className={boton.primario}>
        <LuDownload /> {descargando ? 'Preparando la copia…' : 'Descargar copia de seguridad'}
      </button>

      <ul className="list-disc space-y-1 pl-5 text-xs text-texto-tenue">
        <li>El archivo (.json.gz) incluye los PIN encriptados: no lo compartas ni lo subas a lugares públicos.</li>
        {automaticas ? (
          <li>Si algún día hay que recuperar los datos (PC nueva o rota), avisá a quien te instaló el sistema: con cualquiera de estos archivos se restaura todo.</li>
        ) : (
          <li>No hace falta abrirlo. Para restaurarlo hace falta una PC con el proyecto: <code>npm run restaurar-backup -- archivo.json.gz</code> (carga en una base nueva y vacía, nunca pisa datos).</li>
        )}
      </ul>
    </div>
  )
}
