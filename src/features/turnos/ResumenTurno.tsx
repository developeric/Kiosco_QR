// Panel "Este turno": lo vendido sumado venta por venta (lo calcula el servidor).
import { LuChartColumn } from 'react-icons/lu'
import Fila from '../../components/Fila'
import type { ResumenTurno as Resumen } from '../../types' // "as" renombra el import para no chocar con el componente

export default function ResumenTurno({ resumen }: { resumen: Resumen }) {
  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <LuChartColumn className="text-blue-600" /> Este turno
        <span className="font-normal text-texto-tenue">({resumen.cantidadVentas} ventas)</span>
      </h2>
      <Fila texto="Efectivo" monto={resumen.ventasEfectivo} />
      <Fila texto="Transferencias" monto={resumen.ventasTransferencia} />
      <Fila texto="Total vendido" monto={resumen.totalVendido} fuerte />
      {/* La ganancia solo llega si es el dueño (para el empleado viene null) */}
      {resumen.ganancia !== null && (
        <Fila texto="Ganancia" monto={resumen.ganancia} color="text-green-700 dark:text-green-400" />
      )}
    </div>
  )
}
