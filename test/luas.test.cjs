const test = require('node:test'), assert = require('node:assert/strict');
const Luas = require('../src/luas.js'), Oi = require('../src/logic.js'), Busca = require('../src/busca.js'), Convite = require('../src/convite.js'), Cofre = require('../src/cofre.js');
const NOW = '2026-12-24', duda = { id: 'l1', name: 'Duda', kind: 'amor' }, ivo = { id: 'l2', name: 'Ivo', kind: 'cria', what: 'ama dinossauro', birthday: { d: 29, m: 12, y: 2022 } };
const who = (name, more = {}) => Oi.cleanPerson({ id: name.toLowerCase(), name, ...more });

test('lua precisa de nome, não repete e tem limite', () => {
  assert.deepEqual(Luas.clean([duda, { ...duda, id: 'l9', name: ' dudá ' }, { name: '  ' }, null, ivo]), [duda, ivo]);
  assert.equal(Luas.clean(Array.from({ length: 20 }, (_, i) => ({ name: `L${i}` }))).length, Luas.MAX);
  assert.deepEqual(Luas.clean('nada'), []);
  const [odd] = Luas.clean([{ id: '"><img>', name: 'Zu', kind: 'chefe', birthday: { d: 31, m: 2 } }]);
  assert.match(odd.id, /^[\w-]+$/); assert.equal(odd.kind, 'amizade'); assert.equal('birthday' in odd, false);
  const twins = Luas.clean([{ id: 'x', name: 'A' }, { id: 'x', name: 'B' }]); assert.notEqual(twins[0].id, twins[1].id);
});
test('o cadastro e a cópia guardam as luas, e quem não tem fica sem o campo', () => {
  const p = who('Ana', { moons: [duda, ivo] });
  assert.deepEqual(p.moons, [duda, ivo]); assert.equal('moons' in who('Bia'), false); assert.equal('moons' in who('Bia', { moons: [{}] }), false);
  assert.deepEqual(Oi.readBackup(JSON.stringify({ people: [p] })), [p]); assert.deepEqual(Cofre.merge([p], [p]), [p]);
});
test('as festas vêm da mais perto pra mais longe', () => {
  const list = Luas.parties([who('Ana', { moons: [{ ...duda, birthday: { d: 1, m: 6 } }, ivo] }), who('Bia', { moons: [{ name: 'Lu', birthday: { d: 24, m: 12 } }] })], NOW);
  assert.deepEqual(list.map(q => [q.moon.name, q.person.name, q.inDays]), [['Lu', 'Bia', 0], ['Ivo', 'Ana', 5], ['Duda', 'Ana', 159]]); assert.equal(list[1].turning, 4);
});
test('festa de lua aparece no que vem por aí e nunca vira cobrança', () => {
  const p = who('Ana', { every: 30, moons: [ivo], talks: [{ id: 't', date: NOW, via: 'WhatsApp' }] }), a = Oi.agenda([p], NOW), up = a.upcoming.filter(q => q.kind === 'moon');
  assert.deepEqual(up.map(q => [q.moon.name, q.inDays]), [['Ivo', 5]]); assert.ok(!JSON.stringify(Object.entries(a).filter(([k]) => k !== 'upcoming')).includes('"kind":"moon"'));
});
test('a lua puxa assunto e, no dia da festa, passa na frente', () => {
  const p = who('Ana', { likes: ['café'], moons: [duda, ivo] }), on = now => Oi.subjects(p, 'overdue', now);
  const talk = on('2026-08-10').find(s => s.label === 'Duda'); assert.ok(talk); for (const t of talk.lines) assert.ok(t.includes('Duda') && t.includes('Ana') && !/—|undefined/.test(t), t);
  assert.ok(!on('2026-08-10').some(s => s.label === 'Festa de Ivo')); const cheer = on('2026-12-29').find(s => s.label === 'Festa de Ivo'); assert.ok(cheer && cheer.lines.every(t => t.includes('Ivo')));
});
test('o calendário leva o dia da lua', () => {
  const { text } = Oi.calendar([who('Ana', { moons: [duda, ivo] })], NOW); assert.match(text, /Aniversário de Ivo/); assert.doesNotMatch(text, /Aniversário de Duda/); assert.match(text, /DTSTART[^\r]*20261229/);
});
test('a busca acha o amigo pela lua', () => {
  const people = [who('Ana', { moons: [ivo] }), who('Bia')]; assert.deepEqual(Busca.find(people, 'ivo', NOW).map(r => r.person.name), ['Ana']); assert.deepEqual(Busca.find(people, 'dinossauro', NOW).map(r => r.person.name), ['Ana']);
});
test('o convite nunca conta das luas nem dos laços', () => {
  const p = who('Ana', { moons: [duda, ivo], ties: ['bia'], by: 'bia', apart: ['caio'] }), back = Convite.given(Convite.give(p)).person;
  for (const k of ['moons', 'ties', 'apart', 'by']) assert.equal(k in back, false, k);
});
test('cada laço tem recado, cor e nome', () => {
  assert.equal(new Set(Luas.KINDS.map(k => k.icon)).size, Luas.KINDS.length);
  for (const k of Luas.KINDS) { const m = { name: 'Duda', kind: k.key }, h = Luas.hue(m); assert.ok(h >= 0 && h < 360); assert.ok(Luas.lines(m, 'Ana').length > 1); assert.equal(typeof Luas.label(m), 'string'); }
});
