const test = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Gostos = require('../src/gostos.js'), Terreno = require('../src/terreno.js'), Album = require('../src/album.js');
const who = (likes = [], more = {}) => Oi.cleanPerson({ id: 'p1', name: 'Lia Souza', likes, ...more });

test('cada palpite e cada exemplo responde a própria pergunta', () => {
  const kinds = new Set(Gostos.all.map(g => g.kind));
  for (const it of Terreno.ASKS) {
    for (const k of it.kinds) assert.ok(kinds.has(k), `${it.key}: ${k}`);
    for (const t of it.picks) assert.ok(it.kinds.includes(Gostos.of(t).kind), `${it.key}: ${t}`);
    // Um nome que ninguém conhece também vira cantinho da pergunta certa.
    assert.ok(it.kinds.includes(Gostos.of(Terreno.answer(it, 'Xyzzy')[0]).kind), it.key);
    assert.ok(it.ask.endsWith('?') && it.ask[0] === it.ask[0].toLowerCase());
    assert.equal(Terreno.lines(it, 'Lia').length, 3);
  }
});
test('só pergunta o que falta', () => {
  assert.equal(Terreno.open(who()).length, 8);
  assert.ok(!Terreno.open(who(['lasanha'])).some(it => it.key === 'comida'));
  assert.ok(!Terreno.open(who([], { pets: [{ kind: 'gato', name: 'Peão' }] })).some(it => it.key === 'bicho'));
  const all = who(Terreno.ASKS.map(it => it.picks[0]));
  assert.equal(Terreno.of(all), null);
});
test('a pergunta feita espera a resposta, e pedir outra troca', () => {
  const p = who(), list = Terreno.open(p), asked = { key: list[3].key, date: '2026-12-20' };
  assert.equal(Terreno.of(p, asked).key, list[3].key);
  assert.equal(Terreno.of(p, asked).asked, '2026-12-20');
  assert.equal(Terreno.of(p, asked, 1).key, list[4].key);
  assert.equal(Terreno.of(p, asked, 1).asked, null);
  assert.equal(Terreno.of(p, asked, 8).asked, '2026-12-20');
  assert.equal(Terreno.of(p).asked, null);
  // Respondida, a próxima não aparece como se já tivesse sido perguntada.
  const done = who([list[3].picks[0]]);
  assert.equal(Terreno.of(done, asked).asked, null);
});
test('resposta conhecida entra como veio, desconhecida ganha a palavra certa', () => {
  const food = Terreno.ASKS[0];
  assert.deepEqual(Terreno.answer(food, 'lasanha, feijoada ,'), ['lasanha', 'comer feijoada']);
  assert.ok(Terreno.answer(food, 'x'.repeat(200))[0].length <= 80);
});
test('o que está guardado é conferido antes de usar', () => {
  assert.deepEqual(Terreno.clean({ a: { key: 'comida', date: '2026-12-20', x: 1 }, b: { key: 'nada', date: '2026-12-20' }, c: { key: 'comida', date: 'ontem' }, d: null }), { a: { key: 'comida', date: '2026-12-20' } });
  assert.deepEqual(Terreno.clean(null), {});
});
test('a figurinha do terreninho existe', () => assert.equal(Album.ALL.find(f => f.id === 'terreno').page, 'segredos'));
