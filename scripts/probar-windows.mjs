// Prueba del kiosco ya instalado (la usa .github/workflows/probar-windows.yml en un Windows de verdad).
//   node scripts/probar-windows.mjs antes     -> crea datos, hace ventas y cierra un turno
//   node scripts/probar-windows.mjs despues   -> comprueba que los datos siguen ahí
const B = 'http://127.0.0.1:3000/api'
let tok = ''
const api = async (m, u, b) => {
  const r = await fetch(B + u, { method: m, headers: { ...(b ? { 'content-type': 'application/json' } : {}), ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: b ? JSON.stringify(b) : undefined })
  const t = await r.text()
  try { return { s: r.status, j: JSON.parse(t) } } catch { return { s: r.status, j: t } }
}
const exigir = (c, msg) => { if (!c) { console.error('FALLA: ' + msg); process.exit(1) } console.log('  ok: ' + msg) }
const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })

if (process.argv[2] === 'antes') {
  let x = await api('POST', '/auth/crear-dueno', { nombre: 'Dueño', pin: '1234', kiosco: { nombre: 'Kiosco Prueba', logo: null, whatsapp: '11 5555 0000' } })
  exigir(x.s === 201, 'crear dueño con los datos del local'); tok = x.j.token
  await api('POST', '/categorias', { nombre: 'Varios' })
  x = await api('POST', '/productos', { codigo: null, nombre: 'Alfajor', categoriaId: 1, precioCompra: 300, precioVenta: 500, stock: 100, stockMinimo: 2, ventaRapida: false, retornable: false, precioEnvase: 0, porKilo: false })
  exigir(x.s === 201, 'crear producto')
  x = await api('POST', '/productos', { codigo: null, nombre: 'Gomitas', categoriaId: 1, precioCompra: 5000, precioVenta: 9000, stock: 5.5, stockMinimo: 0.5, ventaRapida: false, retornable: false, precioEnvase: 0, porKilo: true })
  exigir(x.s === 201 && x.j.stock === 5.5, 'producto por kilo con decimales')
  exigir((await api('POST', '/turnos/abrir', { efectivoInicial: 1000 })).s === 201, 'abrir turno')
  let n = 0
  for (let i = 0; i < 25; i++) if ((await api('POST', '/ventas', { items: [{ productoId: 1, cantidad: 1 }], pago: { efectivo: 500 } })).s === 201) n++
  exigir(n === 25, '25 ventas')
  x = await api('POST', '/ventas', { items: [{ productoId: 2, cantidad: 0.333 }], pago: { efectivo: 2997 } })
  exigir(x.s === 201, 'venta por kilo (0,333 kg)')
  exigir((await api('POST', '/caja/movimientos', { tipo: 'gasto', monto: 100, motivo: 'Hielo' })).s === 201, 'gasto de caja')
  x = await api('POST', '/turnos/cerrar', { efectivoContado: 1000 + 12500 + 2997 - 100 })
  exigir(x.s === 200 && x.j.diferencia === 0, 'cerrar turno con la caja justa: ' + JSON.stringify(x.j).slice(0, 100))
  x = await api('GET', '/backup'); exigir(x.s === 200, 'descargar copia manual')
} else {
  let x = await api('POST', '/auth/login', { usuarioId: 1, pin: '1234' })
  exigir(x.s === 200, 'login con el PIN después del reinicio'); tok = x.j.token
  x = await api('GET', `/panel/ventas?desde=${hoy}&hasta=${hoy}&limite=100`)
  exigir(x.s === 200 && x.j.length === 26, 'las 26 ventas siguen guardadas (' + x.j.length + ')')
  x = await api('GET', '/productos')
  const stock = Object.fromEntries(x.j.map((p) => [p.nombre, p.stock]))
  exigir(stock.Alfajor === 75 && stock.Gomitas === 5.167, 'stock correcto ' + JSON.stringify(stock))
  x = await api('GET', '/config'); exigir(x.j.nombre === 'Kiosco Prueba', 'nombre del local guardado')
  x = await api('GET', '/config/whatsapp'); exigir(x.j.whatsapp === '5491155550000', 'WhatsApp guardado')
  x = await api('GET', `/panel/turnos?desde=${hoy}&hasta=${hoy}`); exigir(x.j.length === 1 && x.j[0].diferencia === 0, 'turno cerrado en el Panel')
}
