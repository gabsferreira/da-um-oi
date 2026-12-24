import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../docs/${p}`, import.meta.url), 'utf8');
test('a página e a cópia offline apontam pro planeta atual', () => {
  const address = `planeta.js?v=${createHash('sha256').update(read('planeta.js')).digest('hex').slice(0, 10)}`;
  assert.ok(read('index.html').includes(address), 'rode node build.mjs');
  assert.ok(read('sw.js').includes(address), 'rode node build.mjs');
});

test('nenhuma marca de montagem sobra na página: com ela, os retratos nunca ficavam guardados', () => {
  assert.doesNotMatch(read('index.html'), /\/\*[A-Z]{2,}\*\//);
});

test('a janela de mensagem escreve os assuntos nela mesma, e não nos botões do céu que ficam atrás', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(!app.includes("$('.topics')"), 'use $(".topics", dialog): o céu também tem uma fila de botões com essa classe');
});
