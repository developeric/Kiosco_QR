// Lectura y escritura de archivos Excel (.xlsx) del inventario, con la librería exceljs.
// El mismo formato sirve para exportar y para importar: se puede exportar, editar en Excel
// y volver a importar.
import ExcelJS from 'exceljs'
import { pool } from '../config/db.js'
import { ErrorHttp } from '../utils/ErrorHttp.js'

// Columnas del archivo. "as const" hace que TypeScript recuerde los textos exactos
// (no solo "string"), así podemos sacar el tipo Clave de abajo.
export const COLUMNAS = [
  { clave: 'codigo', titulo: 'Código', ancho: 18 },
  { clave: 'nombre', titulo: 'Nombre', ancho: 38 },
  { clave: 'categoria', titulo: 'Categoría', ancho: 16 },
  { clave: 'precioCompra', titulo: 'Precio compra', ancho: 15 },
  { clave: 'precioVenta', titulo: 'Precio venta', ancho: 15 },
  { clave: 'stock', titulo: 'Stock', ancho: 10 },
  { clave: 'stockMinimo', titulo: 'Stock mínimo', ancho: 14 },
  { clave: 'ventaRapida', titulo: 'Venta rápida', ancho: 14 },
  { clave: 'porKilo', titulo: 'Por kilo', ancho: 11 },
] as const

// Clave = 'codigo' | 'nombre' | 'categoria' | ... (sale automáticamente de COLUMNAS)
export type Clave = (typeof COLUMNAS)[number]['clave']
export type ValorCelda = string | number | boolean | null

// Una fila leída del Excel: número de fila (para los mensajes de error) y sus valores.
export interface FilaExcel {
  fila: number
  valores: Record<Clave, ValorCelda>
}

const COLUMNAS_OBLIGATORIAS: Clave[] = ['nombre', 'precioCompra', 'precioVenta']
const MAX_FILAS = 5000
const NOMBRE_HOJA = 'Inventario'

// "Código" -> "codigo": minúsculas, sin tildes y sin espacios de más.
// Así la columna se reconoce aunque la escriban "codigo", "CÓDIGO" o "Código ".
const normalizarTitulo = (texto: string) =>
  texto
    .normalize('NFD') // separa las letras de sus tildes: "ó" -> "o" + "´"
    .replace(/[̀-ͯ]/g, '') // y borra las tildes
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

// ---------------------------------------------------------------------
// EXPORTAR
// ---------------------------------------------------------------------
export async function exportarInventario(): Promise<Buffer> {
  const { rows } = await pool.query(
    `SELECT p.codigo, p.nombre, c.nombre AS categoria, p.precio_compra, p.precio_venta,
            p.stock, p.stock_minimo, p.venta_rapida, p.por_kilo
     FROM productos p LEFT JOIN categorias c ON c.id = p.categoria_id
     WHERE p.activo
     ORDER BY p.nombre`,
  )

  const libro = new ExcelJS.Workbook()
  libro.creator = 'Sistema Kiosco'
  const hoja = libro.addWorksheet(NOMBRE_HOJA, {
    views: [{ state: 'frozen', ySplit: 1 }], // la fila de títulos queda fija al bajar
  })

  hoja.columns = COLUMNAS.map((c) => ({ header: c.titulo, key: c.clave, width: c.ancho }))

  for (const p of rows) {
    hoja.addRow({
      codigo: p.codigo ?? '',
      nombre: p.nombre,
      categoria: p.categoria ?? '',
      precioCompra: p.precio_compra,
      precioVenta: p.precio_venta,
      stock: p.stock,
      stockMinimo: p.stock_minimo,
      ventaRapida: p.venta_rapida ? 'Sí' : 'No',
      porKilo: p.por_kilo ? 'Sí' : 'No',
    })
  }

  // Formatos: el código como TEXTO (si no, Excel muestra 7790001000011 como 7,79E+12),
  // y los precios con separador de miles y 2 decimales.
  hoja.getColumn('codigo').numFmt = '@'
  hoja.getColumn('precioCompra').numFmt = '#,##0.00'
  hoja.getColumn('precioVenta').numFmt = '#,##0.00'

  // Fila de títulos en negrita con fondo azul
  const titulos = hoja.getRow(1)
  titulos.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  titulos.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }
  hoja.autoFilter = { from: 'A1', to: `I${Math.max(rows.length + 1, 1)}` } // flechitas para filtrar

  // Segunda hoja con instrucciones para quien edite el archivo
  const ayuda = libro.addWorksheet('Instrucciones')
  ayuda.getColumn(1).width = 100
  ;[
    'Cómo importar este archivo',
    '',
    '• Podés editar, agregar o borrar filas en la hoja "Inventario" y volver a importarla.',
    '• Si una fila tiene Código y ya existe un producto con ese código, se ACTUALIZA. Si no existe, se CREA.',
    '• Si una fila no tiene Código, se busca por Nombre: si existe se actualiza, si no se crea.',
    '• Obligatorios: Nombre, Precio compra y Precio venta.',
    '• Stock: es la cantidad que hay HOY. Si cambia, queda registrado como movimiento "Importación desde Excel".',
    '  Si lo dejás vacío, en productos existentes no se toca.',
    '• Venta rápida: "Sí" o "No".',
    '• Por kilo: "Sí" si se vende por peso (el precio de venta es el de 1 kg y el stock está en kilos, con coma: 2,5). Las bebidas no pueden ser por kilo.',
    '  Solo los productos por kilo aceptan decimales en Stock y Stock mínimo; el resto, números enteros. Si lo dejás vacío, en productos existentes no se toca.',
    '• Si la categoría no existe, se crea sola.',
    '• Borrar una fila del Excel NO borra el producto: para eso usá "Dar de baja" en la app.',
    '• Antes de guardar, la app muestra una vista previa con lo que va a cambiar y los errores por fila.',
  ].forEach((linea, i) => {
    ayuda.getCell(i + 1, 1).value = linea
    if (i === 0) ayuda.getCell(1, 1).font = { bold: true, size: 14 }
  })

  // writeBuffer arma el archivo en memoria. Buffer.from lo convierte al tipo de Node.
  return Buffer.from(await libro.xlsx.writeBuffer())
}

