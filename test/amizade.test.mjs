import test from 'node:test';
import assert from 'node:assert/strict';
import Amizade from '../src/amizade.js';
import Festas from '../src/festas.js';
import Oi from '../src/logic.js';

const NOW = '2026-12-23';
const friend = (n, extra = {}) => Oi.cleanPerson({ id: 'p1', name: 'Ana', talks: Array.from({ length: n }, (_, i) => ({ date: Oi.addDays(NOW, -i * 3), note: i % 2 ? `papo ${i}` : '' })), ...extra });

test('cada degrau chega no dia certo e nada volta pra trás com o tempo', () => {
  assert.equal(Amizade.of(friend(0)).level, 0);
  assert.equal(Amizade.of(friend(0)).left, 1);
  Amizade.STEPS.forEach((s, i) => { assert.equal(Amizade.of(friend(s.days - 1)).level, i); assert.equal(Amizade.of(friend(s.days)).level, i + 1); });
  const all = Amizade.of(friend(400));
  assert.equal(all.next, null);
  assert.equal(all.left, 0);
});

test('duas conversas no mesmo dia contam como um dia de papo', () => {
  const p = friend(0, { talks: [{ date: NOW }, { date: NOW }, { date: '2026-12-01' }] });
  assert.equal(Amizade.of(p).days, 2);
});

test('o bichinho é sempre o mesmo pra cada amigo', () => {
  const a = Amizade.of(friend(3)).pet, b = Amizade.of(friend(90)).pet;
  assert.deepEqual(a, b);
  const kinds = new Set(Array.from({ length: 80 }, (_, i) => Amizade.of(friend(3, { id: `x${i}` })).pet.kind));
  assert.equal(kinds.size, Amizade.PETS.length);
});

test('lembranças vêm da mais nova pra mais antiga, só as anotadas', () => {
  const m = Amizade.memories(friend(6));
  assert.deepEqual(m.map(x => x.note), ['papo 1', 'papo 3', 'papo 5']);
});

test('os exemplos mostram fases diferentes da amizade', () => {
  const levels = Oi.samples(NOW).map(p => Amizade.of(p).level);
  assert.ok(new Set(levels).size >= 5, levels.join());
  assert.ok(levels.includes(6) && levels.includes(1));
});

test('as festas caem na data certa, inclusive as que mudam todo ano', () => {
  const cases = { '2026-12-07': null, '2026-12-08': 'natal', '2026-12-24': 'natal', '2026-12-31': 'anonovo', '2027-01-02': 'anonovo', '2027-01-06': 'natal', '2027-01-07': null, '2027-02-09': 'carnaval', '2027-02-11': null, '2027-03-28': 'pascoa', '2027-03-29': null, '2028-02-29': 'carnaval', '2028-04-16': 'pascoa', '2027-06-24': 'junina', '2027-07-20': 'amigo', '2027-10-31': 'bruxas', '2027-11-01': null };
  for (const [day, name] of Object.entries(cases)) assert.equal(Festas.of(day), name, day);
  for (const f of Object.values(Festas.ALL)) assert.ok(f.icon && f.hello && !f.hello.includes('—'));
});

test('cada data tem o recado certo, só nos dias certos', () => {
  const key = iso => Festas.wish(iso, 'Ana')?.key;
  assert.equal(key('2026-12-24'), 'natal');
  assert.equal(key('2026-12-27'), undefined);
  assert.equal(key('2026-12-31'), 'anonovo');
  assert.equal(key('2027-01-05'), 'anonovo');
  assert.equal(key('2027-03-28'), 'pascoa');
  assert.equal(key('2026-10-31'), 'bruxas');
  assert.equal(key('2026-10-28'), undefined);
  assert.equal(key('2026-07-20'), 'amigo');
  for (const iso of ['2026-12-24', '2026-12-31', '2027-03-28', '2026-06-20', '2026-10-31']) for (const line of Festas.wish(iso, 'Ana').lines) assert.match(line, /Ana/);
});
