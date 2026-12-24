const test = require('node:test'), assert = require('node:assert/strict');
const Visual = require('../src/visual.js'), Oi = require('../src/logic.js');

test('guarda só o que existe e foge do jeito de fábrica', () => {
  assert.equal(Visual.clean(null), null);
  assert.equal(Visual.clean('coque'), null);
  assert.equal(Visual.clean({ cabelo: '', roupa: '' }), null);
  assert.deepEqual(Visual.clean({ cabelo: 'coque', roupa: 'armadura', chifre: 'sim' }), { cabelo: 'coque' });
  assert.equal(Visual.clean({ cor: 'red;background:url(x)' }), null);
});

test('cor do cabelo só fica com quem tem cabelo ou barba', () => {
  assert.equal(Visual.clean({ tinta: 'rosa' }), null);
  assert.deepEqual(Visual.clean({ tinta: 'rosa', barba: 'bigode' }), { tinta: 'rosa', barba: 'bigode' });
  assert.equal(Visual.dye(null), '#6b4030');
  assert.equal(Visual.dye({ tinta: 'azul' }), '#6f9df0');
});

test('a surpresa sempre sai válida', () => {
  for (let i = 0; i < 400; i++) {
    const look = Visual.surprise();
    if (!look) continue;
    assert.deepEqual(Visual.clean(look), look);
    assert.notEqual(look.roupa, 'nada');
    assert.notEqual(look.rosto, 'limpo');
  }
});

test('óculos que vêm do gosto podem sair', () => {
  assert.equal(Visual.wear('livro'), 'oculos');
  assert.equal(Visual.wear('nada-conhecido'), 'cachecol');
  const names = kind => Visual.options('rosto', kind).map(o => o[1]);
  assert.deepEqual(names('livro').slice(0, 2), ['Pelo gosto', 'Limpo']);
  assert.equal(names('disco').filter(n => n === 'Limpo').length, 1);
});

test('o visual vai junto no cadastro e quem não tem continua igual', () => {
  const base = { id: 'a', name: 'Teste', every: 14 };
  assert.ok(!('look' in Oi.cleanPerson(base)));
  assert.ok(!('look' in Oi.cleanPerson({ ...base, look: { cabelo: 'inventado' } })));
  assert.deepEqual(Oi.cleanPerson({ ...base, look: { cabelo: 'black', x: 1 } }).look, { cabelo: 'black' });
  for (const p of Oi.samples(Oi.today())) assert.deepEqual(Oi.cleanPerson(p), p);
});

test('a casa guarda só o que existe', () => {
  assert.equal(Visual.cleanHome(null), null);
  assert.equal(Visual.cleanHome({ sofa: 'trono', parede: 'url(x)', luz: '' }), null);
  assert.deepEqual(Visual.cleanHome({ sofa: 'rede', luz: 'lava', tapete: 'nenhum', extra: 1 }), { sofa: 'rede', luz: 'lava', tapete: 'nenhum' });
  for (const { key, options } of Visual.HOME) {
    assert.equal(options[0][0], '', key);
    assert.equal(new Set(options.map(o => o[0])).size, options.length, key);
    for (const [value] of options.slice(1)) assert.deepEqual(Visual.cleanHome({ [key]: value }), { [key]: value });
  }
});

test('a surpresa da casa sempre sai válida e nunca some com o tapete', () => {
  for (let i = 0; i < 400; i++) {
    const casa = Visual.surpriseHome();
    if (!casa) continue;
    assert.deepEqual(Visual.cleanHome(casa), casa);
    assert.notEqual(casa.tapete, 'nenhum');
  }
});

test('a decoração vai junto no cadastro e quem não tem continua igual', () => {
  const base = { id: 'a', name: 'Teste', every: 14 };
  assert.ok(!('casa' in Oi.cleanPerson(base)));
  assert.ok(!('casa' in Oi.cleanPerson({ ...base, casa: { sofa: 'inventado' } })));
  assert.ok(!('casa' in Oi.cleanPerson({ ...base, casa: 'texto' })));
  const p = Oi.cleanPerson({ ...base, look: { cabelo: 'black' }, casa: { sofa: 'pufe', parede: '#ffeab3', x: 1 } });
  assert.deepEqual(p.casa, { sofa: 'pufe', parede: '#ffeab3' });
  assert.deepEqual(p.look, { cabelo: 'black' });
  assert.deepEqual(Oi.cleanPerson(JSON.parse(JSON.stringify(p))), p);
});
