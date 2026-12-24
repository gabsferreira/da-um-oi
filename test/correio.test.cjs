const test = require('node:test');
const assert = require('node:assert/strict');
const Oi = require('../src/logic.js');
const Correio = require('../src/correio.js');

const NOW = '2026-12-24';
const person = (id, extra) => ({ ...Oi.cleanPerson({ name: `${id} Souza`, every: 30, ...extra }), id });

test('a agência abre só nos dias de votos e lembra quando a festa começou', () => {
  assert.equal(Correio.open(NOW).key, 'natal'); assert.equal(Correio.open(NOW).from, '2026-12-22');
  assert.equal(Correio.open('2027-01-03').from, '2026-12-29'); assert.equal(Correio.open('2027-01-03').key, 'anonovo');
  assert.equal(Correio.open('2027-07-20').from, '2027-07-20'); assert.equal(Correio.open('2027-03-28').key, 'pascoa');
  for (const d of ['2026-12-27', '2026-12-15', '2027-06-24', '2026-10-31', '2027-04-20']) assert.equal(Correio.open(d), null, d);
});

test('quem já conversou nestes dias já recebeu e vai pro fim', () => {
  const people = [person('ana', { talks: [{ date: '2026-12-23', via: 'WhatsApp' }] }), person('bia', { talks: [{ date: '2026-12-20', via: 'WhatsApp' }] }), person('caio', { talks: [{ date: '2026-08-01', via: 'WhatsApp' }] })];
  const list = Correio.letters(people, NOW);
  assert.deepEqual(list.map(it => [it.person.id, it.sent]), [['caio', null], ['bia', null], ['ana', '2026-12-23']]);
  assert.deepEqual(Correio.letters(people, '2026-12-27'), []); assert.deepEqual(Correio.letters([], NOW), []);
});

test('a frase é de cada um e não muda quando outra cartinha vai', () => {
  const people = ['ana', 'bia', 'caio', 'davi'].map(id => person(id)), first = id => Correio.letters(people, NOW).find(it => it.person.id === id).lines[0];
  const before = first('caio'); assert.equal(new Set(people.map(q => first(q.id).replace(q.name.split(' ')[0], ''))).size, 4);
  people[0].talks.push({ id: 't', date: NOW, via: 'WhatsApp', note: '' }); assert.equal(first('caio'), before); assert.match(before, /caio/);
});

test('texto próprio troca o nome de cada um e só vale pra festa em que nasceu', () => {
  const people = [person('ana'), person('bia')], own = Correio.clean({ key: 'natal', text: '  Oi, [nome]! Boa festa, [ Nome ].  ' });
  assert.deepEqual(Correio.letters(people, NOW, own).map(it => it.lines[0]), ['Oi, ana! Boa festa, ana.', 'Oi, bia! Boa festa, bia.']);
  assert.doesNotMatch(Correio.letters(people, '2026-12-31', own)[0].lines[0], /Boa festa/);
  for (const bad of [null, {}, { key: 'natal', text: '  ' }, { key: 'xis', text: 'oi' }, { key: 'natal', text: 3 }]) assert.equal(Correio.clean(bad), null);
  assert.equal(Correio.clean({ key: 'natal', text: 'a'.repeat(900) }).text.length, Correio.MAX);
});

test('aniversário no dia da festa ganha os dois votos juntos', () => {
  assert.match(Correio.letters([person('ana', { birthday: { d: 24, m: 12, y: null } })], NOW)[0].lines[0], /^Feliz aniversário e feliz Natal, ana!/);
});

test('o varal só acende inteiro quando todo mundo recebeu', () => {
  assert.deepEqual(Correio.lamps(0, 6), { n: 6, lit: 0 }); assert.deepEqual(Correio.lamps(6, 6), { n: 6, lit: 6 });
  assert.deepEqual(Correio.lamps(1, 60), { n: 14, lit: 1 }); assert.deepEqual(Correio.lamps(59, 60), { n: 14, lit: 13 }); assert.deepEqual(Correio.lamps(1, 1), { n: 1, lit: 1 });
});
