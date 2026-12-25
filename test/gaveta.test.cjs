const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');
const Gaveta = require('../src/gaveta.js'), app = fs.readFileSync(`${__dirname}/../src/app.js`, 'utf8');

test('com uma pessoa só, nenhum passeio disputa com o oi', () => {
  assert.deepEqual(Gaveta.outings(0), []);
  assert.deepEqual(Gaveta.outings(1, { treno: false, sonho: true, regar: true }), []);
  assert.deepEqual(Gaveta.outings(2, { treno: false, sonho: true, regar: true }), ['galera']);
  assert.ok(Gaveta.outings(3, { treno: false, sonho: false, regar: true }).includes('fios'));
  assert.ok(!Gaveta.outings(9, { treno: false, sonho: false, regar: false }).some(k => ['treno', 'sonho', 'regar'].includes(k)));
});
test('todo passeio tem botão', () => { for (const k of Gaveta.outings(9)) assert.match(app, new RegExp(`\\b${k}: \\(\\) => pill\\(`), k); });
test('a gaveta guarda a seção e mostra a pista', () => {
  const s = Gaveta.fold('luas', '<section class="moons" id="luas"><h2>Família</h2><p>oi</p></section>', { hint: 'Ana' });
  assert.equal(s, '<section class="moons" id="luas"><details class="fold" data-fold="luas"><summary><h3>Família</h3><span class="soft">Ana</span></summary><div class="fold-in"><p>oi</p></div></details></section>');
  assert.match(Gaveta.fold('x', '<section><h2>A</h2></section>', { open: true }), /<details[^>]* open>/);
  assert.equal(Gaveta.fold('x', ''), '');
});
test('só guarda nome de gaveta', () => { assert.deepEqual(Gaveta.clean(['luas', 'luas', 3, '<b>', null]), ['luas']); assert.deepEqual(Gaveta.clean('x'), []); });
test('os vizinhos de lista dão a volta', () => {
  const l = ['a', 'b', 'c'].map(id => ({ id })), ids = r => [r.prev?.id, r.next?.id];
  assert.deepEqual(ids(Gaveta.beside(l, 'a')), ['c', 'b']);
  assert.deepEqual(ids(Gaveta.beside(l, 'c')), ['b', 'a']);
  assert.deepEqual(ids(Gaveta.beside(l.slice(0, 2), 'a')), [undefined, 'b']);
  assert.equal(Gaveta.beside(l.slice(0, 1), 'a').next, null);
  assert.equal(Gaveta.beside(l, 'z').next, null);
});
