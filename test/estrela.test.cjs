const { test } = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Estrela = require('../src/estrela.js'), Album = require('../src/album.js');
const person = (id, more = {}) => Oi.cleanPerson({ id, name: `Pessoa ${id}`, every: 14, ...more });

test('cada ideia tem jeito, explicação e mais de uma frase, sem travessão', () => {
  assert.ok(Estrela.IDEAS.length >= 24);
  for (const f of ['key', 'title', 'icon']) assert.equal(new Set(Estrela.IDEAS.map(q => q[f])).size, Estrela.IDEAS.length, f);
  for (const it of Estrela.IDEAS) {
    const lines = Estrela.lines(it, 'Bia');
    assert.ok(lines.length >= 2 && it.how.length > 20 && it.title.length < 34, it.key);
    for (const text of lines) { assert.match(text, /Bia/); assert.ok(text.length < 160, text); }
    assert.doesNotMatch([it.title, it.how, ...lines].join(' '), /—|–|undefined|nunca mais|você sumiu/);
  }
});

test('a ideia dura o dia todo e o baralho passa por todas antes de repetir', () => {
  const n = Estrela.IDEAS.length, days = Array.from({ length: n * 40 }, (_, i) => Estrela.idea(Oi.addDays('2026-01-01', i)).key);
  assert.equal(Estrela.idea('2026-12-24'), Estrela.idea('2026-12-24'));
  for (let i = 0; i < days.length; i += n) assert.equal(new Set(days.slice(i, i + n)).size, n);
  days.forEach((k, i) => assert.notEqual(k, days[i + 1]));
  assert.notDeepEqual(days.slice(0, n), days.slice(n, n * 2));
  assert.ok(Estrela.idea('2025-12-31'), 'relógio atrasado também tem ideia');
});

test('sugere quem não fala com você há uns dias, e deixa a festa pra mensagem de festa', () => {
  const now = '2026-12-24', people = [person('a', { talks: [{ id: 't', date: '2026-12-23' }] }), person('b', { birthday: { d: 24, m: 12, y: null } }), person('c', { talks: [{ id: 't', date: '2026-11-02' }] }), person('d')];
  const crew = Estrela.crew(people, now).map(p => p.id);
  assert.deepEqual([...crew].sort(), ['a', 'b', 'c', 'd']);
  assert.deepEqual(crew.slice(2), ['a', 'b']);
  const first = new Set(Array.from({ length: 20 }, (_, i) => Estrela.crew([person('x'), person('y'), person('z')], Oi.addDays(now, i))[0].id));
  assert.equal(first.size, 3, 'a sugestão roda entre os amigos');
  assert.deepEqual(Estrela.crew([], now), []);
});

test('cai uma vez por dia, e volta pro céu quando vira um oi', () => {
  const now = '2026-12-24', people = [person('a')];
  assert.equal(Estrela.state(null, [], now), null, 'céu vazio não ganha estrela');
  assert.equal(Estrela.state(null, people, now), 'caida');
  assert.equal(Estrela.state({ date: now, home: false }, people, now), 'vista');
  assert.equal(Estrela.state({ date: now, home: true }, people, now), 'ceu');
  assert.equal(Estrela.state({ date: '2026-12-23', home: true }, people, now), 'caida');
  for (const bad of [null, 7, 'x', {}, { date: 'ontem' }, { date: '2026-02-31' }]) assert.equal(Estrela.clean(bad), null);
  assert.deepEqual(Estrela.clean({ date: now, home: 1, extra: 2 }), { date: now, home: false });
});

test('a figurinha da estrela existe e mora nos segredos', () => {
  assert.equal(Album.ALL.find(f => f.id === 'caida').page, 'segredos');
});
