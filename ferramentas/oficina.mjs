// Oficina: uma cópia de teste do app, separada do link publicado e com os dados de teste dela.
// Uso: node ferramentas/oficina.mjs [porta]. Rode de novo depois de cada build; Ctrl+C fecha.
// Na página de teste dá pra escolher o que o morador faz: window.__force = 'pipa' (nomes em planeta/src/rotina.js: CHORES e ROOM).
// Um POST em /salva?n=nome guarda a imagem na pasta de teste. É assim que ferramentas/capa.js entrega a capa.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url)), port = Number(process.argv[2]) || 18950;
if (!existsSync(join(repo, 'planeta/node_modules/esbuild'))) { console.error('Falta o esbuild. Rode antes: npm install --prefix planeta'); process.exit(1); }
const { build } = createRequire(join(repo, 'planeta/build.mjs'))('esbuild');
const room = mkdtempSync(join(tmpdir(), 'mundim-oficina-')), docs = join(room, 'docs'), pics = join(room, 'imagens');
cpSync(join(repo, 'docs'), docs, { recursive: true }); mkdirSync(pics);

// Os ganchos: trocas pequenas no código do planeta, só nesta cópia. Se o trecho mudou de lugar, a oficina avisa em vez de fingir que funcionou.
const HOOKS = {
  'rotina.js': [['rnd) => {\n  const fit', 'rnd) => {\n  if (window.__force) return window.__force;\n  const fit']],
  'morador.js': [['? rnd() < 0.7 :', '? window.__force || rnd() < 0.7 :'], ['night() && dice', '!window.__force && night() && dice'], ['if (fresh < 0.8 && dice < 0.35)', 'if (!window.__force && fresh < 0.8 && dice < 0.35)']],
  'casa.js': [['!awake && bedtime()', '!awake && !window.__force && bedtime()'], ['if (hour && !mate && rnd() <', 'if (hour && !mate && (window.__force || rnd() <'], [': 0.5)) { busy(ctx)', ': 0.5))) { busy(ctx)']],
};
const lost = [], hook = { name: 'ganchos', setup(b) {
  b.onLoad({ filter: /planeta[\\/]src[\\/](rotina|morador|casa)\.js$/ }, a => {
    let text = readFileSync(a.path, 'utf8'); const file = a.path.split(/[\\/]/).at(-1);
    for (const [from, to] of HOOKS[file]) { if (!text.includes(from)) lost.push(`${file}: ${from}`); text = text.replace(from, to); }
    return { contents: text, loader: 'js' };
  });
} };
const made = await build({ entryPoints: [join(repo, 'planeta/src/cartao.js')], bundle: true, minify: true, format: 'iife', target: ['es2022', 'safari16.4'], write: false, globalName: 'Planetinha', plugins: [hook] });
writeFileSync(join(docs, 'planeta.js'), made.outputFiles[0].text);
if (lost.length) console.warn(`Ganchos sem lugar (window.__force pode falhar):\n  ${lost.join('\n  ')}`);
cpSync(join(repo, 'ferramentas/capa.js'), join(docs, 'capa-oficina.js'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const LIMIT = 20 * 1024 * 1024;
createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), say = (code, text) => { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8' }); res.end(text); };
  if (req.method === 'POST' && url.pathname === '/salva') {
    const name = (url.searchParams.get('n') || 'imagem').replace(/[^\w-]/g, '').slice(0, 40) || 'imagem', bits = []; let size = 0;
    req.on('data', b => { size += b.length; if (size > LIMIT) { say(413, 'grande demais'); req.destroy(); } else bits.push(b); });
    req.on('end', () => { if (size > LIMIT) return; const data = Buffer.concat(bits), path = join(pics, `${name}.${data[0] === 0x89 ? 'png' : 'jpg'}`); writeFileSync(path, data); console.log('imagem em', path); say(200, 'ok'); });
    return;
  }
  // Só o que está na pasta de teste, e só pra este computador.
  let path; try { path = normalize(join(docs, decodeURIComponent(url.pathname))); } catch { return say(400, 'endereço estranho'); }
  if (path !== docs && !path.startsWith(docs + sep)) return say(404, 'nada aqui');
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) return say(404, 'nada aqui');
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(path));
}).listen(port, '127.0.0.1', () => console.log(`Oficina aberta em http://127.0.0.1:${port}/\nPasta de teste: ${room}`))
  .on('error', e => { console.error(e.code === 'EADDRINUSE' ? `A porta ${port} está ocupada. Tente: node ferramentas/oficina.mjs ${port + 1}` : e.message); process.exit(1); });
