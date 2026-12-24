const test = require('node:test');
const assert = require('node:assert/strict');
const Oi = require('../src/logic.js');
const Fuso = require('../src/fuso.js');

const ids = Fuso.REGIONS.flatMap(r => r[1].map(c => c[0]));
// Um instante certo, seja qual for o fuso de quem roda o teste.
const NOON = new Date('2026-12-24T15:00:00Z');
const at = (fuso, when = NOON) => Fuso.at({ fuso }, when);

test('toda cidade tem um fuso que o aparelho conhece e nenhuma se repete', () => {
  assert.equal(new Set(ids).size, ids.length);
  for (const [, list] of Fuso.REGIONS) for (const [id, name, there, zone] of list) {
    assert.match(id, /^[a-z]+$/); assert.ok(name); assert.match(there, /^(em|no|na|nos|nas) /, id);
    assert.doesNotThrow(() => new Intl.DateTimeFormat('en-US', { timeZone: zone }), id);
    assert.match(at(id).clock, /^\d\d:\d\d$/, id);
  }
});

test('conta a hora de lá', () => {
  assert.equal(at('brasilia').clock, '12:00'); assert.equal(at('lisboa').clock, '15:00'); assert.equal(at('toquio').clock, '00:00'); assert.equal(at('india').clock, '20:30');
  assert.equal(at('toquio').date, '2026-12-25'); assert.equal(at('losangeles').date, '2026-12-24');
  assert.equal(at('toquio').gap - at('brasilia').gap, 12 * 60); assert.equal(at('india').gap - at('brasilia').gap, 8.5 * 60);
  assert.equal(at('lisboa', new Date('2026-07-01T15:00:00Z')).clock, '16:00', 'horário de verão');
});

test('sem cidade vale o relógio do aparelho', () => {
  assert.equal(Fuso.at({}), null); assert.equal(Fuso.at(null), null); assert.equal(Fuso.at({ fuso: 'marte' }), null);
  assert.equal(Fuso.hourOf({}, NOON), NOON.getHours()); assert.equal(Fuso.hourOf(null, NOON), NOON.getHours()); assert.equal(Fuso.note(null, 'Ana'), '');
});

test('as partes do dia e a hora de dormir', () => {
  assert.deepEqual([4, 5, 9, 10, 15, 16, 18, 19].map(Fuso.part), ['noite', 'manha', 'manha', 'dia', 'dia', 'tarde', 'tarde', 'noite']);
  assert.deepEqual([22, 23, 0, 5, 6].map(Fuso.asleep), [false, true, true, true, false]);
});

test('os textos dizem a diferença com jeito', () => {
  const now = extra => ({ there: 'em Lisboa', h: 10, clock: '10:05', gap: 180, day: 0, ...extra });
  assert.equal(Fuso.line(now()), '10:05 em Lisboa, 3 horas a mais.');
  assert.equal(Fuso.line(now({ gap: -60 })), '10:05 em Lisboa, 1 hora a menos.');
  assert.equal(Fuso.line(now({ gap: 510, day: 1 })), '10:05 de amanhã em Lisboa, 8 horas e meia a mais.');
  assert.equal(Fuso.line(now({ gap: 0 })), '10:05 em Lisboa, mesma hora daqui.');
  assert.equal(Fuso.note(now(), 'Ana'), 'São 10:05 em Lisboa agora.'); assert.equal(Fuso.note(now({ gap: 0 }), 'Ana'), '');
  assert.match(Fuso.note(now({ h: 3, clock: '03:10' }), 'Ana'), /Ana deve estar dormindo/);
});

test('a cidade fica na ficha e na cópia, e só se existir na lista', () => {
  assert.equal(Oi.cleanPerson({ name: 'Ana', fuso: 'lisboa' }).fuso, 'lisboa');
  assert.ok(!('fuso' in Oi.cleanPerson({ name: 'Ana', fuso: 'Europe/Lisbon' }))); assert.ok(!('fuso' in Oi.cleanPerson({ name: 'Ana' })));
  assert.equal(Oi.readBackup(JSON.stringify({ people: [{ name: 'Ana', fuso: 'porto' }] }))[0].fuso, 'porto');
});

test('a busca acha pela cidade', () => {
  const Busca = require('../src/busca.js'), ana = { ...Oi.cleanPerson({ name: 'Ana', fuso: 'lisboa' }), id: 'a' }, bia = { ...Oi.cleanPerson({ name: 'Bia' }), id: 'b' };
  const found = Busca.find([ana, bia], 'lisboa', '2026-12-24');
  assert.deepEqual(found.map(q => q.person.id), ['a']); assert.equal(found[0].hits[0].kind, 'cidade');
});
