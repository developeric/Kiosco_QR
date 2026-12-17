// Ventana para cambiar el precio de un producto (se abre con el lápiz de venta rápida).
import { useState } from 'react'
import { LuPencil, LuSave, LuX } from 'react-icons/lu'
import * as productosApi from '../../api/productos.api'
import InputDinero from '../../components/InputDinero'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import type { Producto } from '../../types'
import { esTactil } from '../../utils/tactil'

interface Props {
  producto: Producto
  onCancelar: () => void
  onGuardado: (actualizado: Producto) => void
}

export default function EditarPrecioModal({ producto, onCancelar, onGuardado }: Props) {
  // El estado arranca con los precios actuales del producto.
  const [precioVenta, setPrecioVenta] = useState<number | null>(producto.precioVenta)
  const [precioCompra, setPrecioCompra] = useState<number | null>(producto.precioCompra)
  const [error, setError] = useState('')

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (precioVenta === null || precioCompra === null) {
      setError('Completá los dos precios')
      return
    }
    // window.confirm muestra un cartel del navegador con Aceptar / Cancelar.
    if (precioVenta < precioCompra && !window.confirm('El precio de venta es menor al de compra: se vendería a pérdida. ¿Guardar igual?')) {
      return
    }
    try {
      onGuardado(await productosApi.cambiarPrecios(producto.id, { precioCompra, precioVenta }))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <Modal titulo={producto.nombre} icono={<LuPencil className="text-blue-600" />}>
      <form onSubmit={guardar}>
        <label className="mb-1 block text-sm text-texto-suave">Precio de venta</label>
        <InputDinero valor={precioVenta} onChange={setPrecioVenta} autoFocus={!esTactil()} className="text-xl" />

        <label className="mt-3 mb-1 block text-sm text-texto-suave">Precio de compra (lo que te cuesta)</label>
        <InputDinero valor={precioCompra} onChange={setPrecioCompra} />

        {precioVenta !== null && precioCompra !== null && (
          <p className="mt-2 text-sm text-texto-suave">
            Ganancia por unidad: <b className="text-texto">{formatearPesos(precioVenta - precioCompra)}</b>
          </p>
        )}
        {error && <Mensaje tipo="error" texto={error} className="mt-2" />}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancelar} className={boton.secundario}>
            <LuX /> Cancelar
          </button>
          <button type="submit" className={boton.primario}>
            <LuSave /> Guardar
          </button>
        </div>
      </form>
    </Modal>
  )
}
