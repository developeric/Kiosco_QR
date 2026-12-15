import { conTransaccion, pool, type Consultable } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { registrarAuditoria } from './auditoria.service.js'

// "AS precioCompra" renombra las columnas al estilo de JavaScript (camelCase).
const CAMPOS = `id, codigo, nombre, categoria_id AS "categoriaId",
  precio_compra AS "precioCompra", precio_venta AS "precioVenta",
  stock, stock_minimo AS "stockMinimo", venta_rapida AS "ventaRapida"`

// Datos que se pueden editar de un producto (el stock NO: se cambia con movimientos, para dejar historial)
export interface DatosProducto {
  codigo: string | null
  nombre: string
  categoriaId: number | null
  precioCompra: number
  precioVenta: number
  stockMinimo: number
  ventaRapida: boolean
}

// Traduce los errores de la base que son "culpa del pedido" a mensajes claros.
function traducirErrorBase(error: any): never {
  // "never" = esta función nunca termina normal: siempre tira un error.
  if (error.code === '23505') throw new ErrorHttp(409, 'Ya existe un producto con ese código de barras')
  if (error.code === '23503') throw new ErrorHttp(400, 'La categoría elegida no existe') // clave foránea inválida
  throw error
}

export async function listarProductos() {
  const { rows } = await pool.query(`SELECT ${CAMPOS} FROM productos WHERE activo ORDER BY nombre`)
  return rows
}

async function buscarPorId(id: number, db: Consultable = pool) {
  const { rows } = await db.query(`SELECT ${CAMPOS} FROM productos WHERE id = $1 AND activo`, [id])
  if (rows.length === 0) throw new ErrorHttp(404, 'Producto no encontrado')
  return rows[0]
}

export async function buscarPorCodigo(codigo: string) {
  const { rows } = await pool.query(`SELECT ${CAMPOS} FROM productos WHERE codigo = $1 AND activo`, [codigo])
  if (rows.length === 0) throw new ErrorHttp(404, 'Producto no encontrado')
  return rows[0]
}

// Crea el producto y, si arranca con stock, deja el movimiento "Stock inicial" en el historial.
export function crearProducto(datos: DatosProducto & { stock: number }, usuarioId: number) {
  return conTransaccion(async (db) => {
    // RETURNING devuelve la fila recién creada, así no hace falta otra consulta.
    const { rows } = await db
      .query(
        `INSERT INTO productos (codigo, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, venta_rapida)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${CAMPOS}`,
        [
          datos.codigo,
          datos.nombre,
          datos.categoriaId,
          datos.precioCompra,
          datos.precioVenta,
          datos.stock,
          datos.stockMinimo,
          datos.ventaRapida,
        ],
      )
      .catch(traducirErrorBase)
    const producto = rows[0]

    if (datos.stock > 0) {
      await db.query(
        `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, motivo)
         VALUES ($1, $2, 'compra', $3, 'Stock inicial')`,
        [producto.id, usuarioId, datos.stock],
      )
    }
    await registrarAuditoria(
      { usuarioId, accion: 'producto_creado', entidad: 'productos', entidadId: producto.id, detalle: { nombre: producto.nombre, stock: datos.stock } },
      db,
    )
    return producto
  })
}

