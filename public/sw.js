// Service worker mínimo de la caja: solo existe para que el navegador permita instalar la app.
// No guarda nada: cada pedido va directo a internet (la caja necesita datos al día).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
