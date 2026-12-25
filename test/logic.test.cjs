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
  assert.equal(Oi.waLink('', 'Oi & tchau'), 'https://api.whatsapp.com/send?text=Oi%20%26%20tchau');
  assert.equal(Oi.waLink('(11) 99999-9999', '🎉'), 'https://api.whatsapp.com/send?phone=5511999999999&text=%F0%9F%8E%89');
});

test('no céu ninguém fica em cima de ninguém, do sol ou fora da tela', () => {
  for (const w of [320, 360, 390, 600, 768, 1040, 1920]) for (const n of [1, 2, 3, 6, 7, 10, 25]) for (const spread of [0, 9, 60]) {
    const people = Array.from({ length: n }, (_, i) => Oi.cleanPerson({ id: `p${i}`, name: `P ${i}`, every: 30, talks: talk(Oi.addDays(NOW, -i * spread)) }));
    const pages = Oi.pages(people, NOW, w), crowd = Math.max(...pages.map(q => q.length)), where = `${w}/${n}/${spread}`;
    assert.deepEqual(pages.flat().map(p => p.id).sort(), people.map(p => p.id).sort(), 'ninguém some nem aparece duas vezes');
    const parts = pages.map(q => Oi.sky(q, NOW, w, { crowd, top: 116 }));
    assert.equal(new Set(parts.map(q => `${q.h}/${q.size}`)).size, 1, 'todas as partes têm a mesma altura');
    for (const { points, size, h, sun } of parts) for (const a of points) {
      assert.ok(a.x >= size / 2 && a.x <= w - size / 2 && a.y >= size / 2 && a.y <= h - size / 2, where);
      assert.ok(Math.hypot(a.x - sun.x, a.y - sun.y) >= (sun.r + size / 2) * 0.86, `sol ${where}`);
      for (const b of points) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= size * 0.9, `${where}: ${Math.hypot(a.x - b.x, a.y - b.y)} < ${size}`);
    }
  }
});

test('quem sumiu fica mais alto no céu, e a primeira parte mistura quem espera com quem floresceu', () => {
  const near = person({ id: 'a', talks: talk(NOW) }), far = person({ id: 'b', talks: talk('2026-01-01') });
  const { points } = Oi.sky([near, far], NOW, 390), y = id => points.find(q => q.id === id).y;
  assert.ok(y('b') < y('a') - 80);
  const many = Array.from({ length: 40 }, (_, i) => person({ id: `p${i}`, name: `P ${String(i).padStart(2, '0')}`, birthday: i === 3 ? { d: Number(NOW.slice(8)), m: Number(NOW.slice(5, 7)) } : null, talks: talk(Oi.addDays(NOW, -i * 5)) }));
  const [first, ...rest] = Oi.pages(many, NOW, 390), ids = first.map(p => p.id);
  assert.equal(first.length, 8);
  assert.ok(ids.includes('p3'), 'quem faz festa nesta semana aparece logo');
  assert.ok(['p39', 'p38', 'p37'].every(id => ids.includes(id)), 'quem mais espera aparece logo');
  assert.ok(first.filter(p => Oi.status(p, NOW).ratio < 1).length >= 4, 'metade do primeiro céu está florida');
  const names = rest.flat().map(p => p.name);
  assert.deepEqual(names, [...names].sort(), 'o resto fica em ordem alfabética');
  assert.ok(rest.every(q => q.length >= 6 && q.length <= 8), 'nenhuma parte fica quase vazia');
  assert.deepEqual(Oi.pages([], NOW, 390), []);
});

