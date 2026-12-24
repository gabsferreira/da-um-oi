const CACHE = 'da-um-oi-8890bf2a9f';
const FILES = ['./', 'app.webmanifest', 'icon-192.png', 'icon-512.png', 'fredoka.woff2', 'planeta.js?v=8a8f23caed'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('da-um-oi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Internet primeiro; se demorar mais de 3 segundos ou estiver offline, usa a cópia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined));
  const net = fetch(e.request);
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
});
