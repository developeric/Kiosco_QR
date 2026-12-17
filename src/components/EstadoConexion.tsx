// Todo lo del modo sin internet que ve la persona:
//  - un aviso fijo arriba (sin conexión / hay cosas sin subir / subiendo / hubo problemas)
//  - la pregunta "¿las subimos ahora?" cuando vuelve internet
//  - el detalle de lo que no se pudo subir, con su motivo, para reintentar, guardar una copia o descartar
import { useEffect, useRef, useState } from 'react'
import { LuCloudOff, LuCloudUpload, LuDownload, LuRefreshCw, LuTriangleAlert } from 'react-icons/lu'
import { useCola } from '../offline/cola'
import { probarConexion, useConexion } from '../offline/conexion'
import { copiaDeLaCola, descartar, limpiarMensaje, reintentarRechazadas, sincronizar, useSincronizacion } from '../offline/sincronizar'
import Modal from './Modal'
import { boton } from './botones'

function descargarCopia() {
  const url = URL.createObjectURL(new Blob([copiaDeLaCola()], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `pendientes-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`
  a.click()
  URL.revokeObjectURL(url)
}

const plural = (n: number) => `${n} ${n === 1 ? 'operación' : 'operaciones'}`

export default function EstadoConexion() {
  const enLinea = useConexion()
  const cola = useCola()
  const sync = useSincronizacion()
  const [preguntando, setPreguntando] = useState(false)
  const [verDetalle, setVerDetalle] = useState(false)
  const yaPregunto = useRef(false)

  const porSubir = cola.filter((o) => o.estado === 'pendiente')
  const conProblemas = cola.filter((o) => o.estado === 'error')

  // Sin conexión (o con algo esperando) se vuelve a preguntar cada tanto si ya volvió internet
  useEffect(() => {
    if (enLinea) return
    const t = setInterval(probarConexion, 8000)
    return () => clearInterval(t)
  }, [enLinea, porSubir.length])

  // Cuando hay conexión y algo sin subir, se PREGUNTA una vez (no se sube a escondidas)
  useEffect(() => {
    if (!enLinea || porSubir.length === 0) {
      yaPregunto.current = false // la próxima vez que vuelva internet con algo pendiente, se pregunta de nuevo
      setPreguntando(false) // y si la pregunta estaba abierta, ya no tiene sentido (se subió por otro lado o se cortó internet)
      return
    }
    if (!yaPregunto.current && !sync.sincronizando) {
      yaPregunto.current = true
      setPreguntando(true)
    }
  }, [enLinea, porSubir.length, sync.sincronizando])

  const subir = async () => {
    setPreguntando(false)
    await sincronizar()
  }

  const hayAlgo = !enLinea || cola.length > 0 || sync.sincronizando || sync.mensaje

  return (
    <>
      {hayAlgo && (
        <div role="status" className="sticky top-0 z-40">
          {sync.sincronizando ? (
            <Aviso color="azul" icono={<LuRefreshCw className="animate-spin" />}>
              Subiendo {sync.hecho + 1} de {sync.total}… No cierres la app.
            </Aviso>
          ) : !enLinea ? (
            <Aviso color="ambar" icono={<LuCloudOff />}>
              Sin conexión: seguí vendiendo, se guarda acá.
              {porSubir.length > 0 && <strong> {porSubir.length} sin subir.</strong>}
            </Aviso>
          ) : porSubir.length > 0 ? (
            <Aviso color="azul" icono={<LuCloudUpload />} accion={{ texto: 'Subir ahora', onClick: subir }}>
              Hay {plural(porSubir.length)} hecha{porSubir.length === 1 ? '' : 's'} sin conexión, guardada{porSubir.length === 1 ? '' : 's'} solo en este dispositivo.
            </Aviso>
          ) : conProblemas.length > 0 ? (
            <Aviso color="rojo" icono={<LuTriangleAlert />} accion={{ texto: 'Ver detalle', onClick: () => setVerDetalle(true) }}>
              {plural(conProblemas.length)} no se pudo subir. No se perdió: está guardada.
            </Aviso>
          ) : (
            sync.mensaje && (
              <Aviso color="verde" icono={<LuCloudUpload />} accion={{ texto: 'Entendido', onClick: limpiarMensaje }}>
                {sync.mensaje} Ya quedó todo registrado.
              </Aviso>
            )
          )}
          {/* Si además de lo que falta subir hay problemas, se puede ver igual */}
          {conProblemas.length > 0 && (porSubir.length > 0 || !enLinea) && (
            <Aviso color="rojo" icono={<LuTriangleAlert />} accion={{ texto: 'Ver detalle', onClick: () => setVerDetalle(true) }}>
              {plural(conProblemas.length)} no se pudo subir (guardada{conProblemas.length === 1 ? '' : 's'}).
            </Aviso>
          )}
        </div>
      )}

      {preguntando && !sync.sincronizando && porSubir.length > 0 && (
        <Modal titulo="Volvió internet" icono={<LuCloudUpload className="text-blue-600" />}>
          <p>
            Tenés <strong>{plural(porSubir.length)}</strong> hecha{porSubir.length === 1 ? '' : 's'} sin conexión, guardada{porSubir.length === 1 ? '' : 's'} solo en este dispositivo.
          </p>
          <ul className="my-3 max-h-40 space-y-1 overflow-y-auto rounded-lg bg-superficie-alt p-3 text-sm">
            {porSubir.map((o) => (
              <li key={o.seq}>
                {new Date(o.ocurridoEn).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} · {o.resumen}
              </li>
            ))}
          </ul>
          <p className="mb-4 text-sm text-texto-suave">¿Las subimos ahora para que queden registradas en la nube?</p>
          <div className="grid gap-2">
            <button onClick={subir} className={boton.primario}>
              <LuCloudUpload /> Subir ahora
            </button>
            <button onClick={() => setPreguntando(false)} className={boton.secundario}>
              Más tarde
            </button>
          </div>
        </Modal>
      )}

      {verDetalle && <Detalle onCerrar={() => setVerDetalle(false)} />}
    </>
  )
}

const COLORES = {
  ambar: 'bg-amber-100 text-amber-900 dark:bg-amber-900/70 dark:text-amber-100',
  azul: 'bg-blue-100 text-blue-900 dark:bg-blue-900/70 dark:text-blue-100',
  rojo: 'bg-red-100 text-red-900 dark:bg-red-900/70 dark:text-red-100',
  verde: 'bg-green-100 text-green-900 dark:bg-green-900/70 dark:text-green-100',
}

function Aviso({ color, icono, accion, children }: { color: keyof typeof COLORES; icono: React.ReactNode; accion?: { texto: string; onClick: () => void }; children: React.ReactNode }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-2 text-sm font-medium ${COLORES[color]}`}>
      <span className="shrink-0 text-lg">{icono}</span>
      <p className="min-w-0 flex-1">{children}</p>
      {accion && (
        <button onClick={accion.onClick} className="h-10 shrink-0 rounded-lg bg-white/70 px-3 font-bold hover:bg-white dark:bg-black/30 dark:hover:bg-black/50">
          {accion.texto}
        </button>
      )}
    </div>
  )
}

function Detalle({ onCerrar }: { onCerrar: () => void }) {
  const cola = useCola()
  const [confirmar, setConfirmar] = useState<number | null>(null)

  const descartarUna = async (seq: number) => {
    descargarCopia() // antes de borrar, siempre queda una copia en un archivo
    await descartar(seq)
    setConfirmar(null)
  }

  return (
    <Modal titulo="Lo que no se pudo subir" icono={<LuTriangleAlert className="text-red-600" />} ancho="grande">
      {cola.length === 0 ? (
        <p className="mb-4">No queda nada sin subir.</p>
      ) : (
        <ul className="mb-4 space-y-2">
          {cola.map((o) => (
            <li key={o.seq} className="rounded-lg bg-superficie-alt p-3 text-sm">
              <p className="font-semibold">
                {new Date(o.ocurridoEn).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {o.usuarioNombre}
              </p>
              <p>{o.resumen}</p>
              {o.estado === 'error' ? (
                <p className="mt-1 font-medium text-red-700 dark:text-red-300">Motivo: {o.error}</p>
              ) : (
                <p className="mt-1 text-texto-suave">Esperando para subirse.</p>
              )}
              {o.estado === 'error' &&
                (confirmar === o.seq ? (
                  <div className="mt-2 rounded-lg bg-red-100 p-2 dark:bg-red-900/40">
                    <p className="mb-2 font-medium">Se borra de este dispositivo y NO queda en la nube. Antes se descarga una copia en un archivo. ¿Seguro?</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => descartarUna(o.seq)} className={boton.peligro}>Sí, descartar</button>
                      <button onClick={() => setConfirmar(null)} className={boton.secundario}>No</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setConfirmar(o.seq)} className="mt-1 text-red-600 underline dark:text-red-400">
                    Descartar
                  </button>
                ))}
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-2">
        {cola.some((o) => o.estado === 'error') && (
          <button onClick={() => reintentarRechazadas()} className={boton.primario}>
            <LuRefreshCw /> Reintentar
          </button>
        )}
        {cola.length > 0 && (
          <button onClick={descargarCopia} className={boton.secundario}>
            <LuDownload /> Guardar una copia en un archivo
          </button>
        )}
        <button onClick={onCerrar} className={boton.secundario}>
          Cerrar
        </button>
      </div>
    </Modal>
  )
}
