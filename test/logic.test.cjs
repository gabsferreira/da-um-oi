const test = require('node:test');
const assert = require('node:assert/strict');
const Oi = require('../src/logic.js');

const NOW = '2026-12-23';
const person = extra => Oi.cleanPerson({ name: 'Ana Souza', every: 30, ...extra });
const talk = date => [{ date, via: 'WhatsApp' }];
const kinds = (p, now = NOW) => Oi.agenda([p], now).today.map(i => i.kind);

test('próximo aniversário vira o ano e calcula a idade', () => {
  assert.deepEqual(Oi.nextBirthday({ d: 2, m: 1, y: 1995 }, NOW), { date: '2027-01-02', inDays: 10, turning: 32 });
  assert.equal(Oi.nextBirthday({ d: 23, m: 12, y: null }, NOW).inDays, 0);
});

test('29 de fevereiro cai em 28 nos anos comuns', () => {
  assert.equal(Oi.nextBirthday({ d: 29, m: 2 }, '2027-01-01').date, '2027-02-28');
  assert.equal(Oi.nextBirthday({ d: 29, m: 2 }, '2028-01-01').date, '2028-02-29');
});

test('lembra de falar só quando passa do combinado', () => {
  assert.deepEqual(kinds(person({ talks: talk('2026-11-24') })), []);
  assert.deepEqual(kinds(person({ talks: talk('2026-11-23') })), ['overdue']);
  assert.deepEqual(kinds(person({})), ['overdue']);
});

test('adiar esconde até a data', () => {
  const p = person({ talks: talk('2026-01-01'), snooze: '2026-12-24' });
  assert.deepEqual(kinds(p), []);
  assert.deepEqual(kinds(p, '2026-12-24'), ['overdue']);
});

test('aniversário aparece no dia, some depois de falar e tem parabéns atrasado', () => {
  const birthday = { d: 23, m: 12 };
  assert.deepEqual(kinds(person({ birthday, talks: talk('2026-12-20') })), ['birthday']);
  assert.deepEqual(kinds(person({ birthday, talks: talk(NOW) })), []);
  assert.deepEqual(kinds(person({ birthday, talks: talk('2026-12-20') }), '2026-12-25'), ['belated']);
  assert.deepEqual(kinds(person({ birthday, talks: talk('2026-12-20') }), '2026-12-27'), []);
});

test('parabéns atrasado funciona na virada do ano', () => {
  assert.deepEqual(kinds(person({ birthday: { d: 31, m: 12 }, talks: talk('2026-12-20') }), '2027-01-01'), ['belated']);
});

test('mensagem agendada aparece no dia e continua se atrasar', () => {
  const p = person({ talks: talk('2026-12-22'), reminders: [{ text: 'Boa sorte!', date: NOW }] });
  assert.deepEqual(kinds(p, '2026-12-22'), []);
  assert.equal(Oi.agenda([p], '2026-12-22').upcoming.length, 1);
  assert.deepEqual(kinds(p), ['reminder']);
  assert.deepEqual(kinds(p, '2026-12-26'), ['reminder']);
});

test('telefone brasileiro ganha 55 e internacional fica igual', () => {
  assert.equal(Oi.phoneDigits('(11) 90000-0000'), '5511900000000');
  assert.equal(Oi.phoneDigits('011 90000-0000'), '5511900000000');
  assert.equal(Oi.phoneDigits('+351 900 000 000'), '351900000000');
  assert.equal(Oi.phoneDigits('+55 11 90000-0000'), '5511900000000');
  assert.equal(Oi.waLink('', 'Oi & tchau'), 'https://wa.me/?text=Oi%20%26%20tchau');
});

test('no céu ninguém fica em cima de ninguém, do sol ou fora da tela', () => {
  for (const w of [320, 360, 390, 600, 768, 1040, 1920]) for (const n of [1, 2, 3, 6, 7, 10, 25]) for (const spread of [0, 9, 60]) {
    const people = Array.from({ length: n }, (_, i) => Oi.cleanPerson({ id: `p${i}`, name: `P ${i}`, every: 30, talks: talk(Oi.addDays(NOW, -i * spread)) }));
    const { points, hidden, size, h, sun } = Oi.sky(people, NOW, w), where = `${w}/${n}/${spread}`;
    assert.equal(points.length + hidden, n);
    for (const a of points) {
      assert.ok(a.x >= size / 2 && a.x <= w - size / 2 && a.y >= size / 2 && a.y <= h - size / 2, where);
      assert.ok(Math.hypot(a.x - sun.x, a.y - sun.y) >= (sun.r + size / 2) * 0.86, `sol ${where}`);
      for (const b of points) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= size * 0.9, `${where}: ${Math.hypot(a.x - b.x, a.y - b.y)} < ${size}`);
    }
  }
});

