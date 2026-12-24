// Junta tudo em docs/. Uso: node build.mjs (se mexeu em planeta/, rode antes: node planeta/build.mjs)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync, crc32 } from 'node:zlib';

const at = p => new URL(p, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
mkdirSync(at('docs/'), { recursive: true });

// Letra dos títulos: Fredoka, livre (licença OFL junto).
copyFileSync(at('src/fredoka.woff2'), at('docs/fredoka.woff2'));
copyFileSync(at('src/fredoka-OFL.txt'), at('docs/fredoka-OFL.txt'));

const hash = text => createHash('sha256').update(text).digest('hex').slice(0, 10);
const planet = hash(read('docs/planeta.js'));
const html = read('src/index.html')
  .replace('/*CSS*/', () => read('src/style.css'))
  .replace('/*GOSTOS*/', () => read('src/gostos.js'))
  .replace('/*AMIZADE*/', () => read('src/amizade.js'))
  .replace('/*FESTAS*/', () => read('src/festas.js'))
  .replace('/*LOGIC*/', () => read('src/logic.js'))
  .replace('/*SOM*/', () => read('src/som.js'))
  .replace('/*APP*/', () => read('src/app.js').replaceAll('/*PLANET*/', planet));
writeFileSync(at('docs/index.html'), html);

// Ícone: você no centro, um amigo em órbita.
const png = size => {
  const u = size / 100, rows = [];
  const cover = (d, r) => Math.max(0, Math.min(1, r - d + 0.5));
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const dc = Math.hypot(x + .5 - 50 * u, y + .5 - 50 * u), df = Math.hypot(x + .5 - 69 * u, y + .5 - 31 * u);
      let px = [255, 179, 191];
      const paint = (color, a) => { px = px.map((v, i) => v + (color[i] - v) * a); };
      paint([217, 121, 138], cover(Math.abs(dc - 27 * u), 1.6 * u));
      paint([13, 92, 68], cover(dc, 13 * u));
      paint([255, 200, 61], cover(df, 9.5 * u));
      px.forEach((v, i) => { row[1 + x * 3 + i] = Math.round(v); });
    }
    rows.push(row);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
};
for (const s of [192, 512]) writeFileSync(at(`docs/icon-${s}.png`), png(s));

writeFileSync(at('docs/app.webmanifest'), JSON.stringify({
  name: 'Mundim', short_name: 'Mundim', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone',
  background_color: '#fdf6f1', theme_color: '#fdf6f1',
  icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })),
}, null, 2));

const version = hash(html);
writeFileSync(at('docs/sw.js'), `const CACHE = 'da-um-oi-${version}';
const FILES = ['./', 'app.webmanifest', 'icon-192.png', 'icon-512.png', 'fredoka.woff2', 'planeta.js?v=${planet}'];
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
`);
console.log('docs pronto', version);
