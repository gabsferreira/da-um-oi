const test = require('node:test');
const assert = require('node:assert/strict');
const Role = require('../src/role.js');
const Oi = require('../src/logic.js');
const NOW = '2026-12-24';
const person = extra => Oi.cleanPerson({ name: 'Bia Souza', every: 7, ...extra });

test('o rolê passa pela limpeza dos dados, e o que não presta fica de fora', () => {
  const p = person({ plan: { id: 'a', kind: 'filme', date: '2026-12-27', time: '16:30', what: '  Matinê   no centro ', made: NOW } });
  assert.deepEqual(p.plan, { id: 'a', kind: 'filme', date: '2026-12-27', made: NOW, what: 'Matinê no centro', time: '16:30' });
  assert.deepEqual(Oi.cleanPerson(JSON.parse(JSON.stringify(p))).plan, p.plan);
  assert.equal(person({ plan: { date: 'ontem' } }).plan, undefined); assert.equal('plan' in person({}), false);
  const odd = person({ plan: { date: '2026-12-27', time: '25:00', kind: 'x' } }).plan; assert.equal(odd.time, undefined); assert.equal(odd.kind, 'cafe');
});

test('convite fala o dia do jeito que a gente fala', () => {
  const p = person({ plan: { kind: 'cafe', date: '2026-12-26', time: '16:00', made: NOW } });
  assert.equal(Role.lines(p, NOW)[0], 'Oi, Bia! Bora se ver? Pensei em um café, sábado, dia 26, às 16:00. Topa?');
  assert.match(Role.lines(p, '2026-12-25')[0], /^Oi, Bia! Tá de pé: um café, amanhã, às 16:00\?$/, 'na véspera vira confirmação');
  assert.equal(Role.when({ date: '2027-01-02' }, NOW), 'sábado, dia 2 de janeiro');
  p.plan.date = NOW; assert.match(Role.lines(p, NOW)[0], /Pensei em um café, hoje, às 16:00/, 'marcado hoje pra hoje ainda é convite');
});

test('com rolê marcado, ninguém cobra saudade; no dia ele aparece e depois pergunta', () => {
  const p = person({ talks: [{ date: '2026-10-01', via: 'WhatsApp' }] }), kinds = now => Oi.agenda([p], now).today.map(it => it.kind);
  assert.deepEqual(kinds(NOW), ['overdue']);
  p.plan = Role.clean({ kind: 'bar', date: '2026-12-27', made: NOW });
  assert.deepEqual(kinds(NOW), []); assert.equal(Oi.agenda([p], NOW).upcoming[0].kind, 'meet'); assert.equal(Oi.agenda([p], NOW).upcoming[0].inDays, 3);
  assert.deepEqual(kinds('2026-12-27'), ['meet']); assert.deepEqual(kinds('2026-12-29'), ['meet']); assert.equal(Oi.dated([p], '2026-12-27'), 1);
  assert.deepEqual(kinds('2027-01-30'), ['overdue'], 'depois de três semanas ele para de perguntar');
  p.talks.push({ id: 'z', date: '2026-12-27', via: 'WhatsApp', note: '' }); assert.deepEqual(kinds('2026-12-27'), ['meet'], 'mensagem não é encontro');
  p.talks.push({ id: 'y', date: '2026-12-27', via: 'Pessoalmente', note: '' }); assert.deepEqual(kinds('2026-12-27'), []); assert.equal(Role.of(p, '2026-12-28'), null);
});

test('o que a pessoa gosta vem na frente, e os dias não se repetem', () => {
  assert.equal(Role.ideas(person({ likes: ['cerveja artesanal'] }))[0].key, 'bar'); assert.equal(Role.ideas(person({}))[0].key, 'cafe'); assert.equal(Role.ideas(person({ likes: ['vinil'] })).length, Role.KINDS.length);
  assert.deepEqual(Role.days('2026-12-24'), [['0', 'Hoje'], ['1', 'Amanhã'], ['2', 'Sábado'], ['3', 'Domingo']]);
  assert.deepEqual(Role.days('2026-12-26'), [['0', 'Hoje'], ['1', 'Amanhã']]); assert.deepEqual(Role.days('2026-12-27'), [['0', 'Hoje'], ['1', 'Amanhã'], ['6', 'Sábado']]);
});

test('vai pro calendário com hora, e vira a noite sem quebrar', () => {
  const p = person({ id: 'p1', plan: { id: 'r1', kind: 'som', date: '2026-12-31', time: '23:00', made: NOW } }), { text, count } = Oi.calendar([p], NOW);
  assert.equal(count, 1); assert.match(text, /UID:role-r1@da-um-oi/); assert.match(text, /DTSTART:20261231T230000/); assert.match(text, /DTEND:20270101T010000/); assert.match(text, /SUMMARY:Um som ao vivo com Bia Souza/);
  delete p.plan.time; assert.match(Oi.calendar([p], NOW).text, /DTSTART:20261231T090000/); assert.equal(Oi.calendar([p], '2027-01-01').count, 0);
});

test('rolê da turma é um só: um cartão, um evento e um convite que conta quem mais vai', () => {
  const plan = { id: 'g1', kind: 'comer', date: '2026-12-26', time: '20:00', made: NOW }, bia = person({ id: 'b', plan }), rafa = person({ id: 'r', name: 'Rafa Lins', plan }), ana = person({ id: 'a', name: 'Ana Reis', plan: { ...plan, id: 'g2' } }), all = [bia, rafa, ana];
  assert.deepEqual(Role.mates(bia, all).map(q => q.id), ['r']); assert.deepEqual(Role.mates(person({}), all), []);
  const soon = Oi.agenda(all, NOW).upcoming.filter(it => it.kind === 'meet'); assert.equal(soon.length, 2);
  assert.deepEqual(soon.map(it => it.crew.map(q => q.id).sort().join()).sort(), ['a', 'b,r']);
  assert.equal(Role.lines(bia, NOW, 'Rafa')[0], 'Oi, Bia! Bora se ver? Pensei em uma comida boa, sábado, dia 26, às 20:00. Tô chamando Rafa também. Topa?');
  const { text, count } = Oi.calendar(all, NOW); assert.equal(count, 2); assert.match(text.replace(/\r\n /g, ''), /SUMMARY:Uma comida boa com Bia Souza e Rafa Lins/); assert.equal(text.match(/UID:role-g1@/g).length, 1);
  // Bia foi e contou. Rafa ainda não: o cartão segue só com ele.
  bia.talks.push({ id: 't', date: '2026-12-26', via: 'Pessoalmente', note: '' });
  assert.deepEqual(Oi.agenda(all, '2026-12-27').today.filter(it => it.plan?.id === 'g1').map(it => it.crew.map(q => q.id)), [['r']]);
});

test('a lista de rolês junta a turma, põe o mais perto na frente e esquece o que passou', () => {
  const a = person({ id: 'a', plan: { id: 'longe', kind: 'praia', date: '2027-02-10', made: NOW } }), b = person({ id: 'b', plan: { id: 'perto', kind: 'bar', date: '2026-12-26', made: NOW } }), c = person({ id: 'c', plan: b.plan }), d = person({ id: 'd', plan: { id: 'foi', kind: 'bar', date: '2026-12-20', made: '2026-12-10' } });
  assert.deepEqual(Role.all([a, b, c, d], NOW).map(x => [x.plan.id, x.crew.map(p => p.id).join('')]), [['perto', 'bc'], ['longe', 'a']]);
  assert.deepEqual(Role.all([], NOW), []);
});
