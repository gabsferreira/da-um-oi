const test = require('node:test');
const assert = require('node:assert/strict');
const Jardim = require('../src/jardim.js');
const Oi = require('../src/logic.js');

const NOW = '2026-12-23';
const talk = (n, note = '', extra = {}) => ({ id: `t${n}`, date: Oi.addDays(NOW, -n), via: 'WhatsApp', note, ...extra });
const friend = (talks, extra = {}) => Oi.cleanPerson({ id: 'p1', name: 'Ana', every: 14, talks, ...extra });
const types = p => Jardim.story(p).map(e => e.type).join(' ');

test('a flor de uma lembrança é sempre a mesma e todas as espécies aparecem', () => {
  assert.deepEqual(Jardim.flower('abc'), Jardim.flower('abc'));
  const many = Array.from({ length: 300 }, (_, i) => Jardim.flower(`x${i}`));
  assert.deepEqual([...new Set(many.map(f => f.kind))].sort(), [...Jardim.KINDS].sort());
  assert.ok(new Set(many.map(f => f.tint)).size >= Jardim.TINTS.length);
  for (const f of many) assert.match(Jardim.svg(f), /^<svg[^]*<\/svg>$/);
});

test('o canteiro guarda as mais novas, só as anotadas, da mais antiga pra mais nova', () => {
  const p = friend(Array.from({ length: 40 }, (_, i) => talk(i, i % 2 ? `papo ${i}` : ''))), bed = Jardim.bed(p);
  assert.equal(bed.length, Jardim.BED);
  assert.equal(bed.at(-1).note, 'papo 1');
  assert.ok(bed.every((f, i) => !i || bed[i - 1].date < f.date));
  assert.deepEqual(Jardim.bed(friend([talk(3)])), []);
});

test('a história vem do mais novo pro mais antigo, com degraus, saudade e presentes', () => {
  const p = friend([talk(200, 'primeira'), talk(100), talk(98, 'terceira')], { gifts: [{ text: 'Livro', done: true, doneAt: Oi.addDays(NOW, -98) }, { text: 'Bolo' }, { text: 'Vela', done: true }] });
  assert.equal(types(p), 'gift step talk talk gap step talk');
  const [gift, pet, third, , gap, tree, first] = Jardim.story(p);
  assert.equal(gift.text, 'Livro');
  assert.equal(pet.step.key, 'bicho');
  assert.equal(tree.step.key, 'arvore');
  assert.equal(gap.days, 100);
  assert.ok(first.flower && third.flower);
});

test('duas conversas no mesmo dia ficam na ordem em que foram contadas', () => {
  const p = friend([talk(5, 'manhã'), { ...talk(5, 'noite'), id: 'outra' }]);
  assert.deepEqual(Jardim.story(p).filter(e => e.type === 'talk').map(e => e.talk.note), ['noite', 'manhã']);
  assert.equal(Jardim.bed(p).at(-1).note, 'noite');
});

test('a saudade só aparece quando passou bastante do combinado', () => {
  assert.equal(types(friend([talk(60), talk(16)])), 'talk step talk');
  assert.equal(types(friend([talk(70), talk(10)])), 'talk gap step talk');
  assert.equal(types(friend([talk(130), talk(10)], { every: 90 })), 'talk step talk');
});

test('papo no dia do aniversário ganha destaque', () => {
  const [d] = Jardim.story(friend([talk(0)], { birthday: { d: 23, m: 12, y: null } })).filter(e => e.type === 'talk');
  assert.equal(d.party, true);
  assert.equal(Jardim.story(friend([talk(1)], { birthday: { d: 23, m: 12, y: null } })).at(-1).party, false);
});

test('quem não tem conversa tem uma história vazia', () => assert.deepEqual(Jardim.story(friend([])), []));
