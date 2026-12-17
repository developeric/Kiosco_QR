import type { Request, Response } from 'express'
import * as productosService from '../services/productos.service.js'
import * as excelService from '../services/excel.service.js'
import * as importacionService from '../services/importacion.service.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'
import { leerMonto, MENSAJE_MONTO_INVALIDO } from '../utils/dinero.js'
import { CANTIDAD_MAXIMA, leerCantidad, leerCantidadConDecimales, leerId } from '../utils/numeros.js'

// toLocaleString('fr-FR') separa los miles con espacios: 999 999 999
const MAXIMO = CANTIDAD_MAXIMA.toLocaleString('fr-FR')
const MENSAJE_CANTIDAD = `tiene que ser un número entero entre 0 y ${MAXIMO}`

// Lee el id de la URL (/productos/:id) o corta con 400.
function idDeLaUrl(req: Request) {
  const id = leerId(req.params.id)
  if (id === null) throw new ErrorHttp(400, 'Id de producto inválido')
  return id
}

// Valida los datos del formulario de producto (crear y editar usan los mismos).
function leerDatosProducto(body: any): productosService.DatosProducto {
  // ?. y ?? evitan errores si el campo no vino: String(undefined ?? '') = ''
  const nombre = String(body.nombre ?? '').trim()
  const codigo = String(body.codigo ?? '').trim()
  const precioCompra = leerMonto(body.precioCompra)
  const precioVenta = leerMonto(body.precioVenta)
  // El aviso de stock bajo lleva decimales solo si es por kilo (0,5 kg); si no, es entero
  const porKilo = Boolean(body.porKilo)
  const stockMinimo = body.stockMinimo === undefined || Number(body.stockMinimo) === 0 ? 0 : porKilo ? leerCantidadConDecimales(body.stockMinimo) : leerCantidad(body.stockMinimo)
  const categoriaId = body.categoriaId === null || body.categoriaId === undefined ? null : leerId(body.categoriaId)

  if (!nombre) throw new ErrorHttp(400, 'El nombre es obligatorio')
  if (nombre.length > 120) throw new ErrorHttp(400, 'El nombre puede tener hasta 120 caracteres')
  if (codigo.length > 30) throw new ErrorHttp(400, 'El código puede tener hasta 30 caracteres')
  if (precioCompra === null || precioVenta === null) throw new ErrorHttp(400, `Precios: ${MENSAJE_MONTO_INVALIDO}`)
  if (stockMinimo === null) throw new ErrorHttp(400, `Stock mínimo: ${MENSAJE_CANTIDAD}`)
  if (body.categoriaId != null && categoriaId === null) throw new ErrorHttp(400, 'Categoría inválida')
  const retornable = Boolean(body.retornable)
  const precioEnvase = retornable ? leerMonto(body.precioEnvase) : 0
  if (precioEnvase === null) throw new ErrorHttp(400, `Envase: ${MENSAJE_MONTO_INVALIDO}`)

  return {
    nombre,
    codigo: codigo || null, // vacío = producto sin código
    categoriaId,
    precioCompra,
    precioVenta,
    stockMinimo,
    ventaRapida: Boolean(body.ventaRapida),
    retornable,
    precioEnvase,
    porKilo,
  }
}

export async function listar(_req: Request, res: Response) {
  res.json(await productosService.listarProductos())
}

export async function buscarPorCodigo(req: Request, res: Response) {
  // req.params lee los parámetros de la URL (/codigo/:codigo).
  res.json(await productosService.buscarPorCodigo(String(req.params.codigo)))
}

export async function crear(req: Request, res: Response) {
  const datos = leerDatosProducto(req.body)
  // Por kilo el stock inicial puede tener decimales (12,5 kg); si no, tiene que ser entero
  const stock =
    req.body.stock === undefined || Number(req.body.stock) === 0
      ? 0
      : datos.porKilo
        ? leerCantidadConDecimales(req.body.stock)
        : leerCantidad(req.body.stock)
  if (stock === null) throw new ErrorHttp(400, `Stock inicial: ${MENSAJE_CANTIDAD}`)

  // el "!" le dice a TS: "sé que no es undefined" (lo garantiza requiereLogin)
  res.status(201).json(await productosService.crearProducto({ ...datos, stock }, req.usuario!.id)) // 201 = "creado"
}

