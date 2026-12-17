// Ventana para cargar mercadería (ingreso) o dar de baja unidades (rotura, vencimiento...).
import { useState } from 'react'
import { LuArrowRight, LuPackageMinus, LuPackagePlus, LuSave, LuX } from 'react-icons/lu'
import * as productosApi from '../../api/productos.api'
import InputCantidad from '../../components/InputCantidad'
import InputKilos from '../../components/InputKilos'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearCantidad, formatearNumero } from '../../utils/dinero'
import type { Producto, TipoMovimientoStock } from '../../types'

interface Props {
  producto: Producto
  onCancelar: () => void
  onGuardado: (producto: Producto) => void
}

// Motivos rápidos para no tener que escribir siempre lo mismo
const MOTIVOS: Record<TipoMovimientoStock, string[]> = {
  ingreso: ['Llegó el proveedor', 'Compra en mayorista', 'Corrección de conteo'],
  baja: ['Vencido', 'Roto', 'Faltante', 'Consumo propio'],
}

export default function StockModal({ producto, onCancelar, onGuardado }: Props) {
  const [tipo, setTipo] = useState<TipoMovimientoStock>('ingreso')
  const [cantidad, setCantidad] = useState<number | null>(null)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')

  const stockNuevo = producto.stock + (cantidad ?? 0) * (tipo === 'ingreso' ? 1 : -1)

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cantidad) return setError(producto.porKilo ? 'Escribí cuántos kilos' : 'Escribí cuántas unidades')
    try {
      onGuardado(await productosApi.moverStock(producto.id, tipo, cantidad, motivo))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  // Botón de la "pestaña" ingreso / baja
  const pestana = (valor: TipoMovimientoStock, texto: string, icono: React.ReactNode, color: string) => (
    <button
      type="button"
      onClick={() => {
        setTipo(valor)
        setMotivo('')
      }}
      className={`flex items-center justify-center gap-2 rounded-lg p-2 text-sm font-medium transition-colors ${
        tipo === valor ? color : 'bg-superficie-alt text-texto-suave hover:bg-superficie-hover'
      }`}
    >
      {icono} {texto}
    </button>
  )

  return (
    <Modal titulo={producto.nombre} icono={<LuPackagePlus className="text-blue-600" />} onCerrar={onCancelar}>
      <form onSubmit={guardar} className="grid gap-3">
        <div className="grid grid-cols-2 gap-2">
          {pestana('ingreso', 'Ingreso', <LuPackagePlus />, 'bg-green-600 text-white')}
          {pestana('baja', 'Baja', <LuPackageMinus />, 'bg-red-600 text-white')}
        </div>

        <div>
          <label htmlFor="cantidad" className="mb-1 block text-sm text-texto-suave">
            {producto.porKilo
              ? tipo === 'ingreso'
                ? '¿Cuántos kilos entraron?'
                : '¿Cuántos kilos se dan de baja?'
              : tipo === 'ingreso'
                ? '¿Cuántas unidades entraron?'
                : '¿Cuántas unidades se dan de baja?'}
          </label>
          {producto.porKilo ? (
            <InputKilos id="cantidad" valor={cantidad} onChange={setCantidad} className="text-2xl" />
          ) : (
            <InputCantidad id="cantidad" valor={cantidad} onChange={setCantidad} className="text-2xl" />
          )}
        </div>

        {/* Vista previa: stock actual -> stock nuevo */}
        <p className="flex items-center justify-center gap-3 rounded-lg bg-superficie-alt p-2 tabular-nums">
          <span className="text-texto-suave">Stock: {formatearNumero(producto.stock)}</span>
          <LuArrowRight className="text-texto-tenue" />
          <b className={stockNuevo < 0 ? 'text-red-600 dark:text-red-400' : ''}>
            {formatearCantidad(Math.round(stockNuevo * 1000) / 1000)}
            {producto.porKilo && ' kg'}
          </b>
        </p>
        {stockNuevo < 0 && <Mensaje tipo="error" texto="El stock quedaría negativo. Revisá la cantidad." />}

        <div>
          <label htmlFor="motivo" className="mb-1 block text-sm text-texto-suave">
            Motivo <span className="text-texto-tenue">(opcional)</span>
          </label>
          <input
            id="motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={200}
            className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-2 outline-none focus:border-blue-600"
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {MOTIVOS[tipo].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMotivo(m)}
                className="rounded-full bg-superficie-alt px-3 py-1 text-xs hover:bg-superficie-hover"
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {error && <Mensaje tipo="error" texto={error} />}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancelar} className={boton.secundario}>
            <LuX /> Cancelar
          </button>
          <button type="submit" className={tipo === 'ingreso' ? boton.exito : boton.peligro}>
            <LuSave /> Guardar
          </button>
        </div>
      </form>
    </Modal>
  )
}
