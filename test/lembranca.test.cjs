const test = require('node:test'), assert = require('node:assert'), Oi = require('../src/logic.js'), L = require('../src/lembranca.js');
const now = '2026-12-24', who = (id, talks, more = {}) => Oi.cleanPerson({ id, name: `${id} Silva`, every: 30, talks: talks.map(([date, note], i) => ({ id: `${id}${i}`, date, via: 'WhatsApp', note })), ...more });

test('sem nada anotado, não inventa lembrança', () => {
  assert.equal(L.of([], now), null);
  assert.equal(L.of([who('Ana', []), who('Bia', [['2025-12-24', ''], ['2026-12-01', 'ontem mesmo']])], now), null);
});
test('um ano atrás, na data certinha', () => {
  const it = L.of([who('Ana', [['2025-12-24', 'Ceia na casa nova'], ['2026-06-24', 'Meio do ano']])], now);
  assert.equal(it.text, 'Ceia na casa nova'); assert.equal(it.years, 1); assert.equal(L.title(it), 'Há um ano');
});
test('por perto também vale, e o texto conta isso', () => {
  const it = L.of([who('Ana', [['2023-12-22', 'Trilha']])], now);
  assert.equal(L.title(it), 'Há três anos, por esses dias');
  assert.equal(L.of([who('Ana', [['2023-12-20', 'Trilha']])], now), null);
});
test('quem começou há pouco também ganha: meio ano e três meses', () => {
  assert.equal(L.title(L.of([who('Ana', [['2026-06-24', 'Festa']])], now)), 'Há seis meses');
  assert.equal(L.title(L.of([who('Ana', [['2026-09-24', 'Festa']])], now)), 'Há três meses');
});
test('entre duas iguais, vem quem espera um oi há mais tempo', () => {
  const list = [who('Ana', [['2025-12-24', 'A'], ['2026-12-23', '']]), who('Bia', [['2025-12-24', 'B'], ['2026-08-01', '']])];
  assert.equal(L.of(list, now).person.id, 'Bia'); assert.equal(L.of([...list].reverse(), now).person.id, 'Bia');
});
test('presente dado também vira lembrança', () => {
  const it = L.of([who('Ana', [], { gifts: [{ text: 'Caneca', done: true, doneAt: '2025-12-24' }, { text: 'Livro' }] })], now);
  assert.equal(it.kind, 'presente'); assert.match(L.lines(it)[0], /presente/);
});
test('29 de fevereiro e fim de mês não quebram', () => {
  assert.equal(L.title(L.of([who('Ana', [['2027-02-28', 'x']])], '2028-02-29')), 'Há um ano');
  assert.equal(L.title(L.of([who('Ana', [['2027-02-28', 'x']])], '2027-05-31')), 'Há três meses');
});
test('a mensagem não entrega o que você anotou', () => {
  const it = L.of([who('Ana', [['2025-12-24', 'Segredo dela']])], now);
  for (const line of L.lines(it)) { assert.doesNotMatch(line, /Segredo/); assert.match(line, /Ana/); assert.doesNotMatch(line, /—/); }
});