test('constelação: liga todo mundo do grupo sem fechar volta, e o grupo vai no backup', () => {
  const dots = [[0, 0], [10, 0], [90, 0], [20, 0], [95, 5]].map(([x, y], i) => ({ id: i, x, y })), lines = Oi.links(dots);
  assert.equal(lines.length, 4);
  assert.equal(new Set(lines.flat()).size, 5);
  assert.ok(lines.every(([a, b]) => Math.hypot(a.x - b.x, a.y - b.y) <= 70));
  assert.deepEqual(Oi.links([]), []);
  const people = [person({ group: 'Trabalho' }), person({ group: ' Família ' }), person({ group: 'Família' }), person({ group: 7 }), person({})];
  assert.deepEqual(Oi.groups(people), ['Família', 'Trabalho']);
  assert.equal('group' in people[3], false);
  assert.equal(person({ group: 'x'.repeat(90) }).group.length, 24);
  assert.deepEqual(Oi.readBackup(JSON.stringify({ people })).map(p => p.group), ['Trabalho', 'Família', 'Família', undefined, undefined]);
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

test('número no ícone conta gente com dia marcado, uma vez cada, e deixa a saudade de fora', () => {
  const party = person({ name: 'Bia', birthday: { d: 23, m: 12, y: null }, reminders: [{ id: 'r', date: '2026-12-20', text: 'oi' }] });
  const late = person({ name: 'Caio' }), note = person({ name: 'Davi', talks: talk('2026-12-01'), reminders: [{ id: 'q', date: NOW, text: 'boa sorte' }] });
  assert.equal(Oi.dated([party, late, note], NOW), 2);
  assert.equal(Oi.dated([late], NOW), 0);
  assert.equal(Oi.dated([], NOW), 0);
});

test('a plaquinha do céu troca de lado quando ia encostar no nome do vizinho', () => {
  const at = (id, name, x, y) => ({ id, person: { name }, x, y }), size = 70, me = at('a', 'Jô', 200, 300);
  assert.equal(Oi.tagSide(me, [me], size, 'recado'), 'right');
  assert.equal(Oi.tagSide(me, [me, at('b', 'Rafa', 258, 230)], size, 'recado'), 'left');
  assert.equal(Oi.tagSide(me, [me, at('b', 'Rafa', 258, 230), at('c', 'Caio', 150, 230)], size, 'recado'), 'right', 'sem lado livre, fica onde estava');
  assert.equal(Oi.tagSide(me, [me, at('b', 'Rafa', 250, 120)], size, 'recado'), 'right', 'vizinho longe não muda nada');
});
test('casal e família de quem já mora no céu viram assunto, sem mexer na ordem dos outros', () => {
  const p = Oi.cleanPerson({ name: 'Ana Souza', likes: ['café', 'praia'], talks: [{ date: '2026-08-01', via: 'WhatsApp' }] }), near = [{ id: 'b', name: 'Bia', kin: 'casal' }, { id: 'c', name: 'Caio', kin: 'trabalho' }, { id: 'd', name: 'Duda', kin: 'familia' }, { id: 'e', name: 'Elo' }];
  const plain = Oi.subjects(p, 'overdue', '2026-08-10'), more = Oi.subjects(p, 'overdue', '2026-08-10', near), added = more.filter(s => s.key.startsWith('laco-'));
  assert.deepEqual(added.map(s => s.label), ['Bia', 'Duda']); assert.deepEqual(more.filter(s => !added.includes(s)), plain);
  for (const s of added) for (const t of s.lines) { assert.ok(t.includes('Ana') && t.includes(s.label)); assert.doesNotMatch(t, /undefined|—/); }
});

test('com dois ou três amigos o céu fica equilibrado', () => {
  const who = n => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, every: 30, talks: [], snooze: null }));
  for (const w of [320, 390, 1100]) for (const n of [2, 3]) {
    const xs = Oi.sky(who(n), '2026-12-25', w).points.map(q => q.x), mid = xs.reduce((a, b) => a + b, 0) / n;
    assert.ok(Math.abs(mid - w / 2) < w * 0.06, `${n} em ${w}: ${mid}`);
  }
});

test('um lembrete vai sozinho pro calendário, sem levar o resto da pessoa', () => {
  const p = person({ id: 'a', name: 'Ana', birthday: { d: 5, m: 3, y: null }, moons: [{ id: 'm', name: 'Ivo', birthday: { d: 1, m: 2, y: null } }], reminders: [{ id: 'r1', date: '2027-01-10', text: 'Boa prova & boa sorte', done: false }], plan: { id: 'x', kind: 'som', date: '2027-01-12', time: '23:00', made: NOW } });
  const one = Oi.calendar([p], NOW, 'msg-r1'); assert.equal(one.count, 1); assert.match(one.text, /Boa prova/); assert.doesNotMatch(one.text, /Aniversário|role-x/);
  const g = new URL(Oi.googleLink(one.events[0])); assert.equal(g.searchParams.get('dates'), '20270110T090000/20270110T091500'); assert.equal(g.searchParams.get('details'), 'Boa prova & boa sorte');
  const role = Oi.calendar([p], NOW, 'role-x').events; assert.equal(role.length, 1); assert.equal(new URL(Oi.googleLink(role[0])).searchParams.get('dates'), '20270112T230000/20270113T010000');
  assert.equal(new URL(Oi.googleLink(Oi.calendar([p], NOW, 'niver-a').events[0])).searchParams.get('recur'), 'RRULE:FREQ=YEARLY');
  assert.equal(Oi.calendar([p], NOW, 'nada').count, 0);
});

