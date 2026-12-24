const test = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Convite = require('../src/convite.js');

const rafa = more => Oi.cleanPerson({ id: 'p-rafa', name: 'Rafa Lins', likes: ['corrida'], ...more });

test('o convite leva só o cadastro e o primeiro nome', () => {
  const code = Convite.ask(rafa({ phone: '11 90000-0000', notes: [{ text: 'segredo', date: '2026-01-01' }] }));
  const text = Buffer.from(code.replace(/-p/g, '+').replace(/-b/g, '/'), 'base64').toString();
  assert.deepEqual(JSON.parse(text), { v: 1, i: 'p-rafa', n: 'Rafa' });
  const { name, person } = Convite.asked(code);
  assert.equal(name, 'Rafa'); assert.equal(person.id, 'p-rafa'); assert.deepEqual(person.likes, []);
});

test('convite sem nome vale pra qualquer pessoa', () => {
  const { name, person } = Convite.asked(Convite.ask(null));
  assert.equal(name, ''); assert.ok(person.id); assert.equal(person.talks.length, 0);
});

test('o que o amigo montou volta inteiro, com acento e emoji', () => {
  const p = rafa({ name: 'Rafinha', likes: ['pão de queijo', 'sétima arte 🎬'], birthday: { d: 29, m: 2, y: null }, look: { cabelo: 'moicano', tinta: 'azul' } });
  const back = Convite.given(Convite.give(p, '  saudade, viu? 💛 '));
  assert.equal(back.person.name, 'Rafinha'); assert.deepEqual(back.person.likes, p.likes); assert.deepEqual(back.person.look, p.look);
  assert.deepEqual(back.person.birthday, { d: 29, m: 2, y: null }); assert.equal(back.note, 'saudade, viu? 💛');
});

test('o link só usa letras, números e hífen, e nunca termina em hífen', () => {
  for (let i = 0; i < 300; i++) {
    const code = Convite.give(rafa({ likes: [String.fromCodePoint(0x1f300 + i), 'ÿ?>~'.repeat(i % 5 + 1)] }));
    assert.match(code, /^[A-Za-z0-9-]+$/); assert.doesNotMatch(code, /-$/); assert.ok(Convite.given(code));
  }
});

test('link cortado, inventado ou enorme não quebra nada', () => {
  const code = Convite.give(rafa(), 'oi');
  for (const bad of ['', 'abc', code.slice(0, -7), code + 'xx', 'a'.repeat(9000), null, undefined]) assert.equal(Convite.given(bad), null);
  const evil = data => Convite.given(Buffer.from(JSON.stringify(data)).toString('base64').replace(/\+/g, '-p').replace(/\//g, '-b').replace(/=/g, ''));
  assert.equal(evil({ v: 1 }), null); assert.equal(evil({ v: 2, n: 'x' }), null); assert.equal(evil([1]), null);
  const odd = evil({ v: 1, i: '"><img>', n: 'Lu', b: [31, 2, 99], l: [1, {}, 'a', 'a', ...Array.from({ length: 80 }, (_, i) => `gosto ${i}`)], k: { cabelo: 'inventado', x: 1 }, r: 'z'.repeat(999), talks: [{ date: '2026-01-01', note: 'falso' }] });
  assert.match(odd.person.id, /^[\w-]+$/); assert.equal(odd.person.birthday, null); assert.equal(odd.person.likes.length, 24);
  assert.equal(odd.person.look, undefined); assert.equal(odd.note.length, Convite.NOTE); assert.deepEqual(odd.person.talks, []);
});

test('acha o link no meio da mensagem colada', () => {
  const code = Convite.give(rafa());
  assert.equal(Convite.spot(`Prontinho! Olha: https://exemplo.test/x/#/chegou/${code}\nbeijo`), code);
  assert.equal(Convite.spot('sem link nenhum'), null);
});

test('volta pra pessoa certa: pelo cadastro e, se não houver, pelo nome', () => {
  const a = rafa(), b = Oi.cleanPerson({ id: 'outro', name: 'rafa lins ' });
  assert.equal(Convite.target([b, a], rafa()), a); assert.equal(Convite.target([b], rafa()), b);
  assert.equal(Convite.target([Oi.cleanPerson({ name: 'Bia' })], rafa()), null);
});

test('juntar soma gostos, troca o visual e guarda o que já era seu', () => {
  const p = rafa({ name: 'Rafa do vôlei', likes: ['Corrida', 'café'], birthday: { d: 3, m: 5, y: 1996 }, look: { cabelo: 'curto' }, talks: [{ date: '2026-01-01' }], notes: [{ text: 'n', date: '2026-01-01' }] });
  const guest = Convite.given(Convite.give(rafa({ likes: ['corrida', 'praia'], birthday: { d: 3, m: 5, y: null }, look: { cabelo: 'moicano' } }))).person;
  assert.deepEqual(Convite.gains(p, guest), { likes: ['praia'], pets: [], look: true, birthday: null, world: '' });
  Convite.join(p, guest);
  assert.deepEqual(p.likes, ['Corrida', 'café', 'praia']); assert.deepEqual(p.look, { cabelo: 'moicano' });
  assert.equal(p.name, 'Rafa do vôlei'); assert.equal(p.birthday.y, 1996); assert.equal(p.talks.length, 1); assert.equal(p.notes.length, 1);
  assert.deepEqual(Convite.gains(p, guest), { likes: [], pets: [], look: false, birthday: null, world: '' });
});

test('o nome que o amigo deu pro mundim vai no link e vale mais que o seu', () => {
  const guest = Convite.given(Convite.give(rafa({ world: 'Baía do Café' }))).person, p = rafa({ world: 'Rafalândia' });
  assert.equal(guest.world, 'Baía do Café'); assert.equal(Convite.gains(p, guest).world, 'Baía do Café');
  Convite.join(p, guest); assert.equal(p.world, 'Baía do Café'); assert.equal(Convite.gains(p, guest).world, '');
  Convite.join(p, Convite.given(Convite.give(rafa({}))).person); assert.equal(p.world, 'Baía do Café', 'sem nome no link, o seu fica');
});

test('aniversário que o amigo contou vale mais que o anotado', () => {
  const p = rafa({ birthday: { d: 5, m: 5, y: 1996 } }), guest = rafa({ birthday: { d: 3, m: 5, y: null } });
  assert.deepEqual(Convite.join(p, guest).birthday, { d: 3, m: 5, y: null });
});

test('a visita vira história', () => {
  const p = rafa();
  assert.equal(Convite.came(p), false);
  p.talks.push({ id: 'a', date: '2026-01-01', via: '', note: Convite.story('oi') });
  assert.equal(Convite.came(p), true); assert.match(p.talks[0].note, /“oi”/);
});
