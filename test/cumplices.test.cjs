const test = require('node:test'), assert = require('node:assert/strict');
const Cumplices = require('../src/cumplices.js'), Oi = require('../src/logic.js');
const NOW = '2026-12-24', talk = date => ({ id: `t${date}`, date, via: 'WhatsApp' });
const P = (id, more = {}) => Oi.cleanPerson({ id, name: id, every: 30, talks: [talk('2026-12-20')], ...more });

test('perto da festa, quem conhece os dois entra na surpresa', () => {
  const people = [P('ana', { birthday: { d: 2, m: 1 }, ties: ['bia', 'caio'] }), P('bia', { talks: [talk('2026-11-01')] }), P('caio'), P('duda')], got = Cumplices.of(people[0], people, NOW);
  assert.equal(got.why, 'surpresa'); assert.equal(got.days, 9);
  assert.deepEqual(got.crew.map(q => q.id), ['caio', 'bia'], 'quem falou com você há menos tempo vem primeiro');
  assert.equal(Cumplices.next(people, NOW).p.id, 'ana');
});
test('no dia da festa o assunto é parabéns; longe dela, silêncio', () => {
  const make = birthday => { const all = [P('ana', { birthday, ties: ['bia'] }), P('bia')]; return Cumplices.of(all[0], all, NOW); };
  assert.equal(make({ d: 24, m: 12 }).why, 'hoje'); assert.equal(make({ d: 14, m: 1 }).why, 'surpresa');
  assert.equal(make({ d: 15, m: 1 }), null); assert.equal(make(null), null);
});
test('papo sumido: dá pra pedir notícias, mas só de quem já falou com você', () => {
  const make = talks => { const all = [P('ana', { talks, ties: ['bia'] }), P('bia')]; return Cumplices.of(all[0], all, NOW); };
  assert.equal(make([talk('2026-11-09')]).why, 'novas'); assert.equal(make([talk('2026-11-12')]), null); assert.equal(make([]), null);
});
test('sem ninguém em comum não tem cúmplice', () => {
  const people = [P('ana', { birthday: { d: 2, m: 1 } }), P('bia')];
  assert.equal(Cumplices.of(people[0], people, NOW), null); assert.equal(Cumplices.next(people, NOW), null); assert.equal(Cumplices.next([], NOW), null);
});
test('as frases falam com um e do outro, e só citam presente quando existe', () => {
  for (const why of ['surpresa', 'hoje', 'novas']) for (const gift of ['', 'um vinil']) {
    const all = Cumplices.lines(why, 'Bia', 'Ana', { date: '2027-01-02', now: NOW, gift });
    assert.ok(all.length > 1); for (const t of all) { assert.ok(t.includes('Bia') && t.includes('Ana')); assert.doesNotMatch(t, /undefined|—|  /); }
    assert.equal(all.some(t => t.includes('vinil')), why === 'surpresa' && !!gift);
  }
  assert.match(Cumplices.lines('surpresa', 'Bia', 'Ana', { date: '2027-01-02', now: NOW })[0], /sábado, dia 2 de janeiro/);
});
test('o par e a família vêm na frente: é quem mais sabe da festa', () => {
  const people = [P('ana', { birthday: { d: 2, m: 1 }, ties: ['bia'], kin: { duda: 'casal' } }), P('bia', { talks: [talk('2026-12-23')] }), P('caio', { kin: { ana: 'familia' }, talks: [talk('2026-12-01')] }), P('duda', { talks: [talk('2026-11-20')] })];
  assert.deepEqual(Cumplices.of(people[0], people, NOW).crew.map(q => q.id), ['duda', 'caio', 'bia']);
});
