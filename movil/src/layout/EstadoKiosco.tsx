// Franja de arriba: si hay un turno abierto y qué tan al día están los datos.
// Los datos llegan desde la PC cada pocos minutos; si pasó mucho tiempo, se avisa
// (PC apagada o sin internet) para que el dueño no tome por actual algo viejo.
import { LuCloudOff, LuDoorOpen, LuDoorClosed } from 'react-icons/lu'
import { hace, hora, minutosDesde } from '../lib/fechas'
import type { Estado } from '../types'

const MINUTOS_PARA_AVISAR = 30

export default function EstadoKiosco({ estado }: { estado: Estado }) {
  const atrasado = !estado.principal && (!estado.ultima_copia || minutosDesde(estado.ultima_copia) > MINUTOS_PARA_AVISAR)
  const turno = estado.turno_abierto

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs text-texto-suave">
        <span className="flex items-center gap-1.5">
          {turno ? <LuDoorOpen className="text-green-600" /> : <LuDoorClosed />}
          {turno ? (
            <>
              Caja abierta: <b className="text-texto">{turno.empleado}</b> desde las {hora(turno.inicio)}
            </>
          ) : (
            'Caja cerrada'
          )}
        </span>
        {!estado.principal && estado.ultima_copia && <span>Datos {hace(estado.ultima_copia)}</span>}
      </div>
      {atrasado && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          <LuCloudOff className="mt-0.5 shrink-0" />
          {estado.ultima_copia
            ? 'La PC del kiosco no envía datos hace un rato (¿está apagada o sin internet?). Lo que ves puede estar atrasado.'
            : 'Todavía no llegaron datos de la PC del kiosco.'}
        </p>
      )}
    </div>
  )
}
