const test = require('node:test');
const assert = require('node:assert/strict');
const Cofre = require('../src/cofre.js');
const Oi = require('../src/logic.js');

const NOW = '2026-12-24';
const talk = (id, date, note = '') => ({ id, date, via: 'WhatsApp', note });
const who = (name, extra = {}) => Oi.cleanPerson({ id: name.toLowerCase(), name, every: 14, ...extra });

test('guarda uma semana, um retrato de cada mês e as três últimas de antes de uma mudança', () => {
  const days = Array.from({ length: 200 }, (_, i) => Cofre.key(Oi.addDays(NOW, -i), '08:00', 'dia')), risky = Array.from({ length: 5 }, (_, i) => Cofre.key(Oi.addDays(NOW, -i), '09:00', 'apagar'));
  const gone = new Set(Cofre.extra([...days, ...risky])), left = [...days, ...risky].filter(k => !gone.has(k));
  assert.deepEqual(left.filter(k => k.endsWith('apagar')), risky.slice(0, 3));
  for (const k of days.slice(0, 7)) assert.ok(left.includes(k), k);
  const months = left.filter(k => k.endsWith('dia')).map(k => k.slice(0, 10)).filter(d => Oi.diffDays(d, NOW) >= 7);
  assert.deepEqual(months, ['2026-12-01', '2026-11-01', '2026-10-01', '2026-09-01', '2026-08-01', '2026-07-01']);
  assert.deepEqual(Cofre.extra(['lixo', days[0]]), ['lixo'], 'chave desconhecida sai');
});

test('juntar nunca apaga o que está aqui e traz quem falta', () => {
  const mine = [who('Ana', { likes: ['Café'], talks: [talk('t1', '2026-12-01', 'Bolo')] }), who('Beto')];
  const theirs = [who('Ana', { phone: '11 99999-0000', likes: ['café', 'vôlei'], birthday: { d: 2, m: 3, y: 1990 }, talks: [talk('t1', '2026-12-01', 'Bolo'), talk('t0', '2026-10-01')] }), who('Caio')];
  const out = Cofre.merge(mine, theirs);
  assert.deepEqual(out.map(p => p.name), ['Ana', 'Beto', 'Caio']);
  assert.deepEqual(out[0].likes, ['Café', 'vôlei']);
  assert.deepEqual(out[0].talks.map(t => t.id).sort(), ['t0', 't1']);
  assert.equal(out[0].phone, '11 99999-0000');
  assert.deepEqual(out[0].birthday, { d: 2, m: 3, y: 1990 });
  assert.equal(mine[0].talks.length, 1, 'não mexe na lista original');
});

test('o que foi mudado aqui vence a cópia, e presente dado continua dado', () => {
  const [p] = Cofre.merge([who('Ana', { phone: '1', every: 7, gifts: [{ id: 'g', text: 'Livro' }], capsules: [{ id: 'c', text: 'oi', made: '2026-01-01', open: '2026-02-01' }] })],
    [who('Ana', { phone: '2', every: 30, gifts: [{ id: 'g', text: 'Livro', done: true, doneAt: '2026-05-01' }], capsules: [{ id: 'c', text: 'oi', made: '2026-01-01', open: '2026-02-01', opened: '2026-02-03' }] })]);
  assert.equal(p.phone, '1'); assert.equal(p.every, 7);
  assert.deepEqual(p.gifts, [{ id: 'g', text: 'Livro', done: true, doneAt: '2026-05-01' }]);
  assert.equal(p.capsules[0].opened, '2026-02-03');
});

test('a mesma pessoa cadastrada de novo é reconhecida pelo nome, e homônimos não viram uma pessoa só', () => {
  const again = Oi.cleanPerson({ id: 'novo', name: 'ANÁ', every: 7 });
  assert.equal(Cofre.merge([who('Ana')], [again]).length, 1);
  const a = Oi.cleanPerson({ id: 'a1', name: 'Ana' }), b = Oi.cleanPerson({ id: 'a2', name: 'Ana' });
  assert.deepEqual(Cofre.merge([a, b], [b, a]).map(p => p.id), ['a1', 'a2']);
  assert.equal(Cofre.merge([a], [a, b]).length, 2);
  assert.deepEqual(Cofre.merge([a, b], [{ ...b, phone: '9' }]).map(p => p.phone), ['', '9'], 'a cópia de uma Ana não cai na outra');
});

test('juntar a própria cópia não muda nada', () => {
  const people = Oi.samples(NOW);
  assert.deepEqual(Cofre.merge(people, people), people);
});

test('a comparação conta quem volta, quem sai e as conversas que a cópia não tem', () => {
  const d = Cofre.compare([who('Ana', { talks: [talk('t1', NOW), talk('t2', NOW, 'x')] }), who('Beto')], [who('Ana', { talks: [talk('t1', NOW)] }), who('Caio')]);
  assert.deepEqual([d.back.map(p => p.name), d.gone.map(p => p.name), d.fewer], [['Caio'], ['Beto'], 1]);
});

test('o lembrete da cópia espera dez dias de uso e depois dois meses', () => {
  const first = Cofre.start(NOW), at = n => Oi.addDays(NOW, n);
  assert.equal(Cofre.due({ people: 9 }, NOW), false);
  assert.equal(Cofre.due({ people: 9, asked: first }, at(9)), false);
  assert.equal(Cofre.due({ people: 9, asked: first }, at(10)), true);
  assert.equal(Cofre.due({ people: 2, asked: first }, at(10)), false);
  assert.equal(Cofre.due({ people: 9, asked: first, file: NOW }, at(59)), false);
  assert.equal(Cofre.due({ people: 9, asked: first, file: NOW }, at(60)), true);
});

test('no navegador do iPhone, o app chama pra mudança antes que a lista suma', () => {
  const on = more => Cofre.move({ people: 1, apple: true, installed: false, ...more }, '2026-07-15');
  assert.equal(on(), true);
  for (const quiet of [{ people: 0 }, { apple: false }, { installed: true }, { moved: true }, { later: '2026-07-12' }]) assert.equal(on(quiet), false, JSON.stringify(quiet));
  assert.equal(on({ later: '2026-07-10' }), true, 'depois de uns dias, lembra de novo');
});

test('o arquivo leva figurinhas e o resto, e só o que é conhecido', () => {
  const mine = { 'mundim-album': '{"a":1}', 'mundim-som': '1', 'da-um-oi': 'x', 'mundim-cartas': '' };
  const mais = Cofre.pack(k => mine[k] ?? null);
  assert.deepEqual(mais, { 'mundim-album': '{"a":1}' });
  assert.deepEqual(Cofre.unpack(JSON.stringify({ people: [], mais: { ...mais, 'da-um-oi': '[]', 'mundim-dicas': 3, 'mundim-terreno': 'x'.repeat(200001) } })), mais);
  for (const odd of ['', '[]', '{"mais":[1]}', '{"people":[]}', 'null']) assert.deepEqual(Cofre.unpack(odd), {});
});

test('percebe quando foi aberto de dentro de uma rede social', () => {
  assert.equal(Cofre.inside('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0'), 'Instagram');
  assert.equal(Cofre.inside('Mozilla/5.0 (Linux; Android 15; wv) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0]'), 'Facebook');
  for (const real of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36']) assert.equal(Cofre.inside(real), '');
});
