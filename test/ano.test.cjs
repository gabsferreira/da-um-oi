const test = require('node:test'), assert = require('node:assert'), Ano = require('../src/ano.js'), Oi = require('../src/logic.js');
const NOW = '2026-12-24';
const talk = (date, more = {}) => ({ id: `t${date}${more.id || ''}`, date, via: 'WhatsApp', note: '', ...more });
const person = (name, talks, more = {}) => ({ id: name.toLowerCase(), name, every: 30, birthday: null, gifts: [], likes: [], talks, ...more });

test('cada conversa do ano vira uma estrela, e só as do ano', () => {
  const d = Ano.of([person('Bia', [talk('2025-12-31'), talk('2026-01-01'), talk('2026-12-24'), talk('2026-12-25')])], '2026', NOW);
  assert.deepEqual(d.stars.map(s => [s.date, s.day]), [['2026-01-01', 0], ['2026-12-24', 357]]);
  assert.equal(d.today, 357); assert.equal(d.over, false);
  assert.equal(Ano.of([], '2026', NOW).stars.length, 0);
});
test('encontro com a galera é uma estrela só, com todo mundo dentro', () => {
  const g = { via: 'Pessoalmente', gang: 'g1' }, d = Ano.of([person('Caio', [talk('2026-05-02', g)]), person('Ana', [talk('2026-05-02', { ...g, note: 'Churrasco' })])], '2026', NOW);
  assert.equal(d.stars.length, 1); assert.deepEqual(d.stars[0].who.map(p => p.name), ['Ana', 'Caio']); assert.equal(d.stars[0].note, 'Churrasco');
  assert.deepEqual(d.badges.map(b => [b.n, b.text]), [[1, 'encontro cara a cara'], [1, 'vez com a galera']]);
});
test('ninguém vira ranking: as pessoas vêm em ordem alfabética', () => {
  const d = Ano.of([person('Zeca', [talk('2026-02-01'), talk('2026-02-02'), talk('2026-02-03')]), person('Ana', [talk('2026-03-01')]), person('Mudo', [])], '2026', NOW);
  assert.deepEqual(d.friends.map(p => p.name), ['Ana', 'Zeca']);
});
test('mês que mais floresceu só aparece quando é um só', () => {
  assert.equal(Ano.of([person('Ana', [talk('2026-02-01'), talk('2026-02-09'), talk('2026-03-01')])], '2026', NOW).best, 1);
  assert.equal(Ano.of([person('Ana', [talk('2026-02-01'), talk('2026-03-01')])], '2026', NOW).best, null);
  assert.equal(Ano.of([person('Ana', [talk('2026-02-01'), talk('2026-02-02')])], '2026', NOW).best, null);
});
test('volta depois de muito tempo conta a maior de cada um, mesmo vindo do ano passado', () => {
  const d = Ano.of([person('Ana', [talk('2026-06-01'), talk('2025-10-01'), talk('2026-01-20')]), person('Bia', [talk('2026-02-01'), talk('2026-03-01')])], '2026', NOW);
  assert.deepEqual(d.back.map(b => [b.person.name, b.date, b.days]), [['Ana', '2026-06-01', 132]]);
});
test('lembranças passam por todo mundo antes de repetir alguém, sem perder nenhuma', () => {
  const d = Ano.of([person('Ana', [talk('2026-01-01', { note: 'a1' }), talk('2026-02-01', { note: 'a2' }), talk('2026-03-01', { note: 'a3' })]), person('Bia', [talk('2026-01-05', { note: 'b1' })])], '2026', NOW);
  assert.deepEqual(d.memories.map(s => s.note), ['a3', 'b1', 'a2', 'a1']);
});
test('presente, parabéns e vontade entram no ano certo', () => {
  const gifts = [{ id: 'g', text: 'Livro', done: true, doneAt: '2026-04-04' }, { id: 'h', text: 'Meia', done: true, doneAt: '2025-04-04' }, { id: 'i', text: 'Caneca', done: false }];
  const d = Ano.of([person('Ana', [talk('2026-04-04', { wish: 'cafe' })], { gifts, birthday: { d: 4, m: 4, y: null } })], '2026', NOW);
  assert.deepEqual(d.badges.map(b => [b.icon, b.n]), [['🎂', 1], ['🎁', 1], ['⭐', 1]]);
});
test('a espiral cabe no círculo, também em ano bissexto e com dia cheio', () => {
  for (const n of [365, 366]) for (let i = 0; i < n; i++) for (const turn of [0, 1, 2]) { const q = Ano.spot(i, n, turn); assert.ok(Math.hypot(q.x, q.y) <= 1.01, `${i}/${n}/${turn}`); }
  assert.equal(Ano.of([person('Ana', [talk('2024-12-31')])], '2024', NOW).days, 366);
});
test('em janeiro a retrospectiva ainda é do ano que passou', () => {
  const people = [person('Ana', [talk('2026-05-05')])];
  assert.equal(Ano.start(people, '2027-01-03'), '2026'); assert.equal(Ano.start(people, '2027-02-01'), '2027'); assert.equal(Ano.start([], '2027-01-03'), '2027');
  assert.ok(Ano.inSeason('2026-12-24') && Ano.inSeason('2027-01-20')); assert.ok(!Ano.inSeason('2027-01-21') && !Ano.inSeason('2026-12-09'));
  assert.equal(Ano.of(people, '2026', '2027-01-03').over, true); assert.equal(Ano.of(people, '2026', '2027-01-03').today, 364);
});
