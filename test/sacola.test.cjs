const { test } = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Sacola = require('../src/sacola.js');
const NOW = '2026-12-24', who = (id, name, more = {}) => Oi.cleanPerson({ id, name, every: 30, ...more });
const day = n => { const d = Oi.addDays(NOW, n); return { d: Number(d.slice(8)), m: Number(d.slice(5, 7)), y: null }; };

test('quem faz aniversário antes vem primeiro, e quem não tem data fica no fim', () => {
  const g = [{ text: 'Livro' }], s = Sacola.of([who('a', 'Ana', { gifts: g }), who('b', 'Beto', { gifts: g, birthday: day(40) }), who('c', 'Caco', { gifts: g, birthday: day(0) })], NOW);
  assert.deepEqual(s.picked.map(r => r.p.id), ['c', 'b', 'a']); assert.equal(s.total, 3); assert.deepEqual(s.bare, []);
});

test('presente dado sai da lista, vai pra história, e a pessoa volta a ganhar sugestão', () => {
  const s = Sacola.of([who('a', 'Ana', { likes: ['café'], gifts: [{ text: 'Livro', done: true, doneAt: '2026-05-01' }, { text: 'Bolo', done: true, doneAt: '2026-11-01' }] })], NOW);
  assert.equal(s.total, 0); assert.deepEqual(s.given.map(q => q.g.text), ['Bolo', 'Livro']);
  assert.equal(s.bare[0].ideas.length, 2); assert.ok(s.bare[0].ideas.every(i => i.text && i.icon));
});

test('sem ninguém, a sacola abre vazia', () => assert.deepEqual(Sacola.of([], NOW), { picked: [], bare: [], given: [], total: 0 }));

test('a lista pra levar tem uma linha por pessoa', () => {
  const s = Sacola.of([who('a', 'Ana Lu', { gifts: [{ text: 'Livro' }, { text: 'Chá' }] }), who('b', 'Beto')], NOW);
  assert.equal(Sacola.text(s.picked), 'Presentes\nAna Lu: Livro, Chá');
});
