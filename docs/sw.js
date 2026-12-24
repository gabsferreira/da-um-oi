const CACHE = 'da-um-oi-665049901e';
const FILES = ['./', 'app.webmanifest', 'icone.svg', 'icon-192.png', 'fredoka.woff2', 'planeta.js?v=acb8435e97'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('da-um-oi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// O planeta e a letra nunca mudam dentro da mesma versão: vêm direto da cópia guardada, sem gastar internet.
// O resto: internet primeiro; se demorar mais de 3 segundos ou estiver offline, usa a cópia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/planeta\.js\?v=|\.woff2$/.test(e.request.url)) { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); return; }
  // Algo compartilhado de outro app: o texto vem no endereço, então a página sai da cópia guardada e o servidor nem fica sabendo.
  if (e.request.mode === 'navigate' && /[?&](titulo|texto|link)=/.test(e.request.url)) { e.respondWith(caches.match('./').then(r => r || fetch('./'))); return; }
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined));
  const net = fetch(e.request);
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
});
