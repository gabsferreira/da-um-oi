import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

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

test('nenhuma ação do app apaga outra de mesmo nome: um segundo "copy" já quebrou o botão Copiar', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8'), block = app.slice(app.indexOf('const actions = {'), app.indexOf('\n  };', app.indexOf('const actions = {')));
  const names = [...block.matchAll(/^    (?:'([\w-]+)'|(\w+))(?:: |,)/gm)].map(m => m[1] || m[2]);
  assert.ok(names.length > 60); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
  const missing = [...new Set([...app.matchAll(/data-act="([\w-]+)"/g)].map(m => m[1]))].filter(n => !names.includes(n));
  assert.deepEqual(missing, [], 'botão sem ação');
});

test('o guia e o README só citam arquivos que existem, e nada do computador de ninguém', () => {
  for (const name of ['GUIA.md', 'README.md', 'DIARIO.md']) {
    const text = readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
    if (name !== 'DIARIO.md') for (const [, path] of text.matchAll(/`((?:src|planeta|test|ferramentas|docs)\/[\w./-]+)`/g)) assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), `${name}: ${path}`);
    assert.doesNotMatch(text, /\/Users\/|\/home\/|\/private\//, name);
  }
});
