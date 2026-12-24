const test = require('node:test'), assert = require('node:assert/strict');
const Bichos = require('../src/bichos.js'), Oi = require('../src/logic.js'), Busca = require('../src/busca.js'), Convite = require('../src/convite.js');
const NOW = '2026-12-24', pip = { kind: 'cachorro', name: 'Pipoca' };

test('só entra bicho conhecido, com nome, sem repetir e até três', () => {
  assert.deepEqual(Bichos.clean([{ kind: 'dragao', name: 'Fogo' }, { kind: 'gato', name: '  ' }, { kind: 'gato', name: ' Peão ', cor: 'cinza' }, { kind: 'gato', name: 'peao' }, null]), [{ kind: 'gato', name: 'Peão', cor: 'cinza' }]);
  assert.equal(Bichos.clean(['a', 'b', 'c', 'd'].map(name => ({ kind: 'peixe', name }))).length, Bichos.MAX);
  assert.deepEqual(Bichos.clean('nada'), []); assert.deepEqual(Bichos.clean([{ ...pip, cor: 'caramelo' }, { kind: 'coelho', name: 'Neve', cor: 'xadrez' }]), [pip, { kind: 'coelho', name: 'Neve' }]);
});
test('toda espécie tem cor de fábrica e toda cor existe', () => {
  for (const k of Bichos.KINDS) assert.match(Bichos.hex({ kind: k.key, name: 'x' }), /^#[0-9a-f]{6}$/);
  assert.equal(Bichos.hex({ kind: 'gato', name: 'x', cor: 'preto' }), Bichos.COLORS.find(c => c[0] === 'preto')[2]);
});
test('o cadastro guarda os bichos e quem não tem fica sem o campo', () => {
  assert.deepEqual(Oi.cleanPerson({ name: 'Ana', pets: [pip] }).pets, [pip]);
  assert.equal('pets' in Oi.cleanPerson({ name: 'Ana' }), false); assert.equal('pets' in Oi.cleanPerson({ name: 'Ana', pets: [{ kind: 'x' }] }), false);
});
test('o bicho entra na roda de assuntos', () => {
  const p = Oi.cleanPerson({ name: 'Ana Souza', likes: ['café'], pets: [pip] });
  const labels = Oi.subjects(p, 'overdue', NOW).map(s => s.label); assert.ok(labels.includes('Pipoca') && labels.includes('Café'));
  const about = Oi.subjects(p, 'overdue', NOW).find(s => s.label === 'Pipoca'); assert.equal(about.icon, '🐶');
  for (const text of about.lines) assert.ok(text.includes('Pipoca') && text.includes('Ana') && !text.includes('—'), text);
});
test('a busca acha pelo nome, pela espécie e por apelidos', () => {
  const people = [Oi.cleanPerson({ name: 'Ana', pets: [pip] }), Oi.cleanPerson({ name: 'Bia', pets: [{ kind: 'gato', name: 'Peão' }] }), Oi.cleanPerson({ name: 'Caio' })];
  const who = q => Busca.find(people, q, NOW).map(r => r.person.name);
  assert.deepEqual(who('pipoca'), ['Ana']); assert.deepEqual(who('quem tem cachorro?'), ['Ana']); assert.deepEqual(who('gatinha'), ['Bia']); assert.deepEqual(who('bichos').sort(), ['Ana', 'Bia']);
});
test('o bicho viaja no convite e entra sem tirar o que já estava', () => {
  const guest = Convite.given(Convite.give(Oi.cleanPerson({ id: 'a', name: 'Ana', pets: [{ kind: 'gato', name: 'Peão', cor: 'cinza' }, pip] }))).person, p = Oi.cleanPerson({ id: 'a', name: 'Ana', pets: [{ kind: 'cachorro', name: 'pipoca' }] });
  assert.deepEqual(guest.pets, [{ kind: 'gato', name: 'Peão', cor: 'cinza' }, pip]);
  assert.deepEqual(Convite.gains(p, guest).pets.map(b => b.name), ['Peão']);
  Convite.join(p, guest); assert.deepEqual(p.pets.map(b => b.name), ['Peão', 'pipoca']); assert.deepEqual(Convite.gains(p, guest).pets, []);
});