export function editarProducto(id: number, datos: DatosProducto, usuarioId: number) {
  return conTransaccion(async (db) => {
    const anterior = await buscarPorId(id, db)

    const { rows } = await db
      .query(
        `UPDATE productos
         SET codigo = $1, nombre = $2, categoria_id = $3, precio_compra = $4, precio_venta = $5,
             stock_minimo = $6, venta_rapida = $7, actualizado_en = now()
         WHERE id = $8 RETURNING ${CAMPOS}`,
        [
          datos.codigo,
          datos.nombre,
          datos.categoriaId,
          datos.precioCompra,
          datos.precioVenta,
          datos.stockMinimo,
          datos.ventaRapida,
          id,
        ],
      )
      .catch(traducirErrorBase)
    const actualizado = rows[0]

    // Para la auditoría guardamos solo lo que cambió: { precioVenta: { antes: 100, despues: 150 } }
    // "keyof DatosProducto" = cualquiera de los nombres de propiedad de DatosProducto.
    const cambios: Record<string, { antes: unknown; despues: unknown }> = {}
    for (const campo of Object.keys(datos) as (keyof DatosProducto)[]) {
      if (anterior[campo] !== actualizado[campo]) cambios[campo] = { antes: anterior[campo], despues: actualizado[campo] }
    }
    if (Object.keys(cambios).length > 0) {
      await registrarAuditoria(
        { usuarioId, accion: 'producto_editado', entidad: 'productos', entidadId: id, detalle: { nombre: actualizado.nombre, cambios } },
        db,
      )
    }
    return actualizado
  })
}

// "undefined" en un precio = no se cambia. (Lo usa el lápiz de venta rápida.)
export async function cambiarPrecios(
  productoId: number,
  precios: { precioCompra?: number; precioVenta?: number },
  usuarioId: number,
) {
  const anterior = await buscarPorId(productoId)

  // COALESCE($1, precio_compra): si no mandaron un precio nuevo, deja el que estaba.
  const { rows } = await pool.query(
    `UPDATE productos
     SET precio_compra = COALESCE($1, precio_compra),
         precio_venta  = COALESCE($2, precio_venta),
         actualizado_en = now()
     WHERE id = $3 RETURNING ${CAMPOS}`,
    [precios.precioCompra ?? null, precios.precioVenta ?? null, productoId],
  )
  await registrarAuditoria({
    usuarioId,
    accion: 'precio_modificado',
    entidad: 'productos',
    entidadId: productoId,
    detalle: {
      antes: { compra: anterior.precioCompra, venta: anterior.precioVenta },
      despues: { compra: rows[0].precioCompra, venta: rows[0].precioVenta },
    },
  })
  return rows[0]
}

// Ingreso de mercadería (suma) o baja por rotura/vencimiento/pérdida (resta).
// Queda en movimientos_stock con el motivo, así se sabe POR QUÉ cambió el stock.
export type TipoMovimiento = 'ingreso' | 'baja'

export function moverStock(id: number, tipo: TipoMovimiento, cantidad: number, motivo: string | null, usuarioId: number) {
  return conTransaccion(async (db) => {
    await buscarPorId(id, db) // 404 si no existe o está dado de baja
    const diferencia = tipo === 'ingreso' ? cantidad : -cantidad

    const { rows } = await db.query(`UPDATE productos SET stock = stock + $1 WHERE id = $2 RETURNING ${CAMPOS}`, [
      diferencia,
      id,
    ])
    await db.query(
      `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, motivo) VALUES ($1, $2, $3, $4, $5)`,
      // En la base: 'compra' = entra mercadería, 'ajuste' = baja manual
      [id, usuarioId, tipo === 'ingreso' ? 'compra' : 'ajuste', diferencia, motivo],
    )
    await registrarAuditoria(
      {
        usuarioId,
        accion: tipo === 'ingreso' ? 'stock_ingreso' : 'stock_baja',
        entidad: 'productos',
        entidadId: id,
        detalle: { nombre: rows[0].nombre, cantidad: diferencia, stockNuevo: rows[0].stock, motivo },
      },
      db,
    )
    return rows[0]
  })
}

// "Borrar" un producto = darlo de baja (activo = false). No se borra de verdad
// porque las ventas viejas lo siguen referenciando.
export async function desactivarProducto(id: number, usuarioId: number) {
  const producto = await buscarPorId(id)
  await pool.query('UPDATE productos SET activo = FALSE, actualizado_en = now() WHERE id = $1', [id])
  await registrarAuditoria({
    usuarioId,
    accion: 'producto_desactivado',
    entidad: 'productos',
    entidadId: id,
    detalle: { nombre: producto.nombre },
  })
  return { ok: true }
}
