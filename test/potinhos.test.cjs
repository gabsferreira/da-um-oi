const { test } = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Potinhos = require('../src/potinhos.js'), Album = require('../src/album.js');
const NOW = '2026-12-24', talk = (ago, via = 'WhatsApp', note = '') => ({ id: `t${ago}${via}`, date: Oi.addDays(NOW, -ago), via, note });
const person = (talks, more = {}) => Oi.cleanPerson({ id: 'a', name: 'Bia', every: 14, talks, ...more });
const by = (p, far) => Object.fromEntries(Potinhos.of(p, NOW, far).map(q => [q.key, q]));
const ago = d => (d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`);

test('cada tipo de conversa enche os vidrinhos certos, de uma vez', () => {
  const text = by(person([talk(0)])), voice = by(person([talk(0, 'Ligação')])), hug = by(person([talk(0, 'Pessoalmente', 'Bolo na varanda')]));
  assert.equal(text.papo.level, 1); assert.equal(text.voz.level, Potinhos.LOW); assert.equal(text.abraco.days, null);
  assert.deepEqual([voice.papo.mood, voice.voz.mood, voice.abraco.mood], ['cheio', 'cheio', 'fundinho']);
  assert.ok(Potinhos.full(Object.values(hug)));
  assert.equal(Potinhos.sum(Object.values(hug)), 'Tudo cheinho por aqui.');
});

test('descem devagar, nunca secam, e quem fala pouco tem mais folga', () => {
  let before = 1;
  for (let d = 0; d < 900; d += 3) { const v = by(person([talk(d, 'Pessoalmente', 'x')])).abraco.level; assert.ok(v <= before && v >= Potinhos.LOW); before = v; }
  assert.equal(by(person([talk(3000)])).papo.level, Potinhos.LOW);
  assert.equal(by(person([talk(4)])).papo.mood, 'cheio');
  assert.ok(by(person([talk(40)], { every: 90 })).papo.level > by(person([talk(40)])).papo.level);
  assert.ok(by(person([talk(200, 'Pessoalmente')]), true).abraco.level > by(person([talk(200, 'Pessoalmente')])).abraco.level, 'quem mora longe não cobra abraço');
});

test('conversa marcada pra frente não conta ainda', () => {
  assert.equal(by(person([{ id: 'f', date: Oi.addDays(NOW, 3), via: 'Ligação', note: 'x' }])).voz.days, null);
});

test('as frases contam o que houve sem cobrar ninguém', () => {
  const seen = new Set();
  for (const far of [false, true]) for (const d of [null, 0, 1, 9, 60, 150, 900]) for (const it of Potinhos.of(person(d === null ? [] : [talk(d, 'Pessoalmente', 'Bolo')]), NOW, far)) {
    const text = Potinhos.tell(it, ago(it.days)); seen.add(text);
    assert.match(text, /^[A-ZÉ].*\.$/); assert.ok(text.length < 170, text);
    assert.doesNotMatch(text, /—|–|undefined|null|de há|sumiu|culpa|devia/, text);
  }
  assert.ok(seen.size > 20);
  assert.equal(Potinhos.sum(Potinhos.of(person([talk(0, 'Ligação', 'x')]), NOW, true)), 'Tudo cheinho por aqui.', 'longe, o abraço não vira pedido');
  assert.equal(Potinhos.sum(Potinhos.of(person([talk(0, 'Ligação', 'x')]), NOW)), 'O de abraço aceita um pouquinho.');
});

test('a figurinha dos potinhos existe', () => assert.equal(Album.ALL.find(f => f.id === 'potes').page, 'segredos'));
