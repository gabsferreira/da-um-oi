const test = require('node:test'), assert = require('node:assert/strict');
const Vontades = require('../src/vontades.js'), Gostos = require('../src/gostos.js'), Oi = require('../src/logic.js'), Festas = require('../src/festas.js');

const DAY = '2026-08-12';
const person = (more = {}) => Oi.cleanPerson({ id: 'p1', name: 'Lia Costa', every: 14, likes: ['café', 'trilhas', 'origami'], talks: [{ id: 't1', date: '2026-07-20', via: 'WhatsApp', note: 'Vai mudar de casa' }], ...more });
const run = (p, from, n) => Array.from({ length: n }, (_, i) => Vontades.of(p, Oi.addDays(from, i)));

test('todo gosto conhecido tem duas vontades curtas, na ordem dos assuntos', () => {
  for (const g of Gostos.all) {
    const two = Vontades.TASTE[g.kind];
    assert.equal(two?.length, 2, g.kind);
    for (const t of two) assert.ok(t.length <= 36 && !/[—–]/.test(t), t);
    assert.equal(g.topics.length, 2, g.kind);
  }
  assert.deepEqual(Object.keys(Vontades.TASTE).sort(), Gostos.all.map(g => g.kind).sort());
});

test('a vontade aponta pra um assunto e uma fala que existem', () => {
  const p = person();
  for (const [i, w] of run(p, DAY, 60).entries()) {
    const s = Oi.subjects(p, Oi.occasion(p, Oi.addDays(DAY, i)), Oi.addDays(DAY, i)).find(q => q.key === w.key);
    assert.ok(s, w.key); assert.ok(s.lines[w.at], `${w.key} ${w.at}`); assert.ok(w.text && w.icon);
  }
});

test('muda de um dia pro outro, passa por todos os assuntos e fica igual no mesmo dia', () => {
  const p = person(), list = run(p, DAY, 8);
  assert.deepEqual(Vontades.of(p, DAY), list[0]);
  for (let i = 1; i < list.length; i++) assert.notEqual(list[i].key, list[i - 1].key);
  assert.deepEqual(new Set(list.map(w => w.key)), new Set(['gosto-café', 'gosto-trilhas', 'gosto-origami', 'papo']));
  assert.equal(list.find(w => w.key === 'gosto-origami').text, 'Tava pensando em origami');
});

test('a fala combina com a vontade', () => {
  const p = person({ likes: ['café'], talks: [] }), seen = new Map();
  for (const [i, w] of run(p, DAY, 6).entries()) seen.set(w.text, Oi.subjects(p, 'overdue', Oi.addDays(DAY, i)).find(s => s.key === w.key).lines[w.at]);
  assert.equal(seen.get('Um cafezinho agora ia bem'), 'Oi, Lia! Bora tomar um café?');
  assert.equal(seen.get('Quero conhecer uma cafeteria nova'), 'Oi, Lia! Descobriu alguma cafeteria boa?');
});

test('depois do oi de hoje a vontade some', () => {
  assert.equal(Vontades.of(person({ talks: [{ id: 'a', date: DAY }] }), DAY), null);
});

test('sem gosto nem lembrança ainda dá pra puxar papo', () => {
  assert.equal(Vontades.of(person({ likes: [], talks: [] }), DAY).key, 'oi');
});

test('aniversário vem antes de tudo, e o atrasado também', () => {
  const p = person({ birthday: { d: 12, m: 8 } });
  assert.equal(Vontades.of(p, DAY).key, 'niver');
  assert.equal(Oi.occasion(p, DAY), 'birthday');
  assert.equal(Oi.occasion(p, '2026-08-14'), 'belated');
  assert.equal(Vontades.of(p, '2026-08-14').key, 'niver');
  assert.equal(Oi.occasion(p, '2026-08-16'), 'overdue');
  assert.equal(Oi.occasion(person({ birthday: { d: 12, m: 8 }, talks: [{ id: 'a', date: '2026-08-12' }] }), '2026-08-13'), 'overdue');
});

test('nas festas do ano a data entra na roda', () => {
  const p = person(), days = run(p, '2026-06-12', 12);
  assert.ok(days.some(w => w.key === 'festa' && w.text === 'Quero um arraiá com você'));
  for (const key of Object.keys(Festas.ALL)) { const d = Festas.next('2026-02-01').find(f => f.key === key).date, all = Array.from({ length: 12 }, (_, i) => Vontades.of(person({ id: `x${i}`, talks: [{ date: '2026-01-10' }] }), d)); assert.ok(all.some(w => w.key === 'festa' && w.text), key); }
});

test('a vontade realizada fica guardada na conversa e volta do backup', () => {
  const p = person({ talks: [{ id: 'b', date: '2026-08-02', wish: '☕ Café' }, { id: 'a', date: '2026-07-01', wish: '⛺ Trilhas' }, { id: 'c', date: '2026-08-05' }, { id: 'd', date: '2026-08-06', wish: 7 }] });
  assert.deepEqual(Vontades.granted(p), [{ date: '2026-07-01', text: '⛺ Trilhas' }, { date: '2026-08-02', text: '☕ Café' }]);
  const [back] = Oi.readBackup(JSON.stringify({ v: 1, people: [p] }));
  assert.deepEqual(back, p);
  assert.ok(!('wish' in back.talks[2]) && !('wish' in back.talks[3]));
});

test('bicho e gente da vida da pessoa aparecem pelo nome, nunca pela chave', () => {
  const p = person({ likes: [], pets: [{ kind: 'gato', name: 'Mia' }], moons: [{ id: 'lua-1', name: 'Ivo', kind: 'cria' }], talks: [{ id: 't1', date: '2026-05-20', via: 'WhatsApp', note: '' }] });
  assert.deepEqual([...new Set(run(p, DAY, 40).map(w => w.text))].filter(t => /contar/.test(t)).sort(), ['Queria te contar de Ivo', 'Queria te contar de Mia']);
  for (const w of run(p, DAY, 400)) assert.doesNotMatch(w.text, /gato|lua|-\d/);
});
