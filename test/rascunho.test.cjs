const test = require('node:test'), assert = require('node:assert');
const R = require('../src/rascunho.js'), now = '2026-12-25';
test('guarda o que você escreveu e solta o que o app sugeriu', () => {
  let all = R.keep({}, 'a', { text: 'Oi, lembrei de você', given: 'Oi!', kind: 'overdue', now });
  assert.deepEqual(all, { a: { text: 'Oi, lembrei de você', kind: 'overdue', date: now } });
  assert.deepEqual(R.keep(all, 'a', { text: '  ', now }), {});
  assert.deepEqual(R.keep(all, 'a', { text: 'Oi!', given: 'Oi!', now }), {});
  assert.deepEqual(R.drop(all, 'b'), all);
});
test('depois de uma semana, ou se vier torto, some', () => {
  const ok = { text: 'x', kind: '', date: '2026-12-20' };
  assert.deepEqual(R.clean({ a: ok, b: { ...ok, date: '2026-12-10' }, c: { text: 3, date: now }, '<b>': ok, d: { text: 'y', date: 'ontem' }, e: null }, now), { a: ok });
  for (const bad of [null, 'x', [1], 3]) assert.deepEqual(R.clean(bad, now), {});
});
test('cada rascunho volta no assunto dele', () => { const d = { kind: 'birthday' }; assert.ok(R.fits(d, 'birthday')); assert.ok(!R.fits(d, 'overdue')); assert.ok(!R.fits(undefined, 'overdue')); });
