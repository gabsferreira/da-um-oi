const test = require('node:test'), assert = require('node:assert');
const Pontes = require('../src/pontes.js'), Fios = require('../src/fios.js'), Oi = require('../src/logic.js');
const P = (id, likes = [], more = {}) => Oi.cleanPerson({ id, name: id, likes, ...more }), DAY = '2026-12-24';

test('sugere quem não se conhece e tem gosto em comum', () => {
  const people = [P('ana', ['café', 'praia']), P('bia', ['cafeteria']), P('caio', ['xadrez'])], got = Pontes.of(people, DAY);
  assert.equal(got.length, 1);
  assert.deepEqual([got[0].a.id, got[0].b.id, got[0].both[0].a, got[0].both[0].b], ['ana', 'bia', 'café', 'cafeteria']);
});
test('quem já se conhece, ou não combina, fica de fora', () => {
  const people = [P('ana', ['café'], { group: 'Faculdade' }), P('bia', ['café'], { group: 'Faculdade' })];
  assert.equal(Pontes.of(people, DAY).length, 0);
  const two = [P('ana', ['café']), P('bia', ['café'])];
  assert.equal(Pontes.of(two, DAY).length, 1);
  assert.equal(Pontes.of(two, DAY, [Fios.key('bia', 'ana')]).length, 0);
  Fios.tie(two[0], two[1], two); assert.equal(Pontes.of(two, DAY).length, 0);
});
test('fio que você soltou continua valendo como ideia', () => {
  const people = [P('ana', ['café'], { group: 'Trabalho' }), P('bia', ['café'], { group: 'Trabalho' })];
  Fios.cut(people[0], people[1], people);
  assert.equal(Pontes.of(people, DAY).length, 1);
});
test('conta quem pode ajudar e cada pessoa aparece uma vez só', () => {
  const people = [P('ana', ['café']), P('bia', ['café']), P('caio', ['café']), P('duda', ['café']), P('elo', [], { ties: ['ana', 'bia', 'caio', 'duda'] })], got = Pontes.of(people, DAY);
  assert.equal(got.length, 2); assert.equal(new Set(got.flatMap(q => [q.a.id, q.b.id])).size, 4);
  assert.deepEqual(got[0].via, ['elo']);
});
test('no máximo três duplas, sempre as mesmas na mesma semana', () => {
  const people = Array.from({ length: 40 }, (_, i) => P(`p${i}`, ['café', i % 2 ? 'praia' : 'futebol'])), ids = day => Pontes.of(people, day).map(q => q.key).join();
  assert.equal(Pontes.of(people, DAY).length, 3); assert.equal(ids('2026-12-22'), ids('2026-12-24')); assert.notEqual(ids(DAY), ids('2027-01-20'));
});
test('gosto que o Mundim não conhece só vale se for igual', () => {
  assert.equal(Pontes.shared(P('ana', ['numismática']), P('bia', ['filatelia'])).length, 0);
  assert.equal(Pontes.shared(P('ana', ['Numismática']), P('bia', ['numismática ']))[0].a, 'Numismática');
  assert.equal(Pontes.shared(P('ana', ['café', 'chá']), P('bia', ['café'])).length, 1);
});
test('as falas perguntam antes, com ou sem gosto em comum', () => {
  for (const taste of ['café', '']) { const list = Pontes.lines('Ana', 'Bia', taste); assert.equal(list.length, 3); assert.equal(new Set(list).size, 3); for (const l of list) { assert.match(l, /Ana/); assert.match(l, /Bia/); assert.doesNotMatch(l, /undefined|—/); } }
});
test('a lista do que não combina só aceita dupla de verdade', () => {
  assert.deepEqual(Pontes.clean(['a|b', 'a|b', 'a', 5, null, '<x>|b']), ['a|b']); assert.deepEqual(Pontes.clean('nada'), []);
});
test('trezentos amigos ainda saem num piscar de olhos', () => {
  const people = Array.from({ length: 300 }, (_, i) => P(`p${i}`, ['café', 'praia', 'futebol', 'cinema'])), t = Date.now(); Pontes.of(people, DAY); assert.ok(Date.now() - t < 1500);
});
test('gostos no céu: junta quem curte a mesma coisa, do mais popular pro menos', () => {
  const people = [P('ana', ['café', 'Vela aromática']), P('bia', ['cafeteria', 'xadrez']), P('caio', ['xadrez', 'cafezinho']), P('duda', ['vela aromática', 'pesca']), P('elo', ['xadrez'])], got = Pontes.themes(people);
  assert.deepEqual(got.map(q => q.ids), [['ana', 'bia', 'caio'], ['bia', 'caio', 'elo'], ['ana', 'duda']]);
  // Cada um escreveu de um jeito: vale o nome do cantinho. Todo mundo igual: vale o que você escreveu.
  assert.deepEqual(got.map(q => q.label), ['Cafeteria', 'Xadrez', 'Vela aromática']);
  assert.ok(!got.some(q => q.ids.includes('duda') && q.label === 'Pesca')); assert.deepEqual(Pontes.themes([]), []); assert.deepEqual(Pontes.themes([P('ana', ['café', 'cafezinho'])]), []);
});
test('muita gente e muito gosto: a lista fica curta e rápida', () => {
  const all = ['café', 'praia', 'futebol', 'xadrez', 'vinil', 'yoga', 'bike', 'livros', 'cinema', 'teatro', 'pesca', 'crochê'], people = Array.from({ length: 300 }, (_, i) => P(`p${i}`, [all[i % 12], all[(i * 5) % 12], all[(i * 7 + 1) % 12]])), t = performance.now();
  const got = Pontes.themes(people); assert.equal(got.length, 10); assert.ok(got.every((q, i) => !i || q.ids.length <= got[i - 1].ids.length)); assert.ok(performance.now() - t < 200);
});
test('quem mais curte: os mesmos gostos, sem a própria pessoa', () => {
  const people = [P('ana', ['café', 'Vela aromática', 'pesca']), P('bia', ['cafeteria', 'xadrez']), P('caio', ['xadrez', 'cafezinho']), P('duda', ['vela aromática'])], by = id => people.find(q => q.id === id);
  assert.deepEqual(Pontes.alike(people, by('ana')).map(q => [q.label, q.ids]), [['Cafeteria', ['bia', 'caio']], ['Vela aromática', ['duda']]]);
  assert.equal(Pontes.alike(people, by('ana'), 1).length, 1); assert.deepEqual(Pontes.alike([by('ana')], by('ana')), []);
});
