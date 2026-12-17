// Service worker de la caja: hace que la app ABRA sin internet.
// Guarda en el dispositivo los archivos de la aplicación (pantallas, íconos). NO guarda datos de la API:
// de los datos (productos, turno...) se encarga la propia app, que además sabe cuáles están desactualizados.
//   - Navegación (abrir la app / recargar): primero internet (así llegan las versiones nuevas); si no responde en 4 s, la copia guardada.
//   - Archivos de /assets (llevan un código en el nombre, nunca cambian): primero la copia guardada.
//   - Íconos y demás archivos fijos: copia guardada y se actualiza por detrás.
//   - /api: no se toca.
// Los servidores suelen responder "Vary: Origin": sin esto, la copia hecha al instalar no coincidiría con lo que pide la página.
const IGNORAR_VARY = { ignoreVary: true }
const VERSION = 'kiosco-v3'
const APP = VERSION + '-app'
const FIJOS = VERSION + '-fijos'

self.addEventListener('install', (e) => {
  // Se guarda de entrada TODO lo que la app necesita para abrir: el index.html y los archivos que nombra
  // (así funciona sin internet aunque sea la primera vez que se abre y todavía no se haya recargado).
  e.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(APP)
        const respuesta = await fetch('/', { cache: 'no-store' })
        const html = await respuesta.clone().text()
        await cache.put('/', respuesta)
        const archivos = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]))]
        await Promise.all(archivos.map((a) => cache.add(a).catch(() => {})))
      } catch {
        /* sin internet en este momento: se guardará en la próxima visita */
      }
    })(),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const nombre of await caches.keys()) {
        if (nombre.startsWith('kiosco-') && ![APP, FIJOS].includes(nombre)) await caches.delete(nombre)
      }
      await self.clients.claim()
    })(),
  )
})

const conTiempo = (pedido, ms) =>
  new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error('tardó')), ms)
    pedido.then(
      (r) => (clearTimeout(t), ok(r)),
      (e) => (clearTimeout(t), mal(e)),
    )
  })

self.addEventListener('fetch', (e) => {
  const pedido = e.request
  if (pedido.method !== 'GET') return
  const url = new URL(pedido.url)
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  // Abrir la app o recargar en cualquier pantalla (/caja, /panel...): siempre sirve el mismo index.html
  if (pedido.mode === 'navigate') {
    e.respondWith(
      (async () => {
        const cache = await caches.open(APP)
        try {
          const r = await conTiempo(fetch(pedido), 4000)
          if (r.ok) cache.put('/', r.clone())
          return r
        } catch {
          return (await cache.match('/', IGNORAR_VARY)) ?? Response.error()
        }
      })(),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(APP)
        const guardado = await cache.match(pedido, IGNORAR_VARY)
        if (guardado) return guardado
        const r = await fetch(pedido)
        if (r.ok) cache.put(pedido, r.clone())
        return r
      })(),
    )
    return
  }

  e.respondWith(
    (async () => {
      const cache = await caches.open(FIJOS)
      const guardado = await cache.match(pedido, IGNORAR_VARY)
      const red = fetch(pedido)
        .then((r) => (r.ok && cache.put(pedido, r.clone()), r))
        .catch(() => undefined)
      return guardado ?? (await red) ?? Response.error()
    })(),
  )
})
