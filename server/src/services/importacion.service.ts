// Importa el inventario desde un Excel.
//
// Paso 1: valida TODAS las filas sin tocar la base. Si alguna tiene error, no se guarda nada.
// Paso 2: aplica los cambios dentro de una transacción.
//   - En modo "simular" (vista previa) al final hace ROLLBACK: se deshace todo, pero ya sabemos
//     exactamente qué iba a pasar con cada fila. Así la vista previa nunca miente.
//   - En modo real hace COMMIT.
import type { PoolClient } from 'pg'
import { pool } from '../config/db.js'
import { leerMonto } from '../utils/dinero.js'
import { CANTIDAD_MAXIMA, KILOS_MAXIMOS } from '../utils/numeros.js'
import { registrarAuditoria } from './auditoria.service.js'
import { registrarCambioPrecio } from './historialPrecios.service.js'
import type { FilaExcel, ValorCelda } from './excel.service.js'

export type Accion = 'nuevo' | 'actualizado' | 'reactivado' | 'sin cambios' | 'error'

export interface ResultadoFila {
  fila: number
  nombre: string
  accion: Accion
  detalle?: string
}

// Una fila ya validada y convertida a los tipos correctos.
// null en stock/stockMinimo/ventaRapida/categoria = "vino vacío": en productos existentes no se toca.
interface FilaValida {
  fila: number
  codigo: string | null
  nombre: string
  categoria: string | null
  precioCompra: number
  precioVenta: number
  stock: number | null
  stockMinimo: number | null
  ventaRapida: boolean | null
  porKilo: boolean | null
}

const MOTIVO = 'Importación desde Excel'

// ---------- Conversión de valores del Excel ----------

// Acepta 1500.5 (número), "1500,50", "1.500,50", "$ 1 500" (texto).
function montoDesdeExcel(valor: ValorCelda): number | null {
  if (typeof valor !== 'string') return leerMonto(valor)
  let s = valor.replace(/[\s$]/g, '')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.') // "1.500,50" -> "1500.50"
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '') // "1.500" -> "1500" (punto de miles)
  return leerMonto(s)
}

// Stock y stock mínimo: acepta 12, "12", "1.200" (miles), "2,5" y 2.5 (kilos). Devuelve hasta 3 decimales, o null si no es un número válido.
// Si tiene decimales o no, se decide después según el producto sea por kilo o no.
function cantidadDesdeExcel(valor: ValorCelda): number | null {
  let n: number
  if (typeof valor === 'string') {
    let s = valor.replace(/\s/g, '')
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.') // "1.200,5" -> "1200.5"
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '') // "1.200" -> 1200 (punto de miles)
    if (!/^\d+(\.\d+)?$/.test(s)) return null
    n = Number(s)
  } else if (typeof valor === 'number') n = valor
  else return null
  if (!Number.isFinite(n) || n < 0 || n > CANTIDAD_MAXIMA) return null
  return Math.round(n * 1000) / 1000
}

function siNoDesdeExcel(valor: ValorCelda): boolean | null | 'invalido' {
  if (valor === null) return null
  const texto = String(valor).trim().toLowerCase()
  if (['si', 'sí', 's', 'x', 'true', '1', 'yes', 'verdadero'].includes(texto)) return true
  if (['no', 'n', 'false', '0', 'falso'].includes(texto)) return false
  return 'invalido'
}

// ---------- Paso 1: validar ----------

