const test = require('node:test');
const assert = require('node:assert/strict');
const Capsula = require('../src/capsula.js');
const Oi = require('../src/logic.js');
const Busca = require('../src/busca.js');
const Jardim = require('../src/jardim.js');

const NOW = '2026-12-24';
const caps = (open, extra = {}) => ({ id: `c${open}`, text: 'Segredo de abacaxi', made: '2026-06-01', open, ...extra });
const friend = (capsules, extra = {}) => Oi.cleanPerson({ id: 'p1', name: 'Ana', every: 14, talks: [{ date: NOW, via: '' }], capsules, ...extra });

test('meses depois cai no mesmo dia, ou no último do mês', () => {
  assert.equal(Capsula.addMonths('2026-12-24', 6), '2027-06-24');
  assert.equal(Capsula.addMonths('2026-08-31', 6), '2027-02-28');
  assert.equal(Capsula.addMonths('2027-08-31', 6), '2028-02-29');
  assert.equal(Capsula.addMonths('2028-02-29', 12), '2029-02-28');
  assert.equal(Capsula.addMonths('2026-12-31', 12), '2027-12-31');
});

test('as datas prontas são sempre depois de hoje, mesmo no dia do aniversário', () => {
  for (const birthday of [null, { d: 24, m: 12, y: null }, { d: 25, m: 12, y: 1990 }, { d: 29, m: 2, y: null }]) {
    const list = Capsula.dates({ birthday }, NOW);
    // Aniversário hoje: o próximo já é daqui a um ano, então as duas datas viram uma só.
    assert.equal(list.length, birthday && birthday.d !== 24 ? 3 : 2);
    assert.equal(new Set(list.map(d => d[2])).size, list.length);
    for (const [, , date] of list) assert.ok(Oi.isDate(date) && date > NOW, date);
  }
  assert.equal(Capsula.dates({ birthday: { d: 24, m: 12, y: null } }, NOW)[0][2], '2027-12-24');
});

test('só guarda cápsula inteira, e quem não tem nenhuma continua igual', () => {
  assert.ok(!('capsules' in friend(undefined)));
  assert.ok(!('capsules' in friend([{ text: '', made: NOW, open: NOW }, { text: 'oi', made: 'ontem', open: NOW }, { text: 'oi', made: NOW }, null])));
  const p = friend([caps('2027-01-10', { opened: 'nunca', x: 1 })]);
  assert.deepEqual(p.capsules, [caps('2027-01-10')].map(c => ({ ...c })));
  assert.deepEqual(Oi.cleanPerson(JSON.parse(JSON.stringify(p))), p);
});

test('a pronta vem antes da fechada, e a lida vai pro fim', () => {
  const p = friend([caps('2026-07-01', { opened: '2026-07-02' }), caps('2027-05-01'), caps('2027-01-01'), caps(NOW)]);
  assert.deepEqual(Capsula.all(p, NOW).map(c => c.state), ['pronta', 'fechada', 'fechada', 'aberta']);
  assert.equal(Capsula.shown(p, NOW).open, NOW);
  assert.equal(Capsula.shown(p, NOW).more, 2);
  assert.equal(Capsula.shown(friend([caps('2026-07-01', { opened: '2026-07-02' })]), NOW), null);
  assert.equal(Capsula.shown(friend(), NOW), null);
});

test('a agenda chama no dia de abrir e avisa quando está perto', () => {
  const p = friend([caps(NOW), caps('2027-01-02'), caps('2028-01-01'), caps('2026-08-01', { opened: '2026-08-01' })]), a = Oi.agenda([p], NOW);
  assert.deepEqual(a.today.map(i => i.kind), ['capsule']);
  assert.deepEqual(a.upcoming.map(i => [i.kind, i.inDays]), [['capsule', 9]]);
  // Não abriu no dia? Continua esperando, sem sumir.
  assert.equal(Oi.agenda([friend([caps('2026-10-01')])], NOW).today[0].kind, 'capsule');
});

test('fechada, o texto não vaza pra agenda do celular nem pra busca', () => {
  const p = friend([caps('2027-01-02')]), { text, count } = Oi.calendar([p], NOW);
  assert.equal(count, 1);
  assert.match(text, /cápsula do tempo/);
  assert.ok(!text.includes('abacaxi'));
  assert.equal(Busca.find([p], 'abacaxi', NOW).length, 0);
  p.capsules[0].opened = NOW;
  assert.equal(Busca.find([p], 'abacaxi', NOW).length, 1);
  assert.equal(Oi.calendar([p], NOW).count, 0);
});

test('conta o que aconteceu enquanto ela dormia', () => {
  const p = friend([caps('2026-12-01', { opened: '2026-12-02' })], { talks: [{ date: '2026-06-01' }, { date: '2026-07-01', note: 'praia' }, { date: '2026-12-02' }, { date: NOW }], gifts: [{ text: 'a', done: true, doneAt: '2026-09-01' }, { text: 'b', done: true, doneAt: '2026-01-01' }] });
  assert.deepEqual(Capsula.since(p, p.capsules[0]), { days: 184, talks: 2, notes: 1, gifts: 1 });
  assert.match(Capsula.letter(p.capsules[0]), /^Em 1 de junho de 2026 .*\n\nSegredo de abacaxi$/);
  assert.deepEqual(Jardim.story(p).filter(e => e.type === 'capsule').map(e => [e.date, e.id]), [['2026-12-02', 'c2026-12-01']]);
});
