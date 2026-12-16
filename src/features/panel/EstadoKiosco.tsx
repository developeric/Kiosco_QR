// Franja de arriba: si hay un turno abierto y quién está atendiendo.
import { LuDoorClosed, LuDoorOpen } from 'react-icons/lu'
import type { Estado } from '../../types/panel'
import { hora } from '../../utils/fechas'

export default function EstadoKiosco({ estado }: { estado: Estado }) {
  const turno = estado.turno_abierto
  return (
    <div className="flex items-center gap-1.5 text-xs text-texto-suave">
      {turno ? <LuDoorOpen className="text-green-600" /> : <LuDoorClosed />}
      {turno ? (
        <>
          Caja abierta: <b className="text-texto">{turno.empleado}</b> desde las {hora(turno.inicio)}
        </>
      ) : (
        'Caja cerrada'
      )}
    </div>
  )
}
