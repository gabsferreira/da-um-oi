const test = require('node:test'), assert = require('node:assert/strict');
const Carta = require('../src/carta.js'), Oi = require('../src/logic.js'), Gostos = require('../src/gostos.js'), Bichos = require('../src/bichos.js'), Festas = require('../src/festas.js');
const NOW = '2026-09-16', talk = (date, note = '') => ({ id: `t${date}`, date, via: 'WhatsApp', note });
const person = (id, more = {}) => Oi.cleanPerson({ id, name: `${id} Silva`, every: 30, likes: ['café'], gifts: [], notes: [], reminders: [], talks: [talk('2026-06-01')], ...more });
const days = (from, n) => Array.from({ length: n }, (_, i) => Oi.addDays(from, i));

test('uma carta por semana: a mesma até o dia da próxima, e outra depois', () => {
  const p = person('ana'), seen = days(NOW, 28).map(d => Carta.of(p, d)), by = new Map();
  for (const c of seen) { const was = by.get(c.n); if (was) assert.deepEqual(c, was); else by.set(c.n, c); }
  assert.ok(by.size === 4 || by.size === 5);
  const all = [...by.values()]; for (let i = 1; i < all.length; i++) { assert.equal(Oi.diffDays(all[i - 1].date, all[i].date), 7); assert.notEqual(all[i].body[0], all[i - 1].body[0]); }
  for (const [i, c] of seen.entries()) assert.ok(c.date <= days(NOW, 28)[i], 'a carta nunca vem do futuro');
});

test('as cartas de amigos diferentes não chegam todas no mesmo dia', () => {
  const on = new Set(Array.from({ length: 24 }, (_, i) => Carta.of(person(`p${i}`), NOW).date));
  assert.ok(on.size >= 5);
});

test('sem oi não tem carta; o primeiro oi traz a primeira na hora', () => {
  assert.equal(Carta.of(person('ana', { talks: [] }), NOW), null);
  assert.equal(Carta.state({}, person('ana', { talks: [] }), NOW), null);
  const c = Carta.of(person('ana', { talks: [talk(NOW)] }), NOW);
  assert.ok(c.first); assert.equal(c.date, NOW); assert.match(c.hello, /primeira carta/);
  assert.ok(!Carta.of(person('ana', { talks: [talk(NOW)] }), Oi.addDays(NOW, 14)).first);
});

test('conversa nova no meio da semana não reescreve a carta', () => {
  const p = person('ana', { talks: [talk('2026-06-01', 'Fomos na feira')] }), c = Carta.of(p, NOW);
  assert.deepEqual(Carta.of({ ...p, talks: [...p.talks, talk(NOW, 'Outra história')] }, NOW), c);
});

test('lembrança anotada aparece com a data, e só a que já existia', () => {
  const p = person('ana', { talks: [talk('2026-06-01', 'Fomos na feira')] }), it = Carta.of(p, NOW).body.find(b => b.memory);
  assert.deepEqual(it, { memory: 'Fomos na feira', date: '2026-06-01' });
});

test('o rolê marcado antes da carta entra nela, e o marcado depois espera a próxima', () => {
  const date = Carta.of(person('ana'), NOW).date, plan = (n, made) => ({ id: 'r', kind: 'bar', date: Oi.addDays(date, n), made }), before = Oi.addDays(date, -3), text = p => JSON.stringify(Carta.of({ ...person('ana'), plan: p }, NOW).body);
  assert.match(text(plan(3, before)), /Esta semana tem rolê: um barzinho!/); assert.match(text(plan(12, before)), /Vem rolê por aí: um barzinho\./);
  for (const p of [plan(3, date), plan(40, before), null]) assert.doesNotMatch(text(p), /rolê/);
});