function validarFilas(filas: FilaExcel[]) {
  const validas: FilaValida[] = []
  const errores: ResultadoFila[] = []
  const codigosVistos = new Map<string, number>() // código -> fila donde apareció primero

  for (const { fila, valores } of filas) {
    const problemas: string[] = []
    const nombre = valores.nombre === null ? '' : String(valores.nombre).trim()
    const codigo = valores.codigo === null ? null : String(valores.codigo).trim() || null
    const categoria = valores.categoria === null ? null : String(valores.categoria).trim() || null
    const precioCompra = montoDesdeExcel(valores.precioCompra)
    const precioVenta = montoDesdeExcel(valores.precioVenta)
    const stock = valores.stock === null ? null : cantidadDesdeExcel(valores.stock)
    const stockMinimo = valores.stockMinimo === null ? null : cantidadDesdeExcel(valores.stockMinimo)
    const ventaRapida = siNoDesdeExcel(valores.ventaRapida)
    const porKilo = siNoDesdeExcel(valores.porKilo)

    if (!nombre) problemas.push('falta el nombre')
    else if (nombre.length > 120) problemas.push('el nombre es muy largo (máximo 120)')
    if (codigo && codigo.length > 30) problemas.push('el código es muy largo (máximo 30)')
    if (categoria && categoria.length > 50) problemas.push('la categoría es muy larga (máximo 50)')
    if (precioCompra === null) problemas.push('precio de compra inválido o vacío')
    if (precioVenta === null) problemas.push('precio de venta inválido o vacío')
    if (valores.stock !== null && stock === null) problemas.push('stock inválido (tiene que ser un número, 0 o más)')
    if (valores.stockMinimo !== null && stockMinimo === null) problemas.push('stock mínimo inválido')
    if (ventaRapida === 'invalido') problemas.push('venta rápida tiene que ser "Sí" o "No"')
    if (porKilo === 'invalido') problemas.push('por kilo tiene que ser "Sí" o "No"')
    if (codigo) {
      const anterior = codigosVistos.get(codigo)
      if (anterior) problemas.push(`el código ${codigo} está repetido (también en la fila ${anterior})`)
      else codigosVistos.set(codigo, fila)
    }

    if (problemas.length > 0) {
      errores.push({ fila, nombre: nombre || '(sin nombre)', accion: 'error', detalle: problemas.join('; ') })
    } else {
      // Acá TypeScript no sabe que ya validamos; el "!" y el "as" se lo aseguran.
      validas.push({
        fila,
        codigo,
        nombre,
        categoria,
        precioCompra: precioCompra!,
        precioVenta: precioVenta!,
        stock,
        stockMinimo,
        ventaRapida: ventaRapida as boolean | null,
        porKilo: porKilo as boolean | null,
      })
    }
  }
  return { validas, errores }
}

// ---------- Paso 2: aplicar ----------

