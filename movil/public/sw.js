// Service worker mínimo: lo que hace que la web se pueda "instalar" y abra rápido.
// - Guarda en el celular los archivos de la app (pantallas, estilos, íconos).
// - NUNCA guarda datos de Supabase: las ventas siempre se piden en vivo (otro dominio).
// - Si no hay internet, la app abre igual y muestra un aviso en vez de datos.
const CACHE = 'kiosco-movil-v1'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  // Borra cachés de versiones viejas
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const pedido = event.request
  const url = new URL(pedido.url)
  if (pedido.method !== 'GET' || url.origin !== self.location.origin) return // Supabase y todo lo externo: directo

  // Páginas: primero internet (para tener siempre la última versión), y si falla, la guardada.
  if (pedido.mode === 'navigate') {
    event.respondWith(
      fetch(pedido)
        .then((resp) => {
          const copia = resp.clone()
          caches.open(CACHE).then((c) => c.put('/', copia))
          return resp
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  // Archivos (js, css, imágenes): los de /assets llevan un código en el nombre, así que si ya
  // están guardados sirven tal cual; el resto se actualiza en segundo plano.
  event.respondWith(
    caches.match(pedido).then((guardado) => {
      const red = fetch(pedido)
        .then((resp) => {
          if (resp.ok) {
            const copia = resp.clone()
            caches.open(CACHE).then((c) => c.put(pedido, copia))
          }
          return resp
        })
        .catch(() => guardado)
      return guardado ?? red
    }),
  )
})
