import { descargar, pedir } from './cliente'
import { superponerProductos } from '../offline/operaciones'
import type { DatosProducto, OpcionesAumento, Producto, ResultadoAumento, ResultadoImportacion, TipoMovimientoStock } from '../types'

// Con el stock ya descontado por lo vendido sin conexión y todavía sin subir
export const listar = async () => superponerProductos(await pedir<Producto[]>('/productos'))

// ----- Solo el dueño -----

// "&" combina tipos: todos los datos del producto + el stock inicial.
export const crear = (datos: DatosProducto & { stock: number }) =>
  pedir<Producto>('/productos', { method: 'POST', body: datos })

export const editar = (id: number, datos: DatosProducto) =>
  pedir<Producto>(`/productos/${id}`, { method: 'PUT', body: datos })

// Partial<...> hace que todas las propiedades sean opcionales: se puede mandar solo una.
export const cambiarPrecios = (productoId: number, precios: Partial<{ precioCompra: number; precioVenta: number }>) =>
  pedir<Producto>(`/productos/${productoId}/precios`, { method: 'PATCH', body: precios })

export const moverStock = (id: number, tipo: TipoMovimientoStock, cantidad: number, motivo: string) =>
  pedir<Producto>(`/productos/${id}/stock`, { method: 'POST', body: { tipo, cantidad, motivo } })

export const desactivar = (id: number) => pedir<{ ok: boolean }>(`/productos/${id}`, { method: 'DELETE' })

// ----- Excel -----

export const exportarExcel = () => {
  const fecha = new Date().toISOString().slice(0, 10) // "2026-12-15"
  return descargar('/productos/exportar', `inventario-${fecha}.xlsx`)
}

// simular = true -> vista previa (no guarda nada) | false -> importa de verdad
export const importarExcel = (archivo: File, simular: boolean) =>
  pedir<ResultadoImportacion>(`/productos/importar?simular=${simular}`, { method: 'POST', archivo })

// Aumento masivo: simular = true -> vista previa (no guarda nada)
export const aumentarPrecios = (opciones: OpcionesAumento, simular: boolean) =>
  pedir<ResultadoAumento>(`/productos/aumento?simular=${simular}`, { method: 'POST', body: opciones })
