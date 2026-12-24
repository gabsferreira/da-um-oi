const test = require('node:test'), assert = require('node:assert');
const Turma = require('../src/turma.js'), Festas = require('../src/festas.js');
const all = Array.from({ length: Turma.MAX - 1 }, (_, i) => i + 2);

test('ninguém fica de fora, fora do cartão ou embaixo da frase', () => {
  for (const n of all) {
    const s = Turma.seats(n); assert.equal(s.length, n);
    for (const { x, y, r } of s) { assert.ok(x - r >= 34 && x + r <= 1046, `${n}: ${x} ${r}`); assert.ok(y - r >= 170, `${n}: em cima`); assert.ok(y + r + 48 <= 1000, `${n}: ${y + r + 48} embaixo`); assert.ok(r >= 88, `${n}: pequeno demais, ${r}`); }
  }
  assert.deepEqual(Turma.seats(0), []); assert.equal(Turma.seats(40).length, Turma.MAX);
});
test('nenhum planeta senta no colo do outro nem em cima do carimbo', () => {
  for (const n of all) {
    const s = Turma.seats(n);
    s.forEach((a, i) => s.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= (a.r + b.r) * 0.97, `${n}: encostou`)));
    for (const { x, y, r } of s) assert.ok(Math.hypot(x - 176, y - 176) >= 84 + r * 0.86, `${n}: no carimbo`);
  }
});
test('o fio passa por todo mundo uma vez só', () => {
  for (const n of all) { const t = Turma.ties(n); assert.equal(t.length, n - 1); assert.equal(new Set(t.flat()).size, n); }
  assert.deepEqual(Turma.ties(1), []);
});
test('frases: aniversário primeiro, depois a festa, sem cobrança', () => {
  assert.equal(Turma.lines({ born: ['Bia'], feast: 'natal' })[0], 'Hoje a festa é de Bia!');
  assert.equal(Turma.lines({ feast: 'natal' })[0], 'Feliz Natal, gente!');
  assert.equal(Turma.lines({ born: ['Bia', 'Téo'] })[0], 'Hoje tem festa em dobro!');
  for (const k of Object.keys(Festas.ALL)) { const l = Turma.lines({ feast: k }); assert.equal(l.length, Turma.lines().length + 1, k); for (const t of l) { assert.ok(t.length <= 40); assert.doesNotMatch(t, /—|–|undefined|sumi|esquec/i); } }
});
