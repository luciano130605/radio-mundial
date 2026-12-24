// Lo completa vite.config.ts al compilar. Guarda la app, nunca las radios ni las respuestas del directorio.
const CAJA = 'radio-mundial-__VERSION__'
const ARCHIVOS = __ARCHIVOS__

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CAJA).then((caja) => caja.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cajas) => Promise.all(cajas.filter((c) => c.startsWith('radio-mundial-') && c !== CAJA).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  )
})

// La página se pide primero a la red, así nadie queda con una versión vieja; si no hay red, sale de la caja.
async function pagina(pedido) {
  try {
    const r = await fetch(pedido, { signal: AbortSignal.timeout(4000) })
    if (r.ok) return r
  } catch {}
  return (await caches.match('/', { cacheName: CAJA })) ?? Response.error()
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return // radios y directorio: directo a la red
  if (request.mode === 'navigate') e.respondWith(pagina(request))
  else e.respondWith(caches.match(request, { cacheName: CAJA }).then((r) => r ?? fetch(request)))
})
