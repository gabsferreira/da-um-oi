// Junta tudo em docs/. Uso: node build.mjs (se mexeu em planeta/, rode antes: node planeta/build.mjs)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const at = p => new URL(p, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
mkdirSync(at('docs/'), { recursive: true });

// Letra dos títulos: Fredoka, livre (licença OFL junto).
copyFileSync(at('src/fredoka.woff2'), at('docs/fredoka.woff2'));
copyFileSync(at('src/fredoka-OFL.txt'), at('docs/fredoka-OFL.txt'));

// Com o esbuild da pasta planeta/ (npm i lá dentro), a página sai sem comentários nem espaços: um quarto mais leve.
const { transformSync } = await import('./planeta/node_modules/esbuild/lib/main.js').then(m => m.default || m, () => ({}));
if (!transformSync) console.log('Sem o esbuild: a página sai sem encolher. Pra encolher, rode npm i em planeta/.');
const small = (text, loader) => (transformSync ? transformSync(text, { loader, minify: true, legalComments: 'inline', target: ['es2022', 'safari16.4'] }).code.replace(/<\/script/gi, '<\\/script') : text);
const part = name => () => small(read(`src/${name}.js`), 'js');

const hash = text => createHash('sha256').update(text).digest('hex').slice(0, 10);
const planet = hash(read('docs/planeta.js'));
const html = read('src/index.html')
  .replace('/*CSS*/', () => small(read('src/style.css'), 'css'))
  .replace('/*GOSTOS*/', part('gostos'))
  .replace('/*AMIZADE*/', part('amizade'))
  .replace('/*BICHOS*/', part('bichos'))
  .replace('/*FESTAS*/', part('festas'))
  .replace('/*VISUAL*/', part('visual'))
  .replace('/*VONTADES*/', part('vontades'))
  .replace('/*VISITAS*/', part('visitas'))
  .replace('/*FIOS*/', part('fios')).replace('/*TEIA*/', part('teia')).replace('/*LUAS*/', part('luas')).replace('/*PONTES*/', part('pontes')).replace('/*CUMPLICES*/', part('cumplices')).replace('/*FOTO*/', part('foto'))
  .replace('/*LOGIC*/', part('logic'))
  .replace('/*POSTAL*/', part('postal'))
  .replace('/*TURMA*/', part('turma'))
  .replace('/*MAPA*/', part('mapa')).replace('/*BATISMO*/', part('batismo')).replace('/*GAVETA*/', part('gaveta')).replace('/*QUANDO*/', part('quando')).replace('/*RASCUNHO*/', part('rascunho'))
  .replace('/*ANO*/', part('ano'))
  .replace('/*BUSCA*/', part('busca'))
  .replace('/*JARDIM*/', part('jardim'))
  .replace('/*LEMBRANCA*/', part('lembranca'))
  .replace('/*CAPSULA*/', part('capsula'))
  .replace('/*CONTATOS*/', part('contatos'))
  .replace('/*COFRE*/', part('cofre'))
  .replace('/*CONVITE*/', part('convite'))
  .replace('/*FILME*/', part('filme')).replace('/*RITMO*/', part('ritmo')).replace('/*VOLTA*/', part('volta')).replace('/*GUARDA*/', part('guarda')).replace('/*ROLE*/', part('role')).replace('/*VIRADA*/', part('virada')).replace('/*SONHO*/', part('sonho')).replace('/*ALBUM*/', part('album')).replace('/*REGAR*/', part('regar')).replace('/*CORREIO*/', part('correio')).replace('/*FUSO*/', part('fuso')).replace('/*GAZETA*/', part('gazeta')).replace('/*CARTA*/', part('carta')).replace('/*ESTRELA*/', part('estrela')).replace('/*POTINHOS*/', part('potinhos')).replace('/*SACOLA*/', part('sacola')).replace('/*CARONA*/', part('carona')).replace('/*TERRENO*/', part('terreno'))
  .replace('/*TUTORIAL*/', part('tutorial'))
  .replace('/*SOM*/', part('som'))
  .replace('/*APP*/', () => small(read('src/app.js').replaceAll('/*PLANET*/', planet), 'js'));
writeFileSync(at('docs/index.html'), html);

// Ícone (src/icone.svg) e a capa que aparece quando alguém manda o link. As fotos saem do navegador: ver GUIA.md.
for (const f of ['icone.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'capa.jpg']) copyFileSync(at(`src/${f}`), at(`docs/${f}`));

writeFileSync(at('docs/app.webmanifest'), JSON.stringify({
  name: 'Mundim', short_name: 'Mundim', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone',
  description: 'Cada amigo é um mundim. Um oi faz ele florescer.', categories: ['lifestyle', 'social'],
  background_color: '#2b2163', theme_color: '#2b2163',
  icons: [192, 512].flatMap(s => ['any', 'maskable'].map(purpose => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose }))),
  // No Android, com o app instalado, o Mundim aparece na lista de compartilhar. O sw.js não deixa o texto sair do aparelho.
  share_target: { action: './', method: 'GET', params: { title: 'titulo', text: 'texto', url: 'link' } },
  shortcuts: [['Nova pessoa', '#/nova'], ['Cuidar de três amigos', '#/regar'], ['Jornalzinho do céu', '#/gazeta'], ['Datas', '#/datas'], ['Modo sonho', '#/sonho'], ['Seu ano no céu', '#/ano']].map(([name, to]) => ({ name, url: `./${to}`, icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] })),
}, null, 2));

const version = hash(html);
writeFileSync(at('docs/sw.js'), `const CACHE = 'da-um-oi-${version}';
const FILES = ['./', 'app.webmanifest', 'icone.svg', 'icon-192.png', 'fredoka.woff2', 'planeta.js?v=${planet}'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('da-um-oi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// O planeta e a letra nunca mudam dentro da mesma versão: vêm direto da cópia guardada, sem gastar internet.
// O resto: internet primeiro; se demorar mais de 3 segundos ou estiver offline, usa a cópia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/planeta\\.js\\?v=|\\.woff2$/.test(e.request.url)) { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); return; }
  // Algo compartilhado de outro app: o texto vem no endereço, então a página sai da cópia guardada e o servidor nem fica sabendo.
  if (e.request.mode === 'navigate' && /[?&](titulo|texto|link)=/.test(e.request.url)) { e.respondWith(caches.match('./').then(r => r || fetch('./'))); return; }
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined));
  const net = fetch(e.request);
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
});
`);
console.log('docs pronto', version);
