process.env.TZ = 'America/Sao_Paulo';
const test = require('node:test'), assert = require('node:assert/strict');
const Virada = require('../src/virada.js');
const here = { name: 'Rafa' }, bia = { name: 'Bia', fuso: 'lisboa' }, leo = { name: 'Leo', fuso: 'losangeles' }, yuki = { name: 'Yuki', fuso: 'toquio' };

test('só aparece do dia 31 até o meio-dia do dia 1º', () => {
  const on = (...d) => !!Virada.of([here], new Date(...d));
  assert.deepEqual([on(2026, 11, 30, 23, 59), on(2026, 11, 31, 0, 0), on(2026, 11, 31, 23, 59, 59), on(2027, 0, 1, 0, 0), on(2027, 0, 1, 11, 59), on(2027, 0, 1, 12, 0), on(2026, 11, 24)], [false, true, true, true, true, false, false]);
});

test('conta até a meia-noite daqui, e o ano é o que vem', () => {
  const v = Virada.of([], new Date(2026, 11, 31, 20, 47, 15)); assert.equal(v.year, 2027); assert.equal(v.turned, false); assert.equal(Virada.clock(v.left), '03:12:45');
  const z = Virada.of([], new Date(2027, 0, 1, 0, 0, 0)); assert.equal(z.year, 2027); assert.equal(z.turned, true); assert.equal(z.left, 0); assert.equal(Virada.clock(1), '00:00:01');
});

test('quem mora longe vira na hora de lá, contada no relógio daqui', () => {
  const all = [here, leo, bia, yuki], v = Virada.of(all, new Date(2026, 11, 31, 21, 0));
  assert.deepEqual(v.far.map(f => [f.p.name, f.clock, f.turned]), [['Yuki', '12:00', true], ['Bia', '21:00', true], ['Leo', '05:00', false]]);
  assert.equal(Virada.of(all, new Date(2026, 11, 31, 20, 59)).far[1].turned, false); assert.equal(Virada.of(all, new Date(2027, 0, 1, 5, 0)).far[2].turned, true);
  assert.deepEqual(Virada.of([here, { fuso: 'brasilia' }], new Date(2026, 11, 31)).far, [], 'mesma hora daqui não entra na lista');
});
