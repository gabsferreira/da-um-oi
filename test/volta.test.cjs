const test = require('node:test'), assert = require('node:assert/strict');
const Volta = require('../src/volta.js'), Oi = require('../src/logic.js');
const NOW = '2027-04-20';
const who = (id, date, more = {}) => Oi.cleanPerson({ id, name: id, every: 30, talks: date ? [{ id: 't', date, via: 'WhatsApp', note: '' }] : [], ...more });
const crowd = [who('Ana', '2026-12-20'), who('Bia', '2026-12-24'), who('Caio', '2026-11-01'), who('Duda', '2026-10-01'), who('Eli', '2027-04-18')];

test('volta depois de muito tempo pergunta uma vez, só de quem está esperando', () => {
  assert.deepEqual(Volta.check({ people: crowd, last: '2027-01-02' }, NOW).map(p => p.id), ['Ana', 'Bia', 'Caio', 'Duda']);
  assert.equal(Volta.check({ people: crowd, last: '2027-04-10' }, NOW), null);
  assert.equal(Volta.check({ people: crowd.slice(0, 2), last: '2027-01-02' }, NOW), null);
});
test('sem o dia da última visita, vale a última conversa', () => {
  assert.equal(Volta.check({ people: crowd, last: null }, NOW), null);
  assert.equal(Volta.check({ people: crowd.slice(0, 4), last: null }, NOW).length, 4);
  assert.equal(Volta.check({ people: [], last: null }, NOW), null);
});
test('exemplo, sem pressa, adiado e com rolê marcado ficam fora', () => {
  const calm = [who('A', '2026-01-01', { every: 0 }), who('B', '2026-01-01', { sample: true }), who('C', '2026-01-01', { snooze: '2027-05-01' })];
  assert.deepEqual(Volta.check({ people: [...crowd, ...calm], last: '2027-01-02' }, NOW).length, 4);
});
test('o resto pede oi aos poucos, quem espera há mais tempo primeiro', () => {
  const s = Volta.spread(crowd.slice(0, 4), NOW);
  assert.deepEqual(s.map(x => x.id), ['Duda', 'Caio', 'Ana', 'Bia']);
  assert.deepEqual(s.map(x => x.snooze), [null, null, null, '2027-04-21']);
});
