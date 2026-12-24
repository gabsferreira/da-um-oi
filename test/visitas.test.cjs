const test = require('node:test');
const assert = require('node:assert/strict');
const Visitas = require('../src/visitas.js');
const Oi = require('../src/logic.js');

const DAY = '2026-12-24';
const person = (id, more = {}) => ({ id, name: id, every: 14, likes: [], talks: [], gifts: [], birthday: null, ...more });
const days = Array.from({ length: 60 }, (_, i) => Oi.addDays(DAY, i));

test('visita é sempre dos dois lados e cada um sai com uma pessoa só', () => {
  const people = ['a', 'b', 'c', 'd', 'e'].map(id => person(id, { group: 'Faculdade' }));
  for (const day of days) {
    const mate = Visitas.pairs(people, day);
    for (const [a, b] of mate) { assert.notEqual(a, b); assert.equal(mate.get(b), a); }
    assert.equal(mate.size % 2, 0);
  }
});

test('o mesmo dia dá sempre as mesmas visitas, em qualquer ordem de cadastro, e os dias variam', () => {
  const people = ['a', 'b', 'c', 'd'].map(id => person(id, { group: 'Bairro' })), list = day => [...Visitas.pairs(people, day)].sort().join(';');
  assert.equal(list(DAY), [...Visitas.pairs([...people].reverse(), DAY)].sort().join(';'));
  assert.ok(new Set(days.map(list)).size > 5);
  assert.ok(days.some(d => Visitas.pairs(people, d).size === 0) || days.some(d => Visitas.pairs(people, d).size === 2));
});

test('quem não tem turma não recebe visita, e grupos diferentes não se misturam', () => {
  const people = [person('a'), person('b'), person('c', { group: 'Bairro' }), person('d', { group: 'Trabalho' })];
  for (const day of days) assert.equal(Visitas.pairs(people, day).size, 0);
  assert.equal(Visitas.of(people[0], people, DAY), null);
});

test('quem se encontrou com você hoje passa o dia junto', () => {
  const talk = { id: 't', date: DAY, note: '', gang: 'g1' }, a = person('a', { group: 'Bairro', talks: [talk] }), b = person('b', { talks: [talk] }), c = person('c', { group: 'Bairro' });
  const v = Visitas.of(a, [a, b, c], DAY);
  assert.equal(v.person, b);
  assert.equal(v.why, 'encontro');
});

test('no aniversário ninguém fica sem companhia', () => {
  for (const day of days) {
    const people = ['a', 'b', 'c'].map(id => person(id, { group: 'Faculdade' }));
    people[2].birthday = { d: Number(day.slice(8)), m: Number(day.slice(5, 7)), y: 1994 };
    const v = Visitas.of(people[2], people, day);
    assert.ok(v, day);
    assert.equal(v.why, 'festa');
  }
});

test('o motivo da visita conta o que está acontecendo', () => {
  const pair = (one, two) => { const a = person('a', { group: 'Bairro', ...one }), b = person('b', { group: 'Bairro', ...two }), day = days.find(d => Visitas.pairs([a, b], d).size); return Visitas.of(a, [a, b], day); };
  const recent = [{ id: 't', date: '2027-03-01', note: '' }];
  assert.equal(pair({ talks: [{ id: 't', date: '2025-01-01', note: '' }] }).why, 'forca');
  assert.equal(pair({ talks: recent }).why, 'passeio');
  const both = pair({ likes: ['café coado'], talks: recent }, { likes: ['Café'] });
  assert.deepEqual([both.why, both.text], ['gosto', 'café coado']);
  assert.equal(both.kinds.length, 1);
  assert.equal(pair({ likes: ['uma coisa que ninguém nunca viu na vida'], talks: recent }, { likes: ['uma coisa que ninguém nunca viu na vida'] }).text, '');
});

test('a visita não escreve nada na pessoa', () => {
  const people = Oi.samples(DAY), before = JSON.stringify(people);
  for (const p of people) Visitas.of(p, people, DAY);
  assert.equal(JSON.stringify(people), before);
});

test('no dia do rolê, a turma que vai se visita, mesmo sem constelação', () => {
  const plan = { id: 'g1', kind: 'cafe', date: DAY, made: DAY }, a = person('a', { plan }), b = person('b', { plan }), c = person('c');
  const v = Visitas.of(a, [a, b, c], DAY);
  assert.deepEqual([v.person, v.why], [b, 'role']); assert.equal(Visitas.of(b, [a, b, c], DAY).person, a); assert.equal(Visitas.of(c, [a, b, c], DAY), null);
  assert.equal(Visitas.of(a, [a, b, c], Oi.addDays(DAY, -1)), null);
});
test('quem está ligado por um fio também se visita, e fio solto fica cada um na sua', () => {
  const P = (id, more = {}) => Oi.cleanPerson({ id, name: id, ...more }), days = Array.from({ length: 40 }, (_, i) => Oi.addDays('2026-05-01', i)), some = people => days.filter(d => Visitas.pairs(people, d).size).length;
  assert.ok(some([P('ana'), P('bia', { ties: ['ana'] })]) > 12); assert.ok(some([P('ana'), P('bia', { by: 'ana' })]) > 12); assert.equal(some([P('ana'), P('bia')]), 0);
  assert.equal(some([P('ana', { group: 'Vôlei', apart: ['bia'] }), P('bia', { group: 'Vôlei' })]), 0); assert.equal(some([P('ana', { group: 'Longe', loose: true }), P('bia', { group: 'Longe', loose: true })]), 0);
});
