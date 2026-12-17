// Custom hook con toda la lógica del carrito. La pantalla solo lo usa:
//   const carrito = useCarrito()
//   carrito.agregar(producto) / carrito.total / carrito.vaciar() ...
import { useState } from 'react'
import type { ItemCarrito, Producto } from '../../types'
import { precioFinal } from '../../utils/envase'

export function useCarrito() {
  const [items, setItems] = useState<ItemCarrito[]>([])

  // Agrega un producto. Si ya estaba, le suma 1 a la cantidad.
  const agregar = (producto: Producto) => {
    setItems((anterior) => {
      const existente = anterior.find((i) => i.productoId === producto.id)
      if (existente) {
        // .map devuelve un array NUEVO: en React nunca se modifica el estado directamente.
        return anterior.map((i) => (i.productoId === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i))
      }
      return [
        ...anterior,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          cantidad: 1,
          precioVenta: producto.precioVenta,
          ...(producto.retornable ? { retornable: true, precioEnvase: producto.precioEnvase, traeEnvase: false } : {}),
        },
      ]
    })
  }

  // Suma o resta cantidad. Si llega a 0, el producto se saca del carrito.
  const cambiarCantidad = (productoId: number, diferencia: number) => {
    setItems((anterior) =>
      anterior
        .map((i) => (i.productoId === productoId ? { ...i, cantidad: i.cantidad + diferencia } : i))
        .filter((i) => i.cantidad > 0),
    )
  }

  const quitar = (productoId: number) => setItems((anterior) => anterior.filter((i) => i.productoId !== productoId))

  // Vuelve a poner un producto que se sacó (para "Deshacer"); si ya estaba de nuevo, suma la cantidad.
  const restaurar = (item: ItemCarrito) =>
    setItems((anterior) =>
      anterior.some((i) => i.productoId === item.productoId)
        ? anterior.map((i) => (i.productoId === item.productoId ? { ...i, cantidad: i.cantidad + item.cantidad } : i))
        : [...anterior, item],
    )

  const vaciar = () => setItems([])

  // Bebida retornable: tildar si el cliente trae su envase (no se cobra)
  const cambiarEnvase = (productoId: number, traeEnvase: boolean) =>
    setItems((anterior) => anterior.map((i) => (i.productoId === productoId ? { ...i, traeEnvase } : i)))

  // Si cambia el precio de un producto que ya está en el carrito, lo actualizamos.
  const actualizarPrecio = (productoId: number, precioVenta: number) =>
    setItems((anterior) => anterior.map((i) => (i.productoId === productoId ? { ...i, precioVenta } : i)))

  // Valor calculado: se recalcula en cada render a partir de "items".
  const total = items.reduce((suma, i) => suma + precioFinal(i) * i.cantidad, 0)

  return { items, total, agregar, cambiarCantidad, quitar, restaurar, vaciar, actualizarPrecio, cambiarEnvase }
}
