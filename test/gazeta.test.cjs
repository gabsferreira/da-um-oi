const test = require('node:test');
const assert = require('node:assert/strict');
const Oi = require('../src/logic.js');
const Gostos = require('../src/gostos.js');
const Bichos = require('../src/bichos.js');
const Gazeta = require('../src/gazeta.js');

const NOW = '2026-11-18';
const person = (id, extra) => ({ ...Oi.cleanPerson({ name: `${id[0].toUpperCase()}${id.slice(1)} Souza`, every: 30, ...extra }), id });
const talk = (date, note = '') => ({ id: `t-${date}`, date, via: 'WhatsApp', note });
const days = (n, from = NOW) => Array.from({ length: n }, (_, i) => Oi.addDays(from, i));

test('a edição é a mesma o dia inteiro e muda no dia seguinte', () => {
  const people = Oi.samples(NOW).map((p, i) => ({ ...p, id: `a${i}` }));
  const flat = day => JSON.stringify(Gazeta.issue(people, day));
  assert.equal(flat(NOW), flat(NOW)); assert.equal(new Set(days(10).map(flat)).size, 10);
  assert.equal(Gazeta.issue(people, '2027-01-01').number, 1); assert.equal(Gazeta.issue(people, '2028-12-31').number, 366);
  assert.equal(Gazeta.issue(people, '2026-12-24').special.name, 'Natal'); assert.equal(Gazeta.issue(people, NOW).special, null);
});

test('festa é manchete, e a véspera e a volta também passam na frente do resto', () => {
  const party = person('ana', { birthday: { d: 18, m: 11, y: null } }), eve = person('bia', { birthday: { d: 19, m: 11, y: null } });
  const back = person('caio', { talks: [talk('2026-06-01'), talk('2026-11-17', 'Contou da mudança')] }), calm = person('davi', { likes: ['plantas'], pets: [{ kind: 'gato', name: 'Mia' }], talks: [talk('2026-11-10')] });
  assert.equal(Gazeta.issue([calm, back, eve, party], NOW).lead.key, 'festa'); assert.equal(Gazeta.issue([calm, back, eve], NOW).lead.key, 'vespera'); assert.equal(Gazeta.issue([calm, back], NOW).lead.key, 'volta');
  assert.match(Gazeta.issue([party], NOW).lead.title, /mundim de Ana$/);
});

test('as curtas não repetem a manchete nem o mesmo texto', () => {
  const people = ['ana', 'bia', 'caio', 'davi', 'eli', 'fabi', 'gil', 'hugo'].map((id, i) => person(id, { group: i % 2 ? 'Vizinhos' : 'Escola', likes: ['plantas', 'café'], pets: [{ kind: 'gato', name: `Mia ${i}` }], talks: [talk(Oi.addDays(NOW, -i * 9))] }));
  for (const day of days(60)) {
    const { lead, briefs } = Gazeta.issue(people, day), all = [lead, ...briefs];
    assert.equal(briefs.length, 4); assert.equal(new Set(all.map(s => s.title)).size, 5, day); assert.equal(new Set(all.map(s => s.text)).size, 5, day);
  }
});

test('a dupla que visita dois dias seguidos sai da manchete', () => {
  const people = [person('ana', { group: 'Vizinhos', likes: ['praia'], talks: [talk('2026-11-10')], pets: [{ kind: 'gato', name: 'Mia' }] }), person('bia', { group: 'Vizinhos', talks: [talk('2026-11-12')] })];
  const leads = days(40).map(day => Gazeta.issue(people, day).lead.key); assert.ok(leads.includes('visita')); assert.ok(leads.some(k => k !== 'visita'));
  assert.ok(!leads.some((k, i) => k === 'visita' && leads[i - 1] === 'visita'));
});

test('a previsão mostra poucos, só quem está com saudade, e festeja o céu limpo', () => {
  const far = ['ana', 'bia', 'caio', 'davi', 'eli'].map((id, i) => person(id, { talks: [talk(Oi.addDays(NOW, -60 - i))] })), near = person('fabi', { talks: [talk('2026-11-17')] }), newbie = person('gil');
  const sky = Gazeta.issue([...far, near], NOW).sky; assert.equal(sky.rows.length, 3); assert.equal(sky.rows[0].person.id, 'eli'); assert.equal(sky.text, 'Sol firme em 1 mundim.');
  assert.deepEqual(Gazeta.issue([near], NOW).sky.rows, []); assert.match(Gazeta.issue([near], NOW).sky.text, /todos/); assert.match(Gazeta.issue([newbie], NOW).sky.rows[0].text, /primeiro oi/);
});

test('todo gosto tem anúncio e todo bicho tem notícia', () => {
  assert.deepEqual(Object.keys(Gazeta.ADS).sort(), Gostos.all.map(g => g.kind).sort()); assert.deepEqual(Object.keys(Gazeta.PETS).sort(), Bichos.KINDS.map(k => k.key).sort());
  for (const [head, text] of Object.values(Gazeta.ADS)) { assert.match(head, /^[A-Z]/); assert.match(text, /\.$/); assert.doesNotMatch(head + text, /—|–/); }
});

test('o anúncio leva pra vontade de hoje, e quem já conversou hoje não anuncia', () => {
  const people = [person('ana', { likes: ['plantas'] }), person('bia', { likes: ['café'], talks: [talk(NOW)] }), person('caio', { likes: ['colecionar selos'] })];
  assert.deepEqual(Gazeta.issue(people, NOW).ads.map(a => [a.person.id, a.kind]), [['ana', 'planta']]);
});

