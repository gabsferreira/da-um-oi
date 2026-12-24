const test = require('node:test'), assert = require('node:assert');
const Postal = require('../src/postal.js'), Festas = require('../src/festas.js');
const width = (t, s = 10) => t.length * s;

test('frases do postal: festa primeiro, sempre com assunto, sem travessão nem cobrança', () => {
  const all = Postal.lines('Bia', ['aniversario', 'atrasado', ...Object.keys(Festas.ALL)]);
  assert.equal(all[0], 'Feliz aniversário, Bia!');
  assert.equal(new Set(all).size, all.length);
  for (const t of all) { assert.ok(t.length <= 40, t); assert.doesNotMatch(t, /—|–|undefined|sumi|esquec/i); }
  assert.ok(Postal.lines('Bia').length >= 6);
  assert.equal(Postal.lines('Bia', ['natal'])[0], 'Feliz Natal, Bia!');
});
test('toda festa do ano tem frase de postal', () => { for (const k of Object.keys(Festas.ALL)) assert.ok(Postal.lines('Bia', [k]).length > Postal.lines('Bia').length, k); });
test('a frase quebra em linhas parecidas, sem palavra sozinha', () => {
  const rows = Postal.wrap('Passando pra deixar um oi, Bia', width, 260);
  assert.deepEqual(rows, ['Passando pra', 'deixar um oi, Bia']);
  assert.deepEqual(Postal.wrap('Oi', width, 260), ['Oi']);
  assert.deepEqual(Postal.wrap('   ', width, 260), []);
  assert.equal(Postal.wrap('uma frase com muitas palavras pra ver', width, 150).join(' '), 'uma frase com muitas palavras pra ver');
});
test('a letra diminui até caber em duas linhas', () => {
  assert.equal(Postal.fitText('Oi, Bia', width, 890, [70, 50]).size, 70);
  const long = Postal.fitText('Uma frase bem mais comprida do que o normal, escrita na mão', width, 890, [70, 62, 54, 48, 42, 36, 28]);
  assert.ok(long.size < 70); assert.ok(long.rows.length <= 2);
});
test('nome do arquivo sai sem acento e nunca vazio', () => {
  assert.equal(Postal.fileName('Téo'), 'mundim-teo.jpg'); assert.equal(Postal.fileName('🌵'), 'mundim-postal.jpg');
});