test('os vizinhos e as luas entram na carta, um por vez e sem atropelar o resto', () => {
  const p = person('ana', { moons: [{ id: 'l1', name: 'Duda', kind: 'cria' }] }), weeks = days(NOW, 84).filter((_, i) => i % 7 === 0).map(d => JSON.stringify(Carta.of(p, d, ['Bia', 'Caio']).body));
  const near = weeks.filter(w => /mundim de (Bia|Caio)/.test(w)), moon = weeks.filter(w => /lua Duda/.test(w));
  assert.equal(near.length, 4); assert.equal(moon.length, 4); assert.equal(new Set([...near, ...moon]).size, 8); assert.ok(near.every(w => !moon.includes(w)));
  assert.ok(near.some(w => /Bia/.test(w)) && near.some(w => /Caio/.test(w)));
  assert.deepEqual(Carta.of(p, NOW, ['Caio', 'Bia']), Carta.of(p, NOW, ['Bia', 'Caio']));
  for (const d of days(NOW, 60)) assert.doesNotMatch(JSON.stringify(Carta.of(person('ana'), d).body), /mundim de|lua \w/);
  const { date } = Carta.of(p, NOW), b = Oi.addDays(date, 2).split('-').map(Number), party = { ...p, moons: [{ ...p.moons[0], birthday: { d: b[2], m: b[1], y: null } }] };
  assert.match(JSON.stringify(Carta.of(party, date).body), /festa da lua Duda/);
});

test('todo gosto, bicho e festa tem o que contar', () => {
  for (const t of Gostos.all || []) assert.equal(Carta.NEWS[t.kind]?.length, 2, t.kind);
  for (const k of Bichos.KINDS) assert.equal(Carta.PETS[k.key]?.length, 2, k.key);
  for (const k of Object.keys(Festas.ALL)) assert.equal(Carta.FEAST[k]?.length, 3, k);
});

test('serve pra quem não contou nada, pra gosto sem cantinho e pra quem tem um montão', () => {
  for (const likes of [[], ['origami'], Array.from({ length: 40 }, (_, i) => `coisa ${i}`), ['café', 'samba', 'trilhas', 'gatos']]) for (const d of days(NOW, 60).filter((_, i) => i % 7 === 0)) {
    const c = Carta.of(person('ana', { likes, pets: [{ kind: 'gato', name: 'Pipoca', cor: 'laranja' }], birthday: { d: 1, m: 10, y: null }, gifts: [{ id: 'g', text: 'Livro', done: false }] }), d);
    assert.ok(c.body.length >= 1 && c.body.length <= 3 && c.ask.endsWith('?')); assert.doesNotMatch(JSON.stringify(c), /undefined|NaN|null,|function/);
  }
});

test('a carta é leve: sem cobrança, sem travessão e curtinha', () => {
  const texts = [...Object.values(Carta.NEWS).flat(), ...Object.values(Carta.PETS).flat().map(f => f('Pipoca')), ...Object.values(Carta.FEAST).flat(), ...[...Carta.NEAR, ...Carta.MOONS].map(f => f('Pipoca')), ...Carta.HELLO, ...Carta.PS, ...Carta.PLAIN];
  assert.equal(new Set(texts).size, texts.length);
  for (const t of texts) { assert.doesNotMatch(t, /—|–|você (sumiu|esqueceu|nunca|não)|faz tempo|undefined/i, t); assert.ok(t.length <= 130, t); }
});

test('nova até abrir, lida até a semana virar', () => {
  const p = person('ana'), read = Carta.open({}, p, NOW);
  assert.equal(Carta.state({}, p, NOW), 'nova'); assert.equal(Carta.state(read, p, NOW), 'lida'); assert.equal(Carta.state(read, p, Oi.addDays(NOW, 7)), 'nova');
  assert.deepEqual(Carta.open(read, p, Oi.addDays(NOW, 7)), { ana: read.ana + 1 });
  assert.deepEqual(Carta.open({}, person('bia', { talks: [] }), NOW), {});
});

test('o que está guardado estragado vira nada', () => {
  for (const raw of [null, undefined, 3, 'x', [], [1, 2]]) assert.deepEqual(Carta.clean(raw), {});
  assert.deepEqual(Carta.clean({ a: 3, b: '4', c: null, d: 2.5 }), { a: 3 });
});