export async function editar(req: Request, res: Response) {
  res.json(await productosService.editarProducto(idDeLaUrl(req), leerDatosProducto(req.body), req.usuario!.id))
}

export async function cambiarPrecios(req: Request, res: Response) {
  // undefined = no lo mandaron (queda como estaba). Si lo mandaron, tiene que ser válido.
  const precioCompra = req.body.precioCompra === undefined ? undefined : leerMonto(req.body.precioCompra)
  const precioVenta = req.body.precioVenta === undefined ? undefined : leerMonto(req.body.precioVenta)
  if (precioCompra === null || precioVenta === null) throw new ErrorHttp(400, `Precios: ${MENSAJE_MONTO_INVALIDO}`)

  res.json(await productosService.cambiarPrecios(idDeLaUrl(req), { precioCompra, precioVenta }, req.usuario!.id))
}

// body: { tipo: 'ingreso' | 'baja', cantidad: 24, motivo?: 'Llegó el proveedor' }
export async function moverStock(req: Request, res: Response) {
  const { tipo } = req.body
  // Con decimales (kilos) o entera: el servicio avisa si el producto no es por kilo y llegó una cantidad con coma
  const cantidad = leerCantidadConDecimales(req.body.cantidad)
  const motivo = String(req.body.motivo ?? '').trim().slice(0, 200) || null

  if (tipo !== 'ingreso' && tipo !== 'baja') throw new ErrorHttp(400, 'Tipo de movimiento inválido')
  if (cantidad === null) throw new ErrorHttp(400, 'La cantidad tiene que ser un número mayor que 0 (hasta 3 decimales si es por kilo)')

  res.json(await productosService.moverStock(idDeLaUrl(req), tipo, cantidad, motivo, req.usuario!.id))
}

export async function desactivar(req: Request, res: Response) {
  res.json(await productosService.desactivarProducto(idDeLaUrl(req), req.usuario!.id))
}

// GET /api/productos/exportar -> descarga el inventario como .xlsx
export async function exportarExcel(_req: Request, res: Response) {
  const archivo = await excelService.exportarInventario()
  const fecha = new Date().toISOString().slice(0, 10) // "2026-12-15"
  // Estos headers le dicen al navegador que es un archivo de Excel y que lo descargue con ese nombre.
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="inventario-${fecha}.xlsx"`)
  res.send(archivo)
}

// POST /api/productos/importar?simular=true -> el body es el archivo .xlsx tal cual
export async function importarExcel(req: Request, res: Response) {
  // express.raw (ver la ruta) deja el archivo en req.body como Buffer (bytes).
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new ErrorHttp(400, 'No llegó ningún archivo')

  const simular = req.query.simular === 'true'
  const filas = await excelService.leerExcel(req.body)
  const resultado = await importacionService.importarInventario(filas, req.usuario!.id, simular)

  // Si se pidió guardar de verdad y había errores, respondemos 400 (no se guardó nada).
  if (!simular && resultado.resumen.errores > 0) {
    return res.status(400).json({ error: 'El archivo tiene errores: no se importó nada', ...resultado })
  }
  res.json(resultado)
}

// POST /api/productos/aumento?simular=true
// body: { porcentaje: 8, categoriaId: null, aplicarA: 'venta', redondeo: 10 }
export async function aumentarPrecios(req: Request, res: Response) {
  const porcentaje = Number(req.body.porcentaje)
  const categoriaId = req.body.categoriaId == null || req.body.categoriaId === '' ? null : leerId(req.body.categoriaId)
  const { aplicarA } = req.body
  const redondeo = Number(req.body.redondeo ?? 0)

  if (!Number.isFinite(porcentaje) || porcentaje === 0 || porcentaje < -90 || porcentaje > 500) {
    throw new ErrorHttp(400, 'El porcentaje tiene que ser distinto de 0, entre -90 y 500')
  }
  if (req.body.categoriaId != null && req.body.categoriaId !== '' && categoriaId === null) throw new ErrorHttp(400, 'Categoría inválida')
  if (!['venta', 'compra', 'ambos'].includes(aplicarA)) throw new ErrorHttp(400, 'Elegí a qué precio aplicar el aumento')
  if (![0, 10, 50, 100].includes(redondeo)) throw new ErrorHttp(400, 'Redondeo inválido')

  const simular = req.query.simular === 'true'
  res.json(await productosService.aumentarPrecios({ porcentaje, categoriaId, aplicarA, redondeo }, req.usuario!.id, simular))
}
