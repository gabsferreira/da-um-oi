const test = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Ritmo = require('../src/ritmo.js');
const TODAY = '2026-12-24';
// gaps: do mais antigo pro mais novo; open: há quantos dias foi a última.
const person = (every, gaps, open = 1, more = {}) => {
  let d = Oi.addDays(TODAY, -open); const dates = [d]; for (const g of [...gaps].reverse()) dates.push(d = Oi.addDays(d, -g));
  return Oi.cleanPerson({ name: 'Ana', every, talks: dates.map(date => ({ date })), ...more });
};

test('sem intervalos que bastem, o app não palpita', () => {
  assert.equal(Ritmo.real(person(7, [30, 30, 30]), TODAY), null); assert.equal(Ritmo.offer(person(7, [30, 30, 30]), TODAY), null); assert.equal(Ritmo.real(person(7, []), TODAY), null);
  assert.equal(Ritmo.real(person(7, [30, 30, 0, 0, 0]), TODAY), null, 'papos no mesmo dia contam um só');
});

test('quem se fala menos que o combinado ganha um combinado mais calmo', () => {
  const it = Ritmo.offer(person(14, [33, 40, 35, 31, 38]), TODAY); assert.equal(it.to, 30); assert.equal(it.calm, true); assert.equal(Ritmo.said(it.days), 'a cada 5 semanas');
  assert.equal(Ritmo.offer(person(7, [90, 80, 100, 95, 85]), TODAY).to, 90);
});

test('quem se fala bem mais ganha a chance de chegar mais perto, menos quando anda sumido', () => {
  const it = Ritmo.offer(person(60, [6, 8, 7, 7, 5]), TODAY); assert.equal(it.to, 7); assert.equal(it.calm, false);
  assert.equal(Ritmo.offer(person(60, [6, 8, 7, 7, 5], 30), TODAY), null, 'um mês de silêncio não é hora de apertar');
});

test('no ritmo, ou por causa de uma sumida só, nada aparece', () => {
  assert.equal(Ritmo.offer(person(30, [28, 33, 30, 25, 35]), TODAY), null); assert.equal(Ritmo.offer(person(14, [12, 15, 200, 13, 14]), TODAY), null); assert.equal(Ritmo.offer(person(7, [1, 60, 2, 60, 1, 60]), TODAY), null, 'sem costume nenhum, melhor não palpitar');
});

test('depois da decisão, uma estação inteira de sossego, e ela sobrevive à cópia', () => {
  const gaps = [33, 40, 35, 31, 38]; assert.equal(Ritmo.offer(person(14, gaps, 1, { pace: Oi.addDays(TODAY, -89) }), TODAY), null); assert.ok(Ritmo.offer(person(14, gaps, 1, { pace: Oi.addDays(TODAY, -90) }), TODAY));
  assert.equal(Oi.cleanPerson({ name: 'Ana', pace: '2026-10-01' }).pace, '2026-10-01'); assert.ok(!('pace' in Oi.cleanPerson({ name: 'Ana', pace: 'ontem' })));
});

test('o combinado sugerido resolve: aceitou, não tem outra sugestão', () => {
  for (const every of [7, 14, 30, 60, 90, 180, 365]) for (const g of [1, 3, 7, 10, 20, 40, 75, 120, 250, 400]) { const p = person(every, Array(6).fill(g)), it = Ritmo.offer(p, TODAY); if (it) { p.every = it.to; assert.equal(Ritmo.offer(p, TODAY), null, `${every} ${g}`); } }
});

test('os números viram fala de gente', () => {
  assert.deepEqual([1, 3, 14, 35, 61, 180, 400].map(Ritmo.said), ['quase todo dia', 'a cada 3 dias', 'a cada 2 semanas', 'a cada 5 semanas', 'a cada 2 meses', 'a cada 6 meses', 'uma vez por ano']);
});
