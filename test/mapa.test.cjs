const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');
const Mapa = require('../src/mapa.js'), app = fs.readFileSync(`${__dirname}/../src/app.js`, 'utf8');
const all = Mapa.of('x1', { '3d': true, correio: true, turma: true }).flatMap(q => q.of);

test('cada linha do mapa leva pra um lugar que existe', () => {
  const pages = app.match(/const PAGES = \[(.*?)\]/)[1];
  for (const it of all) {
    if (it.to.startsWith('act:')) assert.ok(new RegExp(`^    '?${it.to.slice(4)}'?: `, 'm').test(app), it.to);
    else if (it.to.startsWith('#/p/')) { const more = it.to.split('/')[3]; assert.ok(!more || ['casa', 'decorar', 'vestir'].includes(more), it.to); }
    else assert.ok(it.to === '#/' || pages.includes(`'${it.to.slice(2)}'`), it.to);
    if (it.spot) { const mark = it.spot.replace(/^\./, 'class="').replace(/^\[|\]$/g, ''); assert.ok(app.includes(mark), `${it.key}: ${mark}`); }
  }
});
test('some do mapa o que não dá pra fazer agora', () => {
  const bare = Mapa.of('x1').flatMap(q => q.of.map(it => it.key));
  for (const k of ['sonho', 'casa', 'correio', 'galera']) assert.ok(!bare.includes(k), k);
  assert.ok(bare.includes('potinhos') && bare.includes('convite'));
});
test('texto curto, sem repetir e sem travessão', () => {
  assert.equal(new Set(all.map(it => it.key)).size, all.length); assert.equal(new Set(all.map(it => it.icon)).size, all.length);
  for (const it of all) { assert.ok(it.text.length <= 84, it.text); assert.match(it.text, /\.$/); assert.doesNotMatch(it.name + it.text, /—|–|undefined/); }
});
