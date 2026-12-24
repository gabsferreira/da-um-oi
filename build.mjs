// Junta tudo em docs/. Uso: node build.mjs (se mexeu em planeta/, rode antes: node planeta/build.mjs)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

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
  .replace('/*VISUAL*/', () => read('src/visual.js'))
  .replace('/*VONTADES*/', () => read('src/vontades.js'))
  .replace('/*VISITAS*/', () => read('src/visitas.js'))
  .replace('/*LOGIC*/', () => read('src/logic.js'))
  .replace('/*POSTAL*/', () => read('src/postal.js'))
  .replace('/*ANO*/', () => read('src/ano.js'))
  .replace('/*BUSCA*/', () => read('src/busca.js'))
  .replace('/*JARDIM*/', () => read('src/jardim.js'))
  .replace('/*CAPSULA*/', () => read('src/capsula.js'))
  .replace('/*CONTATOS*/', () => read('src/contatos.js'))
  .replace('/*SOM*/', () => read('src/som.js'))
  .replace('/*APP*/', () => read('src/app.js').replaceAll('/*PLANET*/', planet));
writeFileSync(at('docs/index.html'), html);

// Ícone (src/icone.svg) e a capa que aparece quando alguém manda o link. As fotos saem do navegador: ver GUIA.md.
for (const f of ['icone.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'capa.jpg']) copyFileSync(at(`src/${f}`), at(`docs/${f}`));

writeFileSync(at('docs/app.webmanifest'), JSON.stringify({
  name: 'Mundim', short_name: 'Mundim', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone',
  description: 'Cada amigo é um mundim. Um oi faz ele florescer.', categories: ['lifestyle', 'social'],
  background_color: '#2b2163', theme_color: '#2b2163',
  icons: [192, 512].flatMap(s => ['any', 'maskable'].map(purpose => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose }))),
  shortcuts: [['Nova pessoa', '#/nova'], ['Datas', '#/datas']].map(([name, to]) => ({ name, url: `./${to}`, icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] })),
}, null, 2));

const version = hash(html);
writeFileSync(at('docs/sw.js'), `const CACHE = 'da-um-oi-${version}';
const FILES = ['./', 'app.webmanifest', 'icone.svg', 'icon-192.png', 'icon-512.png', 'fredoka.woff2', 'planeta.js?v=${planet}'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('da-um-oi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// O planeta e a letra nunca mudam dentro da mesma versão: vêm direto da cópia guardada, sem gastar internet.
// O resto: internet primeiro; se demorar mais de 3 segundos ou estiver offline, usa a cópia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/planeta\\.js\\?v=|\\.woff2$/.test(e.request.url)) { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); return; }
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined));
  const net = fetch(e.request);
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
});
`);
console.log('docs pronto', version);