async function aplicarFilas(db: PoolClient, filas: FilaValida[], usuarioId: number): Promise<ResultadoFila[]> {
  // Cargamos todo de una vez (en vez de una consulta por fila): es mucho más rápido.
  const categorias = await db.query('SELECT id, nombre FROM categorias')
  const idCategoria = new Map<string, number>(categorias.rows.map((c) => [c.nombre.toLowerCase(), c.id]))
  const nombreDeCategoria = new Map<number, string>(categorias.rows.map((c) => [c.id, c.nombre.trim().toLowerCase()]))

  const productos = await db.query(
    `SELECT id, codigo, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, venta_rapida, activo, retornable, por_kilo
     FROM productos`,
  )
  const porCodigo = new Map(productos.rows.filter((p) => p.codigo).map((p) => [p.codigo, p]))
  // Por nombre: primero entre los activos; si no está, entre los dados de baja (para reactivarlo).
  const porNombre = new Map(productos.rows.filter((p) => p.activo).map((p) => [p.nombre.toLowerCase(), p]))
  const porNombreDadoDeBaja = new Map(productos.rows.filter((p) => !p.activo).map((p) => [p.nombre.toLowerCase(), p]))

  // Busca el producto que corresponde a una fila del Excel:
  // 1) por código  2) si no hay match por código, por nombre — pero solo si ese producto
  //    NO tiene código (caso: "le agregué el código en el Excel a un producto que no tenía").
  const buscarExistente = (f: FilaValida) => {
    const nombre = f.nombre.toLowerCase()
    if (f.codigo) {
      const porCod = porCodigo.get(f.codigo)
      if (porCod) return porCod
      const mismoNombre = porNombre.get(nombre)
      return mismoNombre && !mismoNombre.codigo ? mismoNombre : undefined
    }
    return porNombre.get(nombre) ?? porNombreDadoDeBaja.get(nombre)
  }

  // Devuelve el id de la categoría; si no existe, la crea.
  const obtenerCategoria = async (nombre: string | null): Promise<number | null> => {
    if (!nombre) return null
    const existente = idCategoria.get(nombre.toLowerCase())
    if (existente) return existente
    const { rows } = await db.query(
      `INSERT INTO categorias (nombre) VALUES ($1)
       ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre RETURNING id`,
      [nombre],
    )
    idCategoria.set(nombre.toLowerCase(), rows[0].id)
    nombreDeCategoria.set(rows[0].id, nombre.trim().toLowerCase())
    return rows[0].id
  }

  // Registra el cambio de stock en el historial (si hubo cambio)
  const registrarMovimiento = async (productoId: number, diferencia: number) => {
    if (diferencia === 0) return
    await db.query(
      `INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, motivo) VALUES ($1, $2, $3, $4, $5)`,
      [productoId, usuarioId, diferencia > 0 ? 'compra' : 'ajuste', diferencia, MOTIVO],
    )
  }

  // Reglas del producto por kilo (las mismas que el formulario): no en Bebidas, y solo ahí los decimales.
  // Devuelve el problema, o null si está bien.
  const revisarKilos = (f: FilaValida, porKilo: boolean, categoriaId: number | null, stock: number | null, minimo: number | null) => {
    if (porKilo && categoriaId !== null && nombreDeCategoria.get(categoriaId) === 'bebidas') return 'las bebidas no se venden por kilo'
    if (porKilo) {
      if ((stock ?? 0) > KILOS_MAXIMOS || (minimo ?? 0) > KILOS_MAXIMOS) return `el stock por kilo puede llegar hasta ${KILOS_MAXIMOS} kg`
    } else if (!Number.isInteger(stock ?? 0) || !Number.isInteger(minimo ?? 0)) {
      return 'stock y stock mínimo tienen que ser enteros (con decimales solo si el producto es "Por kilo")'
    }
    return null
  }

  const resultados: ResultadoFila[] = []

  for (const f of filas) {
    const existente = buscarExistente(f)
    const categoriaId = await obtenerCategoria(f.categoria)

    // La categoría y el "por kilo" que va a tener el producto al terminar la fila
    const categoriaFinal = existente && f.categoria === null ? existente.categoria_id : categoriaId
    const porKiloFinal = f.porKilo ?? (existente ? existente.por_kilo : false)
    const problema = revisarKilos(f, porKiloFinal, categoriaFinal, f.stock ?? (existente ? existente.stock : 0), f.stockMinimo ?? (existente ? existente.stock_minimo : 0))
    if (problema) {
      resultados.push({ fila: f.fila, nombre: f.nombre, accion: 'error', detalle: problema })
      continue
    }

    // ----- Producto nuevo -----
    if (!existente) {
      const stock = f.stock ?? 0
      const { rows } = await db.query(
        `INSERT INTO productos (codigo, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, venta_rapida, por_kilo)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [f.codigo, f.nombre, categoriaId, f.precioCompra, f.precioVenta, stock, f.stockMinimo ?? 0, f.ventaRapida ?? false, porKiloFinal],
      )
      await registrarMovimiento(rows[0].id, stock)
      // Lo agregamos a los mapas: si el mismo nombre aparece más abajo, se actualiza este y no se duplica.
      if (f.codigo) porCodigo.set(f.codigo, rows[0])
      porNombre.set(f.nombre.toLowerCase(), rows[0])
      resultados.push({ fila: f.fila, nombre: f.nombre, accion: 'nuevo', detalle: `stock ${stock}` })
      continue // pasa a la siguiente fila
    }

    // ----- Producto existente: comparamos campo por campo -----
    const nuevo = {
      codigo: f.codigo ?? existente.codigo, // si la fila trae código se usa; si no, queda el que tenía
      nombre: f.nombre,
      categoria_id: f.categoria === null ? existente.categoria_id : categoriaId,
      precio_compra: f.precioCompra,
      precio_venta: f.precioVenta,
      stock_minimo: f.stockMinimo ?? existente.stock_minimo,
      venta_rapida: f.ventaRapida ?? existente.venta_rapida,
      por_kilo: porKiloFinal,
      // El envase retornable es solo de Bebidas: si pasa a otra categoría (o a por kilo) deja de serlo
      retornable: existente.retornable && !porKiloFinal && nombreDeCategoria.get(categoriaFinal as number) === 'bebidas',
    }
    const nombresCampos: Record<keyof typeof nuevo, string> = {
      codigo: 'código',
      nombre: 'nombre',
      categoria_id: 'categoría',
      precio_compra: 'precio de compra',
      precio_venta: 'precio de venta',
      stock_minimo: 'stock mínimo',
      venta_rapida: 'venta rápida',
      por_kilo: 'por kilo',
      retornable: 'retornable',
    }
    const cambios = (Object.keys(nuevo) as (keyof typeof nuevo)[])
      .filter((campo) => nuevo[campo] !== existente[campo])
      .map((campo) => nombresCampos[campo])
    const stockNuevo = f.stock ?? existente.stock
    if (stockNuevo !== existente.stock) cambios.push(`stock ${existente.stock} → ${stockNuevo}`)

    if (cambios.length === 0 && existente.activo) {
      resultados.push({ fila: f.fila, nombre: f.nombre, accion: 'sin cambios' })
      continue
    }

    await db.query(
      `UPDATE productos
       SET codigo = $1, nombre = $2, categoria_id = $3, precio_compra = $4, precio_venta = $5, stock_minimo = $6,
           venta_rapida = $7, stock = $8, por_kilo = $9, retornable = $10,
           precio_envase = CASE WHEN $10 THEN precio_envase ELSE 0 END, activo = TRUE, actualizado_en = now()
       WHERE id = $11`,
      [
        nuevo.codigo,
        nuevo.nombre,
        nuevo.categoria_id,
        nuevo.precio_compra,
        nuevo.precio_venta,
        nuevo.stock_minimo,
        nuevo.venta_rapida,
        stockNuevo,
        nuevo.por_kilo,
        nuevo.retornable,
        existente.id,
      ],
    )
    await registrarMovimiento(existente.id, stockNuevo - existente.stock)
    await registrarCambioPrecio(db, { productoId: existente.id, usuarioId, compraAntes: existente.precio_compra, compraDespues: nuevo.precio_compra, ventaAntes: existente.precio_venta, ventaDespues: nuevo.precio_venta, origen: 'excel' })

    resultados.push({
      fila: f.fila,
      nombre: f.nombre,
      // Si estaba dado de baja y vuelve a aparecer en el Excel, se reactiva.
      accion: existente.activo ? 'actualizado' : 'reactivado',
      detalle: cambios.join(', ') || undefined,
    })
    // Actualizamos el "existente" (y los mapas) por si el producto aparece de nuevo más abajo
    Object.assign(existente, nuevo, { stock: stockNuevo, activo: true })
    if (existente.codigo) porCodigo.set(existente.codigo, existente)
    porNombre.set(f.nombre.toLowerCase(), existente)
  }

  return resultados
}

// ---------- Función principal ----------

export async function importarInventario(filas: FilaExcel[], usuarioId: number, simular: boolean) {
  const { validas, errores } = validarFilas(filas)

  const armarRespuesta = (resultados: ResultadoFila[]) => ({
    simulacion: simular,
    resumen: {
      filasLeidas: filas.length,
      nuevos: resultados.filter((r) => r.accion === 'nuevo').length,
      actualizados: resultados.filter((r) => r.accion === 'actualizado').length,
      reactivados: resultados.filter((r) => r.accion === 'reactivado').length,
      sinCambios: resultados.filter((r) => r.accion === 'sin cambios').length,
      errores: resultados.filter((r) => r.accion === 'error').length,
    },
    // Ordenadas por número de fila, como en el Excel
    filas: resultados.sort((a, b) => a.fila - b.fila),
  })

  // Si hay errores no se aplica nada: se devuelven solo los errores, para corregirlos en el Excel.
  // Antes se prueba el resto de las filas en una transacción que se deshace, para mostrar TAMBIÉN los errores que
  // dependen de lo que ya hay en la base (por kilo, categoría): así se corrigen todos juntos y no de a uno.
  if (errores.length > 0) {
    const prueba = await pool.connect()
    try {
      await prueba.query('BEGIN')
      const fallas = (await aplicarFilas(prueba, validas, usuarioId)).filter((r) => r.accion === 'error')
      return armarRespuesta([...errores, ...fallas])
    } finally {
      await prueba.query('ROLLBACK').catch(() => {})
      prueba.release()
    }
  }

  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    const resultados = await aplicarFilas(db, validas, usuarioId)
    // Reglas que dependen del producto que ya existe (por kilo, categoría): si alguna falla, no se guarda nada
    const fallas = resultados.filter((r) => r.accion === 'error')
    if (fallas.length > 0) {
      await db.query('ROLLBACK')
      return armarRespuesta(fallas)
    }
    const respuesta = armarRespuesta(resultados)

    if (simular) {
      await db.query('ROLLBACK') // vista previa: deshacemos todo
    } else {
      await registrarAuditoria(
        { usuarioId, accion: 'inventario_importado', entidad: 'productos', detalle: respuesta.resumen },
        db,
      )
      await db.query('COMMIT')
    }
    return respuesta
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    db.release()
  }
}
