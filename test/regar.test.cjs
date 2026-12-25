const { test } = require('node:test');
const assert = require('node:assert/strict');
const Regar = require('../src/regar.js');
const Oi = require('../src/logic.js');

const NOW = '2026-12-24'; // quinta
let n = 0;
const friend = (more = {}) => Oi.cleanPerson({ id: `p${++n}`, name: `Pessoa ${n}`, every: 30, likes: ['café', 'trilha', 'livros', 'xadrez'], talks: [{ id: `t${n}`, date: Oi.addDays(NOW, -3) }], ...more });
const talked = days => [{ id: `t${n}x${days}`, date: Oi.addDays(NOW, -days) }];
const born = days => { const d = Oi.addDays(NOW, days); return { d: Number(d.slice(8)), m: Number(d.slice(5, 7)), y: null }; };

test('no máximo três paradas, uma por pessoa', () => {
  const people = Array.from({ length: 12 }, (_, i) => friend({ talks: talked(40 + i), likes: [], birthday: born(5 + i) }));
  const list = Regar.stops(people, NOW);
  assert.equal(list.length, 3);
  assert.equal(new Set(list.map(q => q.id)).size, 3);
});
test('quem espera há mais tempo vem primeiro, e depois a festa e o gosto', () => {
  const a = friend({ talks: talked(45) }), b = friend({ talks: talked(200) }), c = friend({ birthday: born(6) }), d = friend({ likes: [] });
  assert.deepEqual(Regar.stops([a, b, c, d], NOW).map(q => [q.kind, q.id]), [['oi', b.id], ['festa', c.id], ['gosto', d.id]]);
});
test('aniversário de hoje passa na frente de todo mundo', () => {
  const a = friend({ talks: talked(300) }), b = friend({ birthday: born(0) });
  assert.equal(Regar.stops([a, b], NOW)[0].id, b.id);
});
test('festa já cuidada não aparece de novo', () => {
  const gift = friend({ birthday: born(6), gifts: [{ id: 'g1', text: 'caneca' }] }), note = friend({ birthday: born(6), reminders: [{ id: 'r1', date: Oi.addDays(NOW, 6), text: 'Parabéns!' }] });
  assert.ok(!Regar.stops([gift, note], NOW).some(q => q.kind === 'festa'));
  const given = friend({ birthday: born(6), gifts: [{ id: 'g2', text: 'caneca', done: true }] });
  assert.ok(Regar.stops([given], NOW).some(q => q.kind === 'festa'));
});
test('quem você adiou descansa e quem já falou hoje não volta', () => {
  const off = friend({ talks: talked(90) }), today = friend({ talks: talked(0) });
  off.snooze = Oi.addDays(NOW, 1);
  assert.deepEqual(Regar.stops([off, today], NOW), []);
});
test('céu todo florido ainda rende um passeio, e céu vazio não quebra', () => {
  const a = friend({ talks: talked(2) }), b = friend({ talks: talked(9) });
  assert.deepEqual(Regar.stops([a, b], NOW), [{ kind: 'oi', id: b.id }]);
  assert.deepEqual(Regar.stops([], NOW), []);
});
test('cada parada sabe quando foi cuidada', () => {
  const p = friend({ talks: talked(40), likes: [] }), base = Regar.mark(p);
  assert.equal(Regar.done({ kind: 'oi' }, p, NOW, base), false);
  p.talks.push({ id: 'x', date: NOW }); assert.equal(Regar.done({ kind: 'oi' }, p, NOW, base), true);
  p.likes.push('café'); assert.equal(Regar.done({ kind: 'gosto' }, p, NOW, base), true);
  assert.equal(Regar.done({ kind: 'festa' }, p, NOW, base), false);
  p.gifts.push({ id: 'g', text: 'livro' }); assert.equal(Regar.done({ kind: 'festa' }, p, NOW, base), true);
});
test('lembrete da semana: só aceita dia e hora de verdade', () => {
  assert.deepEqual(Regar.clean({ day: 0, time: '19:00' }), { day: 0, time: '19:00', last: null });
  for (const bad of [null, 'x', {}, { day: 7, time: '19:00' }, { day: null, time: '19:00' }, { day: 1, time: '25:00' }, { day: 1, time: '9:00' }]) assert.equal(Regar.clean(bad), null);
});
test('a próxima vez cai no dia certo, inclusive hoje', () => {
  const plan = { day: 4, time: '19:00', last: null };
  assert.equal(Regar.next(plan, NOW, '08:00'), NOW);
  assert.equal(Regar.next(plan, NOW, '19:30'), '2026-12-31');
  assert.equal(Regar.next({ day: 0, time: '19:00' }, NOW, '08:00'), '2026-12-27');
  assert.ok(Regar.isDay(plan, NOW)); assert.ok(!Regar.isDay({ ...plan, last: NOW }, NOW)); assert.ok(!Regar.isDay(null, NOW));
  assert.equal(Regar.said({ day: 0, time: '19:00' }), 'todo domingo às 19h'); assert.equal(Regar.said({ day: 2, time: '08:30' }), 'toda terça às 8h30');
});
test('arquivo de calendário: repete toda semana, avisa na hora e cabe nas linhas', () => {
  const text = Regar.calendar({ day: 0, time: '23:55' }, NOW, '08:00', 'https://exemplo.com/app/#/regar');
  for (const line of ['DTSTART:20261227T235500', 'DTEND:20261228T000500', 'RRULE:FREQ=WEEKLY;BYDAY=SU', 'UID:regar@da-um-oi', 'TRIGGER:PT0M', 'URL:https://exemplo.com/app/#/regar']) assert.ok(text.includes(`${line}\r\n`), line);
  for (const line of text.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75);
});
test('o link do Google Agenda leva dia e repetição, sem nome de ninguém', () => {
  const u = new URL(Regar.google({ day: 3, time: '08:00' }, NOW, '08:00', 'https://exemplo.com/#/regar')).searchParams;
  assert.equal(u.get('dates'), '20261230T080000/20261230T081000');
  assert.equal(u.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=WE');
  assert.match(u.get('details'), /#\/regar$/);
});

test('app instalado no iPhone: o calendário não leva pro navegador vazio', () => {
  const plan = { day: 0, time: '19:00' }, text = Regar.calendar(plan, '2026-12-25', '08:00', ''), open = text.replace(/\r\n /g, '');
  assert.ok(!open.includes('URL:') && open.includes('Abra pelo ícone do Mundim'));
  assert.ok(new URL(Regar.google(plan, '2026-12-25', '08:00', '')).searchParams.get('details').includes('Abra pelo ícone'));
});