test('a marca dos passos da criação não puxa estilo de outra tela', () => {
  const fs = require('node:fs'), css = fs.readFileSync('src/style.css', 'utf8'), mark = fs.readFileSync('src/app.js', 'utf8').match(/guide\.step \? '([\w-]+)' : ''/)[1];
  assert.deepEqual((css.match(new RegExp(`[^,{}\\n]*\\.${mark}\\b`, 'g')) || []).filter(s => !s.includes(`.guide.${mark}`)), []);
});

test('sem pressa: a saudade nunca bate, as datas continuam', () => {
  const now = '2026-07-15', quiet = person({ every: 0, birthday: { d: 18, m: 7 }, talks: [{ date: '2023-01-10', via: 'WhatsApp' }] });
  assert.equal(quiet.every, 0);
  assert.equal(Oi.readBackup(JSON.stringify({ people: [quiet] }))[0].every, 0, 'a cópia guarda a escolha');
  for (const p of [quiet, person({ every: 0 })]) {
    const s = Oi.status(p, now);
    assert.equal(s.due, false); assert.ok(s.ratio <= 0.3, 'segue florido');
    assert.ok(!Oi.agenda([p], now).today.some(it => it.kind === 'overdue'));
  }
  assert.ok(Oi.agenda([quiet], now).upcoming.some(it => it.kind === 'birthday'));
  assert.equal(Oi.agenda([quiet], '2026-07-18').today[0].kind, 'birthday');
  for (const bad of [null, '', undefined, -4, 'x']) assert.equal(person({ every: bad }).every, 30, 'só o zero de verdade vale');
  const talks = [0, 7, 14, 21, 28, 35].map(d => ({ date: Oi.addDays('2026-06-01', d), via: 'WhatsApp' }));
  assert.equal(require('../src/ritmo.js').offer(person({ every: 0, talks }), now), null, 'e ninguém sugere ritmo');
  for (const j of require('../src/potinhos.js').of(quiet, now)) assert.ok(Number.isFinite(j.level));
});

test('nome da agenda com enfeite, e número com operadora ou sem DDD', () => {
  for (const [name, first, two] of [['🌸 Bia', 'Bia', 'B'], ['👩‍🦰 Mari Souza', 'Mari', 'MS'], ['~ Leo ~', 'Leo', 'L'], ['(Zé) trabalho', 'Zé', 'ZT'], ['Bia 🌸', 'Bia', 'B'], ['J. R. Santos', 'J. R. Santos', 'JS'], ['D. Lúcia', 'D. Lúcia', 'DL'], ['Vizinha Cida', 'Vizinha Cida', 'VC'], ['Ana P.', 'Ana', 'AP'], ['João-Pedro', 'João-Pedro', 'J']]) { assert.equal(Oi.firstName(name), first); assert.equal(Oi.initials(name), two); }
  assert.equal(Oi.initials('Dra. Ana Beatriz'), 'AB'); assert.equal(Oi.initials('Dr. Leo'), 'DL'); assert.equal(Oi.firstName('❤️'), '❤️'); assert.equal([...Oi.initials('❤️')].length, 1);
  assert.equal(Oi.phoneDigits('0 15 11 90000-0000'), '5511900000000');
  assert.equal(Oi.phoneDigits('+55 (011) 90000-0000'), '5511900000000');
  assert.equal(Oi.phoneDigits('55 90000-0000'), '5555900000000');
  assert.doesNotMatch(Oi.waLink('90000-0000', 'oi'), /phone=/);
});

test('link guardado como gosto não vira assunto de conversa', () => {
  const p = person({ likes: ['https://loja.exemplo.com/caneca', 'café'] });
  const said = JSON.stringify(Oi.subjects(p, 'overdue', '2026-08-10'));
  assert.ok(!said.includes('https://') && said.includes('café'));
});

test('dois com o mesmo nome: desempata sem mostrar pedaço de enfeite', () => {
  for (const [name, short] of [['Bia Souza', 'Bia S.'], ['Bia (trampo)', 'Bia T.'], ['Bia 🌸', 'Bia 🌸'], ['🌸 Bia', 'Bia 🌸'], ['Bia', 'Bia'], ['Tia Lu', 'Tia Lu'], ['Tia Lu Prado', 'Tia Lu P.'], ['Bia de Sá', 'Bia S.']]) assert.equal(Oi.shortName(name), short);
});
