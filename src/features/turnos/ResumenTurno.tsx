// Panel "Este turno": lo vendido sumado venta por venta (lo calcula el servidor).
import { LuChartColumn } from 'react-icons/lu'
import Fila from '../../components/Fila'
import type { ResumenTurno as Resumen } from '../../types' // "as" renombra el import para no chocar con el componente

export default function ResumenTurno({ resumen: r }: { resumen: Resumen }) {
  const cobros = r.cobrosFiadoEfectivo + r.cobrosFiadoTransferencia
  return (
    <div className="rounded-xl bg-superficie p-4 shadow">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <LuChartColumn className="text-blue-600" /> Este turno
        <span className="font-normal text-texto-tenue">({r.cantidadVentas} {r.cantidadVentas === 1 ? 'venta' : 'ventas'})</span>
      </h2>
      <Fila texto="Efectivo" monto={r.ventasEfectivo} />
      <Fila texto="Transferencias" monto={r.ventasTransferencia} />
      {/* Estas filas solo aparecen si hay algo (el "&&" no dibuja nada si es falso) */}
      {r.ventasFiado > 0 && <Fila texto="Fiado (no entra a caja)" monto={r.ventasFiado} color="text-amber-600 dark:text-amber-400" />}
      {cobros > 0 && <Fila texto="Cobros de fiados" monto={cobros} />}
      {r.devoluciones > 0 && <Fila texto="Devoluciones" monto={-r.devoluciones} color="text-red-600 dark:text-red-400" />}
      <Fila texto="Total vendido" monto={r.totalVendido} fuerte />
      {/* La ganancia solo llega si es el dueño (para el empleado viene null) */}
      {r.ganancia !== null && <Fila texto="Ganancia" monto={r.ganancia} color="text-green-700 dark:text-green-400" />}
    </div>
  )
}
