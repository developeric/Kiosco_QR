// Historial de cambios de precio: una fila cada vez que cambia el precio de compra o el de venta de un producto.
import type { Consultable } from '../config/db.js'

export type OrigenCambioPrecio = 'edicion' | 'precio_rapido' | 'aumento' | 'excel'

// Si ninguno de los dos precios cambió, no anota nada. Se llama dentro de la misma transacción que cambia el precio,
// así el historial nunca queda distinto de lo que realmente pasó (y si se deshace, se deshace todo junto).
export async function registrarCambioPrecio(
  db: Consultable,
  d: { productoId: number; usuarioId: number; compraAntes: number; compraDespues: number; ventaAntes: number; ventaDespues: number; origen: OrigenCambioPrecio },
) {
  if (d.compraAntes === d.compraDespues && d.ventaAntes === d.ventaDespues) return
  await db.query(
    `INSERT INTO historial_precios (producto_id, usuario_id, compra_antes, compra_despues, venta_antes, venta_despues, origen)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [d.productoId, d.usuarioId, d.compraAntes, d.compraDespues, d.ventaAntes, d.ventaDespues, d.origen],
  )
}
