const test = require('node:test'), assert = require('node:assert/strict');
const Album = require('../src/album.js'), Oi = require('../src/logic.js'), Festas = require('../src/festas.js');
const person = (id, more = {}) => Oi.cleanPerson({ id, name: id, every: 30, likes: [], gifts: [], notes: [], reminders: [], talks: [], ...more });
const talk = (date, more = {}) => ({ id: `t${date}`, date, via: 'WhatsApp', note: '', ...more }), empty = Album.clean(null);

test('toda figurinha tem desenho, história e uma pista que não cobra', () => {
  assert.equal(new Set(Album.ALL.map(f => f.id)).size, Album.ALL.length);
  for (const f of Album.ALL) {
    assert.match(Album.art(f.id), /^<svg.*<\/svg>$/s); assert.doesNotMatch(Album.art(f.id), /undefined|NaN/); assert.doesNotMatch(Album.shape(f.id), /class=/);
    for (const text of [f.name, f.clue, f.tale('Ana'), f.tale('')]) assert.doesNotMatch(text, /—|undefined|você (não|nunca)|falta|precisa|deveria/i);
    assert.ok(f.tale('').length > 10 && !/ (de|com|pra)\W*$/.test(f.tale('').replace(/\.$/, '')), f.id);
    assert.ok(f.page === 'festas' || f.clue.length > 15, f.id);
  }
  assert.deepEqual(Album.PAGES.find(q => q.key === 'festas').of.map(f => f.id).sort(), Object.keys(Festas.ALL).sort());
});

test('as conversas colam figurinhas com a primeira data e quem estava lá', () => {
  const ana = person('ana', { talks: [talk('2026-03-02', { via: 'Pessoalmente', note: 'Café' }), talk('2026-01-10')], birthday: { d: 2, m: 3, y: null } }), bia = person('bia', { talks: [talk('2026-02-01', { via: 'Ligação', gang: 'g1' })] }), got = Album.lived([ana, bia]);
  assert.deepEqual([got.get('oi').date, got.get('oi').who.id], ['2026-01-10', 'ana']);
  assert.equal(got.get('abraco').date, '2026-03-02'); assert.equal(got.get('voz').who.id, 'bia'); assert.equal(got.get('galera').who.id, 'bia');
  assert.equal(got.get('volta').date, '2026-03-02'); assert.equal(got.get('parabens').date, '2026-03-02');
  assert.ok(!got.has('mascote') && !got.has('desejo') && !got.has('visual'));
});

test('laços: dias de papo, presente, cápsula, bichos, visual, casa e turma', () => {
  const days = Array.from({ length: 30 }, (_, i) => talk(Oi.addDays('2026-01-01', i))), a = person('a', { group: 'Vôlei', talks: days, gifts: [{ text: 'Livro', done: true, doneAt: '2026-05-05' }], capsules: [{ text: 'oi', made: '2026-01-02', open: '2026-06-02', opened: '2026-06-02' }], pets: [{ kind: 'gato', name: 'Nino' }], look: { cabelo: 'coque' } }), b = person('b', { group: 'Vôlei' });
  const got = Album.lived([a, b]);
  assert.deepEqual(['mascote', 'balao', 'anel'].map(k => got.get(k).date), ['2026-01-03', '2026-01-18', '2026-01-30']);
  for (const k of ['presente', 'capsula', 'aberta', 'patinhas', 'visual', 'constelacao', 'anonovo']) assert.ok(got.has(k), k);
  assert.ok(!Album.lived([a]).has('constelacao'));
});

test('laço com nome cola sozinho; responder que sim pro Mundim rende outra', () => {
  const a = person('a', { kin: { b: 'casal' } }), b = person('b');
  assert.equal(Album.lived([a, b]).get('laco').who.id, 'a'); assert.ok(!Album.lived([a]).has('laco'));
  assert.deepEqual(Album.touch(empty, 'duvida', '2026-12-24').news, ['duvida']);
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8'); assert.match(app, /'wonder-yes'.*discover\('duvida'\)/);
});

test('figurinha colada não sai, nem quando a pessoa vai embora', () => {
  const { store, news } = Album.stick(empty, [person('a', { talks: [talk('2026-04-10')] })]);
  assert.deepEqual(news, ['oi']); assert.deepEqual(store.fresh, ['oi']);
  const later = Album.stick(store, []); assert.deepEqual(later.news, []); assert.deepEqual(Object.keys(later.store.got), ['oi']);
  const page = Album.pages(later.store, [], '2026-05-01')[0]; assert.equal(page.found[0].who, null); assert.equal(page.found[0].date, '2026-04-10'); assert.ok(page.found[0].fresh);
});

test('exemplos aparecem no álbum mas não ficam', () => {
  const people = Oi.samples('2026-12-24'), { store, news } = Album.stick(empty, people);
  assert.deepEqual(news, []); assert.ok(Album.pages(store, people, '2026-12-24').flatMap(q => q.found).length > 10);
  assert.equal(Album.pages(store, [], '2026-12-24').flatMap(q => q.found).length, 0);
});

test('descobertas: uma vez só, e a lupa pede cinco cantinhos diferentes', () => {
  let s = empty; const go = k => { const r = Album.touch(s, k, '2026-05-05'); s = r.store; return r.news; };
  assert.deepEqual(go('entrar'), ['entrar']); assert.deepEqual(go('entrar'), []); assert.deepEqual(go('oi'), []); assert.deepEqual(go('nada'), []);
  assert.deepEqual(['canto:arvore', 'canto:arvore', 'canto:1', 'canto:2', 'canto:flor'].flatMap(go), []); assert.deepEqual(go('canto:sofa'), ['curioso']); assert.deepEqual(go('canto:tapete'), []);
});

test('cada página dá no máximo uma pista, que muda com o dia e nunca é de quem já está colado', () => {
  const s = { ...empty, got: { oi: { d: null, w: null }, natal: { d: null, w: null } } }, clues = new Set();
  for (let i = 0; i < 12; i++) for (const q of Album.pages(s, [], Oi.addDays('2026-07-01', i))) { assert.ok(!q.clue || !q.found.some(f => f.id === q.clue.id)); if (q.key === 'conversas') clues.add(q.clue.id); }
  assert.ok(clues.size > 3);
  assert.equal(Album.pages(s, [], '2026-07-01').find(q => q.key === 'festas').clue.id, 'amigo');
  const all = { ...empty, got: Object.fromEntries(Album.ALL.map(f => [f.id, { d: null, w: null }])) };
  assert.ok(Album.pages(all, [], '2026-07-01').every(q => q.clue === null));
});

test('o que estava guardado estragado não quebra o álbum', () => {
  for (const raw of [null, 3, 'x', { got: 5 }, { got: { oi: null, xis: { d: '2026-01-01' } }, seen: 'a', fresh: [1, 'xis', 'oi'] }]) { const c = Album.clean(raw); assert.ok(c.got && Array.isArray(c.seen) && Array.isArray(c.fresh)); }
  assert.deepEqual(Album.clean({ got: { oi: { d: '2026-13-01', w: 4 } }, fresh: ['oi', 'flor'] }), { got: { oi: { d: null, w: null } }, seen: [], fresh: ['oi'] });
});

test('rolê que aconteceu rende uma figurinha, uma vez só', () => {
  const first = Album.touch(Album.clean({}), 'role', '2026-12-24'); assert.ok(first.store.got.role); assert.equal(Album.touch(first.store, 'role', '2026-12-25').store, first.store);
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8'); assert.match(app, /delete p\.plan; setTimeout\(\(\) => discover\('role'\)/);
});
