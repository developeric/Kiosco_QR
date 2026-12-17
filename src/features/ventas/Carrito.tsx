// Tabla con los productos de la venta en curso.
import { LuMinus, LuPlus, LuScanBarcode, LuTrash2 } from 'react-icons/lu'
import { formatearPesos } from '../../utils/dinero'
import { precioFinal } from '../../utils/envase'
import type { ItemCarrito } from '../../types'

interface Props {
  items: ItemCarrito[]
  onCambiarCantidad: (productoId: number, diferencia: number) => void
  onQuitar: (productoId: number) => void
  onCambiarEnvase: (productoId: number, traeEnvase: boolean) => void
  resaltado?: { id: number; n: number } | null // el último producto agregado (n cambia en cada toque, para repetir el destello)
}

const BOTON_CANTIDAD = 'inline-flex h-8 w-8 items-center justify-center rounded bg-superficie-alt hover:bg-superficie-hover'

// "Trae envase": tildado (lo normal) = el cliente trae el suyo, no se cobra. Destildado = se suma el envase al precio.
function TraeEnvase({ item, onCambiar, id }: { item: ItemCarrito; onCambiar: Props['onCambiarEnvase']; id: string }) {
  if (!item.retornable) return null
  return (
    <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
      <input id={id} type="checkbox" checked={item.traeEnvase !== false} onChange={(e) => onCambiar(item.productoId, e.target.checked)} className="h-5 w-5 accent-blue-600" />
      Trae envase
    </label>
  )
}

export default function Carrito({ items, onCambiarCantidad, onQuitar, onCambiarEnvase, resaltado }: Props) {
  const claseFila = (id: number) => (resaltado?.id === id ? 'destello' : '')
  if (items.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-2 text-texto-tenue">
        <LuScanBarcode className="text-5xl" />
        <p className="text-center">Escaneá un código o buscá por nombre para empezar la venta</p>
      </div>
    )
  }

  const hayRetornables = items.some((i) => i.retornable)

  return (
    <>
      {/* Celular: una tarjeta por producto (la tabla no entra en una pantalla angosta) */}
      <ul className="mt-4 divide-y divide-borde sm:hidden">
        {items.map((item) => (
          <li key={`${item.productoId}-${resaltado?.id === item.productoId ? resaltado.n : 0}`} className={`py-2 ${claseFila(item.productoId)}`}>
            {/* Línea 1: producto y subtotal. Línea 2: cantidad, precio unitario y quitar. Compacta, para que entren más productos sobre la barra de cobro */}
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 font-medium">{item.nombre}</p>
              <p className="shrink-0 text-lg font-bold tabular-nums">{formatearPesos(precioFinal(item) * item.cantidad)}</p>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onCambiarCantidad(item.productoId, -1)}
                  aria-label="Quitar uno"
                  className={`${BOTON_CANTIDAD} h-11 w-11`}
                >
                  <LuMinus />
                </button>
                <span className="inline-block w-9 text-center text-lg">{item.cantidad}</span>
                <button
                  onClick={() => onCambiarCantidad(item.productoId, 1)}
                  aria-label="Agregar uno"
                  className={`${BOTON_CANTIDAD} h-11 w-11`}
                >
                  <LuPlus />
                </button>
                <span className="ml-2 text-sm text-texto-suave tabular-nums">× {formatearPesos(precioFinal(item))}</span>
              </div>
              <button
                onClick={() => onQuitar(item.productoId)}
                aria-label={`Quitar ${item.nombre} de la venta`}
                className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40"
              >
                <LuTrash2 />
              </button>
            </div>
            <TraeEnvase item={item} onCambiar={onCambiarEnvase} id={`envase-m-${item.productoId}`} />
          </li>
        ))}
      </ul>

      <table className="mt-4 hidden w-full text-left sm:table">
        <thead className="border-b border-borde text-sm text-texto-suave">
          <tr>
            <th className="py-2">Producto</th>
            <th className="text-center">Cantidad</th>
            {hayRetornables && <th className="text-center">Trae envase</th>}
            <th className="text-right">Precio</th>
            <th className="text-right">Subtotal</th>
            <th className="w-10"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={`${item.productoId}-${resaltado?.id === item.productoId ? resaltado.n : 0}`} className={`border-b border-borde ${claseFila(item.productoId)}`}>
              <td className="py-2">{item.nombre}</td>
              <td className="text-center">
                <button onClick={() => onCambiarCantidad(item.productoId, -1)} title="Quitar uno" className={BOTON_CANTIDAD}>
                  <LuMinus />
                </button>
                <span className="inline-block w-10 text-center">{item.cantidad}</span>
                <button onClick={() => onCambiarCantidad(item.productoId, 1)} title="Agregar uno" className={BOTON_CANTIDAD}>
                  <LuPlus />
                </button>
              </td>
              {hayRetornables && (
                <td className="text-center">
                  {item.retornable ? (
                    <input
                      type="checkbox"
                      checked={item.traeEnvase !== false}
                      onChange={(e) => onCambiarEnvase(item.productoId, e.target.checked)}
                      aria-label={`${item.nombre}: trae envase`}
                      className="h-5 w-5 accent-blue-600"
                    />
                  ) : (
                    <span className="text-texto-tenue">—</span>
                  )}
                </td>
              )}
              <td className="text-right tabular-nums">{formatearPesos(precioFinal(item))}</td>
              <td className="text-right font-medium tabular-nums">{formatearPesos(precioFinal(item) * item.cantidad)}</td>
              <td className="text-right">
                <button
                  onClick={() => onQuitar(item.productoId)}
                  title="Quitar de la venta"
                  aria-label={`Quitar ${item.nombre} de la venta`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40"
                >
                  <LuTrash2 />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
