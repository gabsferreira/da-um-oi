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

test('órbita não empilha pessoas nem sai do quadro', () => {
  for (const size of [300, 340, 420]) for (const n of [1, 2, 6, 10, 25]) {
    const people = Array.from({ length: n }, (_, i) => Oi.cleanPerson({ id: `p${i}`, name: `P ${i}`, every: 30, talks: talk(NOW) }));
    const { points, hidden } = Oi.orbit(people, NOW, size);
    assert.equal(points.length + hidden, n);
    for (const a of points) {
      assert.ok(a.x >= 30 && a.x <= size - 30 && a.y >= 30 && a.y <= size - 30);
      for (const b of points) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 44, `${size}/${n}`);
    }
  }
});

test('quem sumiu fica mais longe do centro', () => {
  const near = person({ id: 'a', talks: talk(NOW) }), far = person({ id: 'b', talks: talk('2026-01-01') });
  const { points } = Oi.orbit([near, far], NOW, 340);
  const dist = id => { const p = points.find(q => q.id === id); return Math.hypot(p.x - 170, p.y - 170); };
  assert.ok(dist('b') > dist('a') + 50);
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
