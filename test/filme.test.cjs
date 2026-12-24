const test = require('node:test'), assert = require('node:assert/strict');
const Oi = require('../src/logic.js'), Filme = require('../src/filme.js'), Amizade = require('../src/amizade.js'), Jardim = require('../src/jardim.js'), Album = require('../src/album.js');
const TODAY = '2026-12-24';
const person = (dates, more = {}) => ({ id: 'a', name: 'Ana', every: 15, birthday: null, likes: [], notes: [], gifts: [], reminders: [], capsules: [], talks: dates.map((d, i) => ({ id: `t${i}`, date: d, note: i % 2 ? `papo ${i}` : '' })), ...more });
const weeks = n => Array.from({ length: n }, (_, i) => Oi.addDays('2026-01-05', i * 7));

test('sem história não tem filme: três dias de papo e duas semanas é o mínimo', () => {
  assert.equal(Filme.of(person([]), TODAY), null);
  assert.equal(Filme.of(person(['2026-01-01', '2026-02-01']), TODAY), null);
  assert.equal(Filme.of(person(['2026-01-01', '2026-01-01', '2026-01-01']), TODAY), null, 'três papos no mesmo dia é um dia só');
  assert.equal(Filme.of(person(['2026-12-20', '2026-12-21', '2026-12-22']), TODAY), null, 'foi outro dia');
  assert.ok(Filme.of(person(['2026-12-01', '2026-12-10', '2026-12-22']), TODAY));
});

test('começa no primeiro papo e termina hoje, igualzinho ao mundim de agora', () => {
  for (const p of [person(weeks(32)), person(['2024-03-01', '2024-03-09', '2026-11-01']), person([...weeks(3), TODAY])]) {
    const f = Filme.of(p, TODAY), a = f.shot(0), z = f.shot(f.length);
    assert.equal(a.date, f.first); assert.equal(a.ratio, 0); assert.equal(a.beat, 0); assert.equal(z.date, TODAY);
    assert.ok(Math.abs(z.ratio - Oi.status(p, TODAY).ratio) < 1e-9);
    assert.deepEqual(f.beats.at(-1).bond, Amizade.of(p)); assert.deepEqual(f.beats.at(-1).garden.map(g => [g.id, g.at]), Jardim.bed(p).map(g => [g.id, g.at]));
    assert.equal(f.beats[0].bond.days, 1); assert.ok(f.length >= 11000 && f.length <= 18300, String(f.length));
  }
});

test('o tempo só anda pra frente, e a conversa zera a saudade', () => {
  const f = Filme.of(person(['2025-01-01', '2025-01-10', '2025-09-01', '2026-02-01', '2026-02-20']), TODAY);
  let last = f.shot(0);
  for (let ms = 0; ms <= f.length; ms += 16) { const s = f.shot(ms); assert.ok(s.date >= last.date && s.beat >= last.beat && s.line >= last.line); if (s.beat === last.beat) assert.ok(s.ratio >= last.ratio); last = s; }
  for (const b of f.beats) { const s = f.shot(b.at + 0.01); assert.equal(s.date, b.date); assert.ok(s.ratio < 0.05); }
});

test('as frases dão tempo de ler, e o que importa mais tem lugar', () => {
  const p = person(weeks(40), { birthday: { d: 2, m: 3 } });
  p.talks[9].wish = 'ver o mar';
  for (const q of [p, person(['2025-01-01', '2025-01-10', '2025-09-01', '2026-02-01', '2026-02-20'])]) {
    const f = Filme.of(q, TODAY);
    assert.equal(f.lines[0].kind, 'comeco');
    for (let i = 1; i < f.lines.length; i++) assert.ok(f.lines[i].at - f.lines[i - 1].at >= Filme.HOLD);
    assert.ok(f.lines.at(-1).at < f.length - Filme.HOLD);
    assert.ok(f.lines.every(l => l.weight === undefined));
  }
  assert.ok(Filme.of(p, TODAY).lines.some(l => l.kind === 'degrau'));
  const far = Filme.of(person(['2025-01-01', '2025-01-10', '2025-09-01', '2026-02-01', '2026-02-20']), TODAY).lines.map(l => l.kind);
  assert.ok(far.includes('saudade'), far.join());
});

test('conversa marcada no futuro não entra, e o amigo sai como entrou', () => {
  const p = person([...weeks(4), '2027-05-01']), was = JSON.stringify(p), f = Filme.of(p, TODAY);
  assert.equal(f.talked, 4); assert.equal(JSON.stringify(p), was);
});

test('a figurinha do filme existe', () => assert.equal(Album.ALL.find(f => f.id === 'filme').page, 'segredos'));

test('pra mandar, o filme sai sem o que foi anotado', () => {
  const p = person(weeks(32)); p.talks[17].wish = 'ver o mar';
  const kinds = o => Filme.of(p, TODAY, o).lines.map(l => l.kind), text = JSON.stringify(Filme.of(p, TODAY, { quiet: true }).lines);
  assert.ok(kinds({}).some(k => k === 'nota' || k === 'vontade')); assert.ok(!kinds({ quiet: true }).some(k => k === 'nota' || k === 'vontade'));
  assert.doesNotMatch(text, /papo \d|mar/);
});
