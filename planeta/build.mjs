// Junta o planeta: docs/planeta.js (usado pelo app) e entrega/planetinha.html (teste solto). Uso: node planeta/build.mjs
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
const bundle = async (entry, extra = {}) => (await build({ entryPoints: [at(entry).pathname], bundle: true, minify: true, format: 'iife', target: ['es2022', 'safari16.4'], write: false, legalComments: 'inline', ...extra })).outputFiles[0].text;
const card = await bundle('src/cartao.js', { globalName: 'Planetinha' });
writeFileSync(at('../docs/planeta.js'), card);
const js = (await bundle('src/tela.js')).replace(/<\/script/gi, '<\\/script');
const html = read('src/index.html').replace('/*CSS*/', () => read('src/style.css')).replace('/*APP*/', () => js);
mkdirSync(at('../entrega/'), { recursive: true });
writeFileSync(at('../entrega/planetinha.html'), html);
console.log('docs/planeta.js', Math.round(card.length / 1024), 'KB; entrega/planetinha.html', Math.round(html.length / 1024), 'KB');
