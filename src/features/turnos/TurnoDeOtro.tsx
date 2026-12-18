// Pantalla cuando la caja tiene un turno abierto de OTRA persona.
// Una caja = un turno: para vender, primero se cuenta la caja y se cierra ese turno.
import { useState } from 'react'
import { LuArrowLeft, LuBoxes, LuChartColumn, LuLockKeyhole, LuUserRound } from 'react-icons/lu'
import { boton } from '../../components/botones'
import type { ResumenTurno, Turno } from '../../types'
import * as turnosApi from '../../api/turnos.api'
import CerrarTurnoModal from './CerrarTurnoModal'

interface Props {
  turno: Turno
  onTurnoCerrado: () => void
  onInventario?: () => void // solo llega si es el dueño
  onPanel?: () => void // solo llega si es el dueño
  onVolver?: () => void // solo llega si es el dueño: sale al ingreso sin tocar la caja
}

export default function TurnoDeOtro({ turno, onTurnoCerrado, onInventario, onPanel, onVolver }: Props) {
  const [cerrando, setCerrando] = useState(false)
  const [resumen, setResumen] = useState<ResumenTurno | null>(null)

  const abrirCierre = async () => {
    setCerrando(true)
    setResumen(await turnosApi.resumen().catch(() => null))
  }

  const hora = new Date(turno.inicio).toLocaleString('es-AR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="relative grid w-full max-w-sm gap-3 rounded-xl bg-superficie p-6 shadow">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <LuUserRound className="text-amber-500" /> Caja en uso
        </h1>
        <p className="text-texto-suave">
          Hay un turno abierto de <b className="text-texto">{turno.usuarioNombre}</b> desde el {hora}
        </p>
        <p className="text-sm text-texto-suave">
          Hay una sola caja: para empezar tu turno, contá la plata y cerrá el turno de {turno.usuarioNombre}. Queda registrado que lo
          cerraste vos.
        </p>
        <button onClick={abrirCierre} className={boton.oscuro}>
          <LuLockKeyhole /> Contar la caja y cerrar ese turno
        </button>
        {onPanel && (
          <button onClick={onPanel} className={boton.secundario}>
            <LuChartColumn /> Panel del dueño
          </button>
        )}
        {onInventario && (
          <button onClick={onInventario} className={boton.secundario}>
            <LuBoxes /> Gestionar inventario
          </button>
        )}
        {onVolver && (
          <button onClick={onVolver} className={boton.secundario}>
            <LuArrowLeft /> Volver
          </button>
        )}
      </div>
      {cerrando && <CerrarTurnoModal resumen={resumen} onCancelar={() => setCerrando(false)} onTerminar={onTurnoCerrado} textoTerminar="Abrir mi turno" />}
    </div>
  )
}
