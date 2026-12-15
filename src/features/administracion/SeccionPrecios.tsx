// Aumento (o rebaja) masivo de precios, con vista previa antes de aplicar.
import { useEffect, useState } from 'react'
import { LuEye, LuPercent, LuTriangleAlert } from 'react-icons/lu'
import * as categoriasApi from '../../api/categorias.api'
import * as productosApi from '../../api/productos.api'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import { formatearPesos } from '../../utils/dinero'
import type { Categoria, OpcionesAumento, ResultadoAumento } from '../../types'

const SELECT = 'w-full rounded-lg border-2 border-borde bg-superficie p-2'

export default function SeccionPrecios() {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [porcentaje, setPorcentaje] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [aplicarA, setAplicarA] = useState<OpcionesAumento['aplicarA']>('ambos')
  const [redondeo, setRedondeo] = useState<OpcionesAumento['redondeo']>(10)
  const [vistaPrevia, setVistaPrevia] = useState<ResultadoAumento | null>(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => {
    categoriasApi.listar().then(setCategorias).catch(() => {})
  }, [])

  // Cualquier cambio en el formulario invalida la vista previa anterior
  useEffect(() => setVistaPrevia(null), [porcentaje, categoriaId, aplicarA, redondeo])

  const opciones = (): OpcionesAumento => ({
    porcentaje: Number(porcentaje.replace(',', '.')),
    categoriaId: categoriaId ? Number(categoriaId) : null,
    aplicarA,
    redondeo,
  })

  const verVistaPrevia = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setOk('')
    try {
      setVistaPrevia(await productosApi.aumentarPrecios(opciones(), true))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const aplicar = async () => {
    const o = opciones()
    const donde = o.categoriaId ? categorias.find((c) => c.id === o.categoriaId)?.nombre : 'todos los productos'
    if (!window.confirm(`¿Aplicar ${o.porcentaje > 0 ? '+' : ''}${o.porcentaje}% a ${donde}? Cambia ${vistaPrevia?.cantidad} precios.`)) return
    try {
      const r = await productosApi.aumentarPrecios(o, false)
      setOk(`Listo: se actualizaron ${r.cantidad} productos.`)
      setVistaPrevia(null)
      setPorcentaje('')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const numero = Number(porcentaje.replace(',', '.'))

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form onSubmit={verVistaPrevia} className="grid content-start gap-3">
        <div>
          <label htmlFor="porcentaje" className="mb-1 block text-sm text-texto-suave">
            Porcentaje (negativo para bajar precios)
          </label>
          <div className="relative">
            <input
              id="porcentaje"
              value={porcentaje}
              onChange={(e) => setPorcentaje(e.target.value.replace(/[^\d,.-]/g, ''))}
              inputMode="decimal"
              placeholder="Ej: 8"
              className="w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 pr-9 text-right text-xl outline-none focus:border-blue-600"
            />
            <LuPercent className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-texto-tenue" />
          </div>
        </div>
        <div>
          <label htmlFor="cat" className="mb-1 block text-sm text-texto-suave">
            ¿A qué productos?
          </label>
          <select id="cat" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className={SELECT}>
            <option value="">Todos los productos</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                Solo {c.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="aplicar" className="mb-1 block text-sm text-texto-suave">
            ¿Qué precio?
          </label>
          <select id="aplicar" value={aplicarA} onChange={(e) => setAplicarA(e.target.value as OpcionesAumento['aplicarA'])} className={SELECT}>
            <option value="ambos">Compra y venta (aumentó el proveedor)</option>
            <option value="venta">Solo el de venta</option>
            <option value="compra">Solo el de compra</option>
          </select>
        </div>
        <div>
          <label htmlFor="redondeo" className="mb-1 block text-sm text-texto-suave">
            Redondear para arriba
          </label>
          <select id="redondeo" value={redondeo} onChange={(e) => setRedondeo(Number(e.target.value) as OpcionesAumento['redondeo'])} className={SELECT}>
            <option value={0}>No redondear</option>
            <option value={10}>A $10 (ej: $1 543 → $1 550)</option>
            <option value={50}>A $50 (ej: $1 543 → $1 550)</option>
            <option value={100}>A $100 (ej: $1 543 → $1 600)</option>
          </select>
        </div>
        <button type="submit" disabled={!numero} className={boton.secundario}>
          <LuEye /> Ver vista previa
        </button>
        {error && <Mensaje tipo="error" texto={error} />}
        {ok && <Mensaje tipo="ok" texto={ok} />}
      </form>

      <div>
        {!vistaPrevia ? (
          <p className="rounded-lg bg-superficie-alt p-4 text-sm text-texto-suave">
            Elegí el porcentaje y tocá "Ver vista previa": vas a ver cómo quedan los precios antes de cambiar nada.
          </p>
        ) : (
          <>
            <p className="mb-2 text-sm">
              Cambian <b>{vistaPrevia.cantidad}</b> productos:
            </p>
            <div className="max-h-72 overflow-y-auto rounded-lg border border-borde">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-superficie-alt text-texto-suave">
                  <tr>
                    <th className="px-2 py-1 text-left">Producto</th>
                    <th className="px-2 text-right">Venta antes</th>
                    <th className="px-2 text-right">Venta después</th>
                  </tr>
                </thead>
                <tbody>
                  {vistaPrevia.cambios.map((c) => (
                    <tr key={c.id} className="border-t border-borde">
                      <td className="px-2 py-1">{c.nombre}</td>
                      <td className="px-2 text-right text-texto-suave tabular-nums">{formatearPesos(c.antes.venta)}</td>
                      <td className="px-2 text-right font-medium tabular-nums">{formatearPesos(c.despues.venta)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {vistaPrevia.cantidad > 0 ? (
              <button onClick={aplicar} className={`${numero < 0 ? boton.peligro : boton.exito} mt-3 w-full`}>
                <LuTriangleAlert /> Aplicar a {vistaPrevia.cantidad} productos
              </button>
            ) : (
              <p className="mt-2 text-sm text-texto-tenue">No hay productos para cambiar.</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
