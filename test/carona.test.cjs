const { test } = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Carona = require('../src/carona.js'), Album = require('../src/album.js');
const NOW = '2026-12-24', who = (id, notes = [], more = {}) => Oi.cleanPerson({ id, name: id, every: 30, talks: notes.map(([ago, note], i) => ({ id: `${id}${i}`, date: Oi.addDays(NOW, -ago), note })), ...more });

test('o trenó passa na semana do Natal, o balão nas outras festas, e o resto do ano fica quieto', () => {
  assert.equal(Carona.of('2026-12-24').key, 'treno'); assert.equal(Carona.of('2026-12-19'), null); assert.equal(Carona.of('2026-12-27'), null);
  for (const d of ['2026-12-31', '2026-06-20', '2026-07-20', '2026-10-31', '2027-03-28']) assert.equal(Carona.of(d).key, 'balao', d);
  assert.equal(Carona.of('2026-08-14'), null);
});

test('o presente é uma lembrança anotada, a mesma o dia inteiro, e roda por todo mundo', () => {
  const people = [who('a', [[40, 'Bolo'], [90, 'Trilha']]), who('b', [[60, 'Café']]), who('c')];
  assert.deepEqual(Carona.gift(people, NOW), Carona.gift([...people].reverse(), NOW));
  const seen = new Set(); for (let i = 0; i < 4; i++) { const g = Carona.gift(people, Oi.addDays(NOW, i)); seen.add(g.text); assert.notEqual(g.person.id, 'c'); }
  assert.deepEqual([...seen].sort(), ['Bolo', 'Café', 'Trilha']);
});

test('conversa recente ainda não é lembrança, e sem nada anotado o presente vira um abraço', () => {
  const g = Carona.gift([who('a', [[2, 'Ontem mesmo']]), who('b', [[50, '']])], NOW);
  assert.equal(g.kind, 'abraco'); assert.equal(g.person.id, 'b'); assert.equal(Carona.gift([], NOW), null);
});

test('a figurinha da carona existe', () => assert.equal(Album.ALL.find(f => f.id === 'carona').page, 'segredos'));
