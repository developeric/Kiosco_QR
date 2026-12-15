// Vista previa de la importación de Excel: muestra qué va a pasar con cada fila
// (nuevo, actualizado, errores...) y recién al confirmar se guarda.
import { useEffect, useState } from 'react'
import { LuFileSpreadsheet, LuLoader, LuUpload, LuX } from 'react-icons/lu'
import * as productosApi from '../../api/productos.api'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import type { AccionImportacion, ResultadoImportacion } from '../../types'

interface Props {
  archivo: File
  onCancelar: () => void
  onImportado: (resultado: ResultadoImportacion) => void
}

// Color de la etiqueta según lo que va a pasar con la fila
const ESTILO_ACCION: Record<AccionImportacion, string> = {
  nuevo: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  actualizado: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  reactivado: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  'sin cambios': 'bg-superficie-alt text-texto-suave',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

export default function ImportarModal({ archivo, onCancelar, onImportado }: Props) {
  const [vistaPrevia, setVistaPrevia] = useState<ResultadoImportacion | null>(null)
  const [error, setError] = useState('')
  const [importando, setImportando] = useState(false)
  const [mostrarSinCambios, setMostrarSinCambios] = useState(false)

  // Apenas se abre, pedimos la vista previa al servidor (simular = true: no guarda nada).
  useEffect(() => {
    productosApi
      .importarExcel(archivo, true)
      .then(setVistaPrevia)
      .catch((err) => setError(err.message))
  }, [archivo])

  const confirmar = async () => {
    setImportando(true)
    try {
      onImportado(await productosApi.importarExcel(archivo, false))
    } catch (err) {
      setError((err as Error).message)
      setImportando(false)
    }
  }

  const r = vistaPrevia?.resumen
  const hayCambios = r ? r.nuevos + r.actualizados + r.reactivados > 0 : false
  // Por defecto ocultamos las filas "sin cambios" para ver rápido lo importante.
  const filasVisibles = vistaPrevia?.filas.filter((f) => mostrarSinCambios || f.accion !== 'sin cambios') ?? []

  return (
    <Modal titulo="Importar Excel" icono={<LuFileSpreadsheet className="text-green-600" />} ancho="grande">
      <p className="mb-3 truncate text-sm text-texto-suave" title={archivo.name}>
        Archivo: <b className="text-texto">{archivo.name}</b>
      </p>

      {/* Cargando la vista previa */}
      {!vistaPrevia && !error && (
        <p className="flex items-center justify-center gap-2 py-8 text-texto-suave">
          <LuLoader className="animate-spin" /> Revisando el archivo…
        </p>
      )}

      {error && <Mensaje tipo="error" texto={error} className="mb-3" />}

      {r && (
        <>
          {/* Resumen en números */}
          <div className="mb-3 grid grid-cols-4 gap-2 text-center text-sm">
            <Numero titulo="Nuevos" valor={r.nuevos} color="text-green-600" />
            <Numero titulo="Actualizados" valor={r.actualizados + r.reactivados} color="text-blue-600" />
            <Numero titulo="Sin cambios" valor={r.sinCambios} color="text-texto-suave" />
            <Numero titulo="Errores" valor={r.errores} color="text-red-600" />
          </div>

          {r.errores > 0 ? (
            <Mensaje
              tipo="error"
              texto={`Hay ${r.errores} fila(s) con errores. Corregilas en el Excel y volvé a importarlo: hasta entonces no se guarda nada.`}
              className="mb-3"
            />
          ) : !hayCambios ? (
            <Mensaje tipo="ok" texto="El inventario ya está igual que el archivo: no hay nada para cambiar." className="mb-3" />
          ) : null}

          {/* Detalle por fila */}
          {r.sinCambios > 0 && (
            <label className="mb-2 flex cursor-pointer items-center gap-2 text-sm text-texto-suave">
              <input
                type="checkbox"
                checked={mostrarSinCambios}
                onChange={(e) => setMostrarSinCambios(e.target.checked)}
                className="accent-blue-600"
              />
              <span>Mostrar también los que no cambian ({r.sinCambios})</span>
            </label>
          )}
          <div className="max-h-64 overflow-y-auto rounded-lg border border-borde">
            <table className="w-full text-left text-sm">
              {/* sticky top-0: los títulos quedan fijos al scrollear la tabla */}
              <thead className="sticky top-0 bg-superficie-alt text-texto-suave">
                <tr>
                  <th className="px-2 py-1">Fila</th>
                  <th>Producto</th>
                  <th>Qué pasa</th>
                </tr>
              </thead>
              <tbody>
                {filasVisibles.map((f) => (
                  <tr key={f.fila} className="border-t border-borde align-top">
                    <td className="px-2 py-1 text-texto-tenue tabular-nums">{f.fila}</td>
                    <td className="py-1 pr-2">
                      {f.nombre}
                      {f.detalle && <p className="text-xs text-texto-suave">{f.detalle}</p>}
                    </td>
                    <td className="py-1 pr-2">
                      <span className={`rounded px-1.5 py-0.5 text-xs whitespace-nowrap ${ESTILO_ACCION[f.accion]}`}>{f.accion}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filasVisibles.length === 0 && <p className="p-3 text-center text-sm text-texto-tenue">No hay cambios para mostrar</p>}
          </div>
        </>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancelar} className={boton.secundario}>
          <LuX /> Cancelar
        </button>
        <button
          type="button"
          onClick={confirmar}
          // Solo se puede confirmar si hay vista previa, sin errores y con algo para cambiar.
          disabled={!r || r.errores > 0 || !hayCambios || importando}
          className={boton.exito}
        >
          {importando ? <LuLoader className="animate-spin" /> : <LuUpload />} Confirmar importación
        </button>
      </div>
    </Modal>
  )
}

function Numero({ titulo, valor, color }: { titulo: string; valor: number; color: string }) {
  return (
    <div className="rounded-lg bg-superficie-alt p-2">
      <p className={`text-xl font-bold tabular-nums ${color}`}>{valor}</p>
      <p className="text-xs text-texto-suave">{titulo}</p>
    </div>
  )
}
