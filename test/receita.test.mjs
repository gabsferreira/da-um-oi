import test from 'node:test';
import assert from 'node:assert/strict';
import Oi from '../src/logic.js';
import { freshness, MAX_THINGS, recipe, thingFor } from '../planeta/src/receita.js';

test('o planeta só murcha com o tempo', () => {
  assert.equal(freshness(0), 1);
  assert.equal(freshness(2), 0);
  assert.equal(freshness(9), 0);
  let last = 1;
  for (let r = 0; r <= 3; r += 0.05) { assert.ok(freshness(r) <= last); last = freshness(r); }
  assert.ok(freshness(1) > 0.5, 'na hora combinada ainda está mais florido que murcho');
});

test('gostos viram objetos, com ou sem acento', () => {
  assert.equal(thingFor('Café coado'), 'caneca');
  assert.equal(thingFor('cerâmica'), 'vaso');
  assert.equal(thingFor('jogos de tabuleiro'), 'dados');
  assert.equal(thingFor('filmes de terror'), 'claquete');
  assert.equal(thingFor('astronomia'), 'placa');
  assert.equal(thingFor('chaveiros'), 'placa');
});

test('todo exemplo do app tem um planeta próprio e estável', () => {
  const people = Oi.samples('2026-12-23');
  const all = people.map(recipe);
  assert.deepEqual(all, people.map(recipe));
  assert.equal(new Set(all.map(r => r.seed)).size, people.length);
  for (const r of all) assert.ok(r.things.length >= 1 && r.things.every(t => t.kind !== 'placa'));
});

test('presente já dado não aparece e o chão não lota', () => {
  const p = Oi.cleanPerson({ name: 'Ana', likes: ['a', 'b', 'c', 'd', 'e', 'f'], gifts: [{ text: 'Livro', done: true }, { text: 'Bola' }] });
  const { things } = recipe(p);
  assert.equal(things.length, MAX_THINGS);
  assert.deepEqual(things.filter(t => t.gift).map(t => t.text), ['Bola']);
  assert.deepEqual(recipe(Oi.cleanPerson({ name: 'Zé' })).things, []);
});
