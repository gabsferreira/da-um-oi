const test = require('node:test');
const assert = require('node:assert/strict');
const Oi = require('../src/logic.js');

test('encontro com a galera guarda o laço entre as conversas e aguenta backup antigo', () => {
  const talk = { id: 't1', date: '2026-12-20', via: 'Pessoalmente', note: 'Churrasco' };
  const back = gang => Oi.readBackup(JSON.stringify({ v: 1, people: [{ id: 'a', name: 'Ana', talks: [{ ...talk, gang }] }] }))[0].talks[0];
  assert.equal(back('abc123').gang, 'abc123');
  for (const wrong of [undefined, null, 7, '', '<b>', 'x'.repeat(41)]) assert.equal('gang' in back(wrong), false);
  assert.deepEqual(back(undefined), talk);
});
