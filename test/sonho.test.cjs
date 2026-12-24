const test = require('node:test'), assert = require('node:assert'), S = require('../src/sonho.js');
const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const bia = { name: 'Bia', days: 3, fresh: 1, party: false, soon: null, night: false, likes: ['café', 'trilha'], pets: [{ kind: 'cao', name: 'Pipoca' }], pet: { name: 'Jujuba' }, talked: 7, memories: [{ id: 'a1', text: 'Karaokê até tarde', when: '3 de março' }], guest: 'Téo' };

test('a volta passa por todo mundo uma vez, sem repetir quem acabou de sair', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  for (let n = 1; n < 60; n++) for (const last of [null, ...ids]) {
    const out = S.order(ids, last, dice(n));
    assert.deepEqual([...out].sort(), ids); assert.notEqual(out[0], last);
  }
  assert.deepEqual(S.order(['a'], 'a'), ['a']); assert.deepEqual(S.order([]), []);
});
test('o passeio começa na hora de agora e atravessa o dia', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(n => S.hourAt('tarde', n)), ['tarde', 'noite', 'manha', 'dia', 'tarde']);
  assert.equal(S.hourAt('noite', 4, 1), 'manha'); assert.equal(S.hourAt('xis', 0), 'manha');
});
test('sempre três cenas: o mundim inteiro e duas de perto, sem repetir', () => {
  for (let n = 1; n < 200; n++) {
    const list = S.scenes(bia, dice(n)), keys = list.map(s => s.key);
    assert.equal(list.length, 3); assert.equal(keys[0], null); assert.equal(new Set(keys).size, 3);
    assert.ok(keys.includes('flor:a1'), 'a lembrança tem lugar garantido');
    assert.ok(list.every(s => s.text && !/undefined|null/.test(s.text)));
  }
});
test('mundim novinho, sem nada anotado, também tem o que mostrar', () => {
  const list = S.scenes({ name: 'Rui', days: null, fresh: 0, party: false, soon: null, night: false, likes: [], pets: [], pet: null, talked: 0, memories: [], guest: null }, dice(3));
  assert.equal(list[0].text, 'um mundim novinho, esperando o primeiro oi'); assert.deepEqual(list.map(s => s.key), [null, 'amigo']);
});
test('a frase de abertura conta como as coisas estão, sem cobrar', () => {
  const say = more => S.opening({ ...bia, ...more });
  assert.match(say({ party: true }), /festa/); assert.match(say({ soon: 1 }), /amanhã/); assert.match(say({ soon: 4 }), /faltam 4 dias/);
  assert.match(say({ role: 0 }), /hoje tem rolê/); assert.match(say({ role: 1, soon: 1 }), /amanhã tem rolê/); assert.match(say({ role: 5 }), /faltam 5 dias pro rolê/); assert.match(say({ role: 5, soon: 4 }), /festa/); assert.match(say({ role: 0, party: true }), /festa/);
  assert.equal(say({ days: 0 }), 'vocês se falaram hoje'); assert.equal(say({ days: 1 }), 'vocês se falaram ontem');
  assert.match(say({ days: 90, fresh: 0.1 }), /à espera de um oi/); assert.match(say({ days: 20, fresh: 0.6 }), /saudadinha/); assert.match(say({ days: 5 }), /faz 5 dias/);
  for (const more of [{}, { fresh: 0.1, days: 90 }, { fresh: 0.6, days: 20 }]) assert.doesNotMatch(say(more), /culpa|esquec|abandon|deveria|precisa/);
});
