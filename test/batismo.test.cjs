const test = require('node:test'), assert = require('node:assert');
const Batismo = require('../src/batismo.js'), Gostos = require('../src/gostos.js'), Oi = require('../src/logic.js');

test('todo gosto conhecido tem um sobrenome de lugar', () => {
  for (const g of Gostos.all) assert.match(Batismo.OF[g.kind] || '', /^d[aeo]s? \p{Lu}/u, g.kind);
  assert.ok(Batismo.OF.placa);
});
test('as ideias combinam com a pessoa, cabem e não se repetem', () => {
  const list = Batismo.ideas({ id: 'x', nick: 'Téo', kinds: ['caneca', 'disco'], pets: ['Peão'] });
  assert.equal(list[0], 'Teolândia'); assert.ok(list.some(t => / do Café$/.test(t)) && list.some(t => / do Vinil$/.test(t)) && list.includes('Reino de Peão'));
  assert.equal(new Set(list).size, list.length); for (const t of list) assert.ok([...t].length <= Batismo.MAX, t);
  assert.deepEqual(list, Batismo.ideas({ id: 'x', nick: 'Téo', kinds: ['caneca', 'disco'], pets: ['Peão'] }));
  assert.ok(Batismo.ideas({}).length >= 4); assert.equal(Batismo.ideas({ nick: 'Raul' })[0], 'Raulândia');
});
test('mais ideias dá a volta sem ficar vazio', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(Batismo.page(list, 0), ['a', 'b', 'c', 'd']); assert.deepEqual(Batismo.page(list, 1), ['e', 'a', 'b', 'c']); assert.deepEqual(Batismo.page(['a'], 3), ['a']);
});
test('o nome fica guardado, limpo e opcional', () => {
  assert.equal(Oi.cleanPerson({ name: 'Téo', world: '  Serra   do Café ' }).world, 'Serra do Café');
  assert.ok(!('world' in Oi.cleanPerson({ name: 'Téo' })) && !('world' in Oi.cleanPerson({ name: 'Téo', world: 3 })));
  assert.equal([...Oi.cleanPerson({ name: 'Téo', world: 'a'.repeat(90) }).world].length, Batismo.MAX);
  assert.equal(Batismo.sign('', 'Téo'), 'mundim de Téo'); assert.equal(Batismo.sign('Serra do Café', 'Téo'), 'Serra do Café, mundim de Téo');
});