test('quem sumiu fica mais alto no céu, e o céu mostra primeiro quem espera há mais tempo', () => {
  const near = person({ id: 'a', talks: talk(NOW) }), far = person({ id: 'b', talks: talk('2026-01-01') });
  const { points } = Oi.sky([near, far], NOW, 390), y = id => points.find(q => q.id === id).y;
  assert.ok(y('b') < y('a') - 80);
  const many = Array.from({ length: 15 }, (_, i) => person({ id: `p${i}`, talks: talk(Oi.addDays(NOW, -i * 5)) }));
  assert.deepEqual(Oi.sky(many, NOW, 390).points.map(q => q.id).sort(), Array.from({ length: 10 }, (_, i) => `p${i + 5}`).sort());
});

test('calendário: repete todo ano, escapa texto e respeita 75 bytes por linha', () => {
  const p = person({ birthday: { d: 5, m: 3 }, gifts: [{ text: 'Livro; capa dura, azul' }], reminders: [{ text: 'Olá, tudo bem? '.repeat(20), date: '2027-01-10' }] });
  const { text, count } = Oi.calendar([p], NOW);
  assert.equal(count, 2);
  assert.match(text, /DTSTART:20270305T090000/);
  assert.match(text, /RRULE:FREQ=YEARLY/);
  assert.match(text, /Livro\\; capa dura\\, azul/);
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
});

test('backup vai e volta, e lixo é recusado ou limpo', () => {
  const people = Oi.samples(NOW);
  assert.deepEqual(Oi.readBackup(JSON.stringify({ people })), people);
  assert.throws(() => Oi.readBackup('{"x":1}'));
  assert.throws(() => Oi.readBackup('nada'));
  const [p] = Oi.readBackup(JSON.stringify({ people: [{ name: 'X', id: '"><img>', every: -4, birthday: { d: 40, m: 2 }, talks: [{ date: '2026-02-31' }] }, { name: '' }] }));
  assert.match(p.id, /^[\w-]+$/);
  assert.equal(p.every, 30);
  assert.equal(p.birthday, null);
  assert.deepEqual(p.talks, []);
});

test('os assuntos saem dos gostos, começam pela data e mudam a cada conversa', () => {
  const plain = '2026-08-10', keys = (p, kind, now = plain) => Oi.subjects(p, kind, now).map(s => s.key);
  const p = person({ likes: ['café', 'cinema'] });
  assert.deepEqual(keys(p, 'overdue'), ['gosto-café', 'gosto-cinema', 'oi']);
  assert.equal(keys(p, 'birthday')[0], 'niver');
  assert.equal(keys(p, 'belated')[0], 'niver');
  assert.equal(keys(p, 'overdue', '2026-12-24')[0], 'festa');
  p.talks.push({ id: 'a', date: plain, via: '', note: 'vai mudar de casa' });
  assert.deepEqual(keys(p, 'overdue'), ['gosto-cinema', 'gosto-café', 'papo', 'oi']);
  for (const kind of ['overdue', 'birthday', 'belated', 'reminder']) for (const s of Oi.subjects(p, kind, plain)) {
    assert.ok(s.icon && s.label && s.lines.length);
    for (const line of s.lines) { assert.match(line, /Ana/); assert.doesNotMatch(line, /—|undefined|null/); }
  }
  assert.deepEqual(keys(person({}), 'overdue'), ['oi']);
});

test('recado guarda sobre o que era, e o antigo sem isso continua valendo', () => {
  const p = person({ reminders: [{ date: '2026-12-30', text: 'Oi!', about: ' emprego novo ' }, { date: '2026-12-31', text: 'Oi de novo' }] });
  assert.equal(p.reminders[0].about, 'emprego novo');
  assert.ok(!('about' in p.reminders[1]));
  assert.match(Oi.calendar([p], NOW).text, /Sobre: emprego novo/);
});

test('nome curto respeita quem se chama por título', () => {
  assert.equal(Oi.firstName('Bia Souza'), 'Bia');
  assert.equal(Oi.firstName('  Téo '), 'Téo');
  assert.equal(Oi.firstName('Seu Zé'), 'Seu Zé');
  assert.equal(Oi.firstName('Tia Lu Pereira'), 'Tia Lu');
  assert.equal(Oi.firstName('Dra. Ana Lima'), 'Dra. Ana');
  assert.equal(Oi.firstName('Pai do Caio Reis'), 'Pai do Caio');
  assert.equal(Oi.firstName('Mãe'), 'Mãe');
  assert.equal(Oi.firstName('Vó'), 'Vó');
  assert.equal(Oi.firstName('Paiva Neto'), 'Paiva');
  assert.equal(Oi.firstName('Zé da Padaria'), 'Zé');
  assert.equal(Oi.firstName(''), '');
});
