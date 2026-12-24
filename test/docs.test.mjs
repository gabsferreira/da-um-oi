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
