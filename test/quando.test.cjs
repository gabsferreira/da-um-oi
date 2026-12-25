const test = require('node:test'), assert = require('node:assert');
const Quando = require('../src/quando.js'), T = '2026-12-25', of = s => Quando.read(s, T).birthday;

test('entende a data do jeito que vier', () => {
  for (const s of ['12/3', '12/03', '12-3', '12.3', '12 3', '1203', '12 de março', '12 de Marco', '12 mar', 'dia 12 de março', 'março 12', '  12 / 3 ', '12 de mar.', '3/12'.split('/').reverse().join('/')]) assert.deepEqual(of(s), { d: 12, m: 3, y: null }, s);
  for (const s of ['12/3/1990', '12/3/90', '12 de março de 1990', '12 mar 90', '12031990', '120390', '1990-03-12']) assert.deepEqual(of(s), { d: 12, m: 3, y: 1990 }, s);
  assert.deepEqual(of('3/25'), { d: 25, m: 3, y: null }); assert.deepEqual(of('1º de maio'), { d: 1, m: 5, y: null }); assert.deepEqual(of('primeiro de maio'), { d: 1, m: 5, y: null });
  assert.deepEqual(of('hoje'), { d: 25, m: 12, y: null }); assert.deepEqual(of('29/2'), { d: 29, m: 2, y: null });
  assert.equal(Quando.say({ d: 1, m: 5, y: null }), "1º de maio");  assert.equal(of('5/5/26').y, 2026); assert.equal(of('5/5/27').y, 1927); assert.equal(of('5/5/05').y, 2005);
});
test('em branco vale, e o que não dá pra entender explica o que falta', () => {
  assert.equal(of(''), null); assert.equal(of('   '), null); assert.equal(of(null), null);
  assert.match(Quando.read('12', T).error, /Falta o mês/); assert.match(Quando.read('março', T).error, /Falta o dia/);
  for (const s of ['31/2', '32/1', '0/5', '12/0', '13/13', '29/2/2023']) assert.match(Quando.read(s, T).error, /não existe/, s);
  for (const s of ['12/3/2030', '12/3/1800', '12/3/199']) assert.match(Quando.read(s, T).error, /ano/, s);
  for (const s of ['abacate', '12 de abacate', '1/2/3/4', '12 mar abr', '/', 'ma 3', '😀']) assert.match(Quando.read(s, T).error, /Não entendi/, s);
});
test('o que ele fala, ele entende de volta', () => {
  for (let m = 1; m <= 12; m++) for (const y of [null, 1988]) { const b = { d: 28, m, y }; assert.deepEqual(of(Quando.say(b)), b); }
});