test('na charada só uma pessoa combina com as pistas', () => {
  const people = [person('ana', { likes: ['plantas', 'café'] }), person('bia', { likes: ['café'], pets: [{ kind: 'gato', name: 'Mia' }] }), person('caio', { likes: ['plantas'], birthday: { d: 2, m: 3, y: null } }), person('davi', { fuso: 'lisboa' }), person('eli')];
  const seen = new Set();
  for (const day of days(80)) {
    const { clue, answer, options } = Gazeta.issue(people, day).riddle; seen.add(answer);
    assert.equal(options.length, 3); assert.equal(new Set(options).size, 3); assert.ok(options.some(p => p.id === answer)); assert.notEqual(answer, 'eli');
    if (clue === 'Gosta de café.' || clue === 'Gosta de plantas.') assert.fail(clue);
    if (/café/.test(clue) && answer === 'bia') assert.match(clue, /gato/);
  }
  assert.equal(seen.size, 4);
  assert.equal(Gazeta.issue(people.slice(0, 2), NOW).riddle, null); assert.equal(Gazeta.issue([person('x'), person('y'), person('z')], NOW).riddle, null);
  // Gostos iguais escritos de outro jeito também contam como iguais.
  assert.equal(Gazeta.issue([person('a', { likes: ['café'] }), person('b', { likes: ['cafezinho'] }), person('c', { likes: ['cafés'] })], NOW).riddle, null);
});

test('o rolê marcado vira notícia: agenda, véspera e manchete do dia, uma vez só pra turma toda', () => {
  const plan = date => ({ id: 'r1', kind: 'bar', date, time: '20:00', made: '2026-11-01' });
  const crew = date => [...['ana', 'bia', 'caio'].map(id => ({ ...person(id, { talks: [talk('2026-11-10')] }), plan: plan(date) })), person('davi', { talks: [talk('2026-11-10')] })];
  const news = date => { const it = Gazeta.issue(crew(date), NOW); return { lead: it.lead, all: [it.lead, ...it.briefs].filter(s => s.key === 'role') }; };
  const today = news(NOW); assert.equal(today.lead.key, 'role'); assert.equal(today.lead.title, 'É hoje: um barzinho com Ana, Bia e Caio'); assert.match(today.lead.text, /^É às 20:00\./); assert.equal(today.all.length, 1);
  assert.match(news('2026-11-19').lead.title, /^Amanhã tem um barzinho/); assert.match(news('2026-11-21').all[0].title, /^Sábado, dia 21 tem um barzinho/); assert.deepEqual(news('2026-12-20').all, []);
  // Turma grande não estica a manchete.
  const many = ['ana', 'bia', 'caio', 'davi', 'eli', 'fabi'].map(id => ({ ...person(id, { talks: [talk('2026-11-10')] }), plan: plan(NOW) })); assert.equal(Gazeta.issue(many, NOW).lead.title, 'É hoje: um barzinho com Ana, Bia e mais 4');
  // Aniversário e rolê no mesmo dia: a festa é a manchete e o rolê é a primeira curta.
  const both = crew(NOW); both[0] = { ...both[0], birthday: { d: 18, m: 11, y: null } }; const it = Gazeta.issue(both, NOW); assert.equal(it.lead.key, 'festa'); assert.equal(it.briefs[0].key, 'role');
});

test('nenhum motivo de visita fica sem texto, nem no dia do rolê', () => {
  for (const day of days(40)) {
    const people = ['ana', 'bia', 'caio', 'davi'].map((id, i) => ({ ...person(id, { group: 'Vizinhos', likes: ['praia'], talks: [talk('2026-11-10')] }), plan: i < 2 ? { id: 'r1', kind: 'cafe', date: day, made: NOW } : null }));
    const it = Gazeta.issue(people, day); for (const s of [it.lead, ...it.briefs]) assert.doesNotMatch(`${s.title} ${s.text}`, /undefined|null/, day);
  }
});

test('céu com uma pessoa só ainda tem jornal', () => {
  const it = Gazeta.issue([person('ana')], NOW); assert.equal(it.riddle, null); assert.deepEqual(it.ads, []); assert.deepEqual(it.briefs, []); assert.equal(it.lead.key, 'calmo');
});

test('os fios do céu também são notícia, com o caminho pra acender no mapa', () => {
  const Fios = require('../src/fios.js'), of = (id, more = {}) => ({ ...person(id), ...more });
  const people = [of('ana', { ties: ['bia'], kin: { bia: 'casal' } }), of('bia', { ties: ['caio'] }), of('caio', { ties: ['davi'] }), of('davi', { ties: ['eli'] }), of('eli')], seen = new Map();
  for (const day of days(60)) for (const s of Gazeta.stories(people, day, p => Oi.firstName(p.name))) { seen.set(s.key + (s.tour || ''), s); assert.doesNotMatch(s.title + s.text, /undefined|NaN|—/); }
  assert.ok(seen.has('fioslonge') && seen.has('fioselo') && seen.has('laco')); assert.match(seen.get('fioslonge').title, /4 apertos de mão/); assert.equal(seen.get('fioselo').who.length, 3);
  assert.ok([...seen.values()].filter(s => s.tour).every(s => Fios.tours(people).some(t => t.key === s.tour)));
  assert.ok(!Gazeta.stories([of('ana'), of('bia')], NOW, p => p.name).some(s => ['fios', 'laco'].includes(s.key)));
});
