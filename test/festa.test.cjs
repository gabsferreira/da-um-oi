const test = require('node:test');
const assert = require('node:assert/strict');
const Oi = require('../src/logic.js');
const Gostos = require('../src/gostos.js');
const Festas = require('../src/festas.js');

const NOW = '2026-12-23';
const born = (id, days) => { const d = Oi.addDays(NOW, days % 365); return Oi.cleanPerson({ id: `p${id}`, name: `P${id}`, birthday: { d: Number(d.slice(8)), m: Number(d.slice(5, 7)) } }); };

test('ideias de presente saem dos gostos, sem repetir o que já está na lista', () => {
  const first = Gostos.gifts(['café'], []);
  assert.equal(first[0].text, 'Pacote de café especial');
  const have = [first[0].text.toUpperCase()], next = Gostos.gifts(['café'], have);
  assert.ok(!next.some(g => g.text === first[0].text));
  assert.equal(new Set(first.map(g => g.text)).size, first.length);
  assert.deepEqual(Gostos.gifts(['café', 'vinil'], []).slice(0, 2).map(g => g.icon), ['☕', '🎶']);
  // Sem gosto nenhum, ou com gosto que o app não conhece, ainda tem ideia.
  assert.ok(Gostos.gifts([], []).length >= 3);
  assert.ok(Gostos.gifts(['chaveiros'], []).length >= 3);
});

test('todo gosto que o app conhece tem ideias de presente curtas', () => {
  for (const idea of Gostos.ideas) {
    const list = Gostos.gifts([idea], []);
    assert.ok(list.filter(g => g.icon !== '💛').length >= 4, idea);
    for (const g of list) assert.ok(g.text.length <= 46 && !/[—–]/.test(g.text), g.text);
  }
});

test('a festa começa a ser montada uma semana antes', () => {
  const b = { d: 30, m: 12 };
  assert.equal(Oi.partyIn(b, '2026-12-22'), null);
  assert.equal(Oi.partyIn(b, '2026-12-23'), 7);
  assert.equal(Oi.partyIn(b, '2026-12-29'), 1);
  assert.equal(Oi.partyIn(b, '2026-12-30'), 0);
  assert.equal(Oi.partyIn(b, '2026-12-31'), null);
  assert.equal(Oi.partyIn({ d: 2, m: 1 }, '2026-12-30'), 3);
  assert.equal(Oi.partyIn(null, NOW), null);
});

test('presente dado guarda o dia, e o antigo sem dia continua valendo', () => {
  const p = Oi.cleanPerson({ name: 'Ana', gifts: [{ text: 'a', done: true, doneAt: '2026-12-01' }, { text: 'b', done: true }, { text: 'c', done: false, doneAt: '2026-12-01' }, { text: 'd', done: true, doneAt: 'ontem' }] });
  assert.deepEqual(p.gifts.map(g => g.doneAt), ['2026-12-01', undefined, undefined, undefined]);
  assert.deepEqual(p.gifts.map(g => g.done), [true, true, false, true]);
  assert.deepEqual(Oi.readBackup(JSON.stringify({ people: [p] })), [p]);
});

test('o calendário avisa também uma semana antes do aniversário', () => {
  const p = Oi.cleanPerson({ name: 'Ana Souza', birthday: { d: 5, m: 3 }, reminders: [{ text: 'Oi', date: '2027-01-10' }] });
  const { text } = Oi.calendar([p], NOW);
  assert.equal(text.match(/TRIGGER:-P7D/g).length, 1);
  assert.match(text, /Falta uma semana pro aniversário de Ana Souza/);
  assert.equal(text.match(/BEGIN:VALARM/g).length, text.match(/END:VALARM/g).length);
});

test('na roda do ano ninguém fica em cima de ninguém, do meio ou fora da tela', () => {
  for (const w of [320, 360, 390, 600, 768, 1280]) for (const n of [1, 3, 5, 8, 12, 18, 30]) for (const gap of [0, 1, 3, 12, 30]) {
    const o = Oi.wheel(Array.from({ length: n }, (_, i) => born(i, i * gap)), NOW, w), where = `${w}/${n}/${gap}`, c = o.side / 2;
    assert.equal(o.points.length + o.hidden, n, where);
    assert.ok(o.points.length >= Math.min(n, 2) && (n > 6 || o.points.length === n) && o.size >= 26 && o.side <= w, where);
    if (n > 6) for (const a of o.points) assert.ok(Math.abs(a.a - o.angle(a.inDays)) < 0.52, `longe do dia dele ${where}`);
    for (const a of o.points) {
      assert.ok(a.x >= o.size / 2 && a.x <= o.side - o.size / 2 && a.y >= o.size / 2 && a.y <= o.side - o.size / 2, where);
      assert.ok(Math.hypot(a.x - c, a.y - c) >= o.hub + o.size / 2 - 1, `meio ${where}`);
      for (const b of o.points) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= o.size, `${where} ${o.size}`);
    }
  }
});

test('a roda anda no sentido do relógio e conta quem faz festa primeiro', () => {
  const o = Oi.wheel([born(1, 200), born(2, 20), born(3, 20), Oi.cleanPerson({ name: 'Sem data' })], NOW, 390);
  assert.deepEqual(o.points.map(q => q.inDays), [20, 20, 200]);
  assert.deepEqual(o.next.map(q => q.id), ['p2', 'p3']);
  assert.ok(o.points[0].x > o.side / 2 && o.points[2].x < o.side / 2, 'os próximos ficam à direita, os distantes à esquerda');
  assert.deepEqual(Oi.wheel([], NOW, 390).points, []);
});

test('as próximas festas do ano, em qualquer dia', () => {
  assert.deepEqual(Festas.next('2026-12-24').slice(0, 2).map(f => [f.key, f.inDays]), [['natal', 1], ['anonovo', 8]]);
  assert.equal(Festas.next('2026-12-25')[0].inDays, 0);
  assert.equal(Festas.next('2026-12-26').at(-1).key, 'natal');
  const y = Object.fromEntries(Festas.next('2027-01-02').map(f => [f.key, f.date]));
  assert.equal(y.pascoa, '2027-03-28');
  assert.equal(y.carnaval, '2027-02-09');
  for (let i = 0; i < 366; i += 5) for (const f of Festas.next(Oi.addDays(NOW, i))) assert.ok(f.inDays >= 0 && f.inDays <= 386 && f.icon && f.name);
});

test('nome do mês sai da frente do nome de quem faz aniversário nele', () => {
  for (const w of [320, 375, 430]) for (let m = 1; m <= 12; m++) {
    const o = Oi.wheel([{ id: 'a', name: 'Marcelina', birthday: { d: 15, m } }], '2026-12-25', w);
    for (const p of o.points) for (const t of o.months) assert.ok(Math.abs(p.x - t.x) >= 30 || Math.abs(p.y + o.size / 2 + 6 - t.y) >= 14, `${t.label} em ${w}px`);
    assert.ok(o.months.length >= 7);
  }
});