// ---------------------------------------------------------------------
// LEER (para importar)
// ---------------------------------------------------------------------

// exceljs puede devolver distintos tipos de valor según lo que tenga la celda
// (fórmulas, texto con formato, links...). Esto lo convierte a algo simple.
function valorSimple(valor: ExcelJS.CellValue): ValorCelda {
  if (valor === null || valor === undefined) return null
  if (typeof valor === 'string') return valor.trim() === '' ? null : valor.trim()
  if (typeof valor === 'number' || typeof valor === 'boolean') return valor
  if (valor instanceof Date) return null // no usamos fechas
  if (typeof valor === 'object') {
    if ('result' in valor) return valorSimple(valor.result as ExcelJS.CellValue) // fórmula: usamos el resultado
    if ('richText' in valor) return valorSimple(valor.richText.map((t) => t.text).join('')) // texto con formato
    if ('text' in valor) return valorSimple(valor.text as string) // link
  }
  return null
}

export async function leerExcel(archivo: Buffer): Promise<FilaExcel[]> {
  const libro = new ExcelJS.Workbook()
  try {
    // "as any": los tipos de exceljs esperan un Buffer de otra versión; en la práctica funciona igual.
    await libro.xlsx.load(archivo as any)
  } catch {
    throw new ErrorHttp(400, 'El archivo no es un Excel válido. Guardalo como .xlsx y probá de nuevo.')
  }

  // Usa la hoja "Inventario"; si no existe, la primera hoja del archivo.
  const hoja = libro.getWorksheet(NOMBRE_HOJA) ?? libro.worksheets[0]
  if (!hoja) throw new ErrorHttp(400, 'El archivo no tiene hojas')

  // Fila 1 = títulos. Armamos "número de columna -> clave" según el texto de cada título.
  const porTitulo = new Map(COLUMNAS.map((c) => [normalizarTitulo(c.titulo), c.clave]))
  const columnaDe = new Map<Clave, number>()
  hoja.getRow(1).eachCell((celda, numeroColumna) => {
    const clave = porTitulo.get(normalizarTitulo(String(valorSimple(celda.value) ?? '')))
    if (clave) columnaDe.set(clave, numeroColumna)
  })

  const faltan = COLUMNAS_OBLIGATORIAS.filter((c) => !columnaDe.has(c))
  if (faltan.length > 0) {
    const nombres = faltan.map((c) => COLUMNAS.find((x) => x.clave === c)!.titulo)
    throw new ErrorHttp(400, `Faltan columnas en la primera fila: ${nombres.join(', ')}. Usá el archivo de "Exportar" como modelo.`)
  }

  const filas: FilaExcel[] = []
  hoja.eachRow((fila, numeroFila) => {
    if (numeroFila === 1) return // saltamos los títulos
    const valores = {} as Record<Clave, ValorCelda>
    for (const { clave } of COLUMNAS) {
      const col = columnaDe.get(clave)
      valores[clave] = col ? valorSimple(fila.getCell(col).value) : null
    }
    // Filas totalmente vacías se ignoran (pasa mucho al borrar contenido en Excel)
    if (Object.values(valores).every((v) => v === null)) return
    filas.push({ fila: numeroFila, valores })
  })

  if (filas.length === 0) throw new ErrorHttp(400, 'El archivo no tiene productos (la hoja está vacía)')
  if (filas.length > MAX_FILAS) throw new ErrorHttp(400, `El archivo tiene demasiadas filas (máximo ${MAX_FILAS})`)
  return filas
}
