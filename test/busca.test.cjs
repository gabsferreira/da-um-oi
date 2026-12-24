const test = require('node:test'), assert = require('node:assert/strict'), Busca = require('../src/busca.js'), Oi = require('../src/logic.js');
const NOW = '2026-12-24';
const person = (name, more = {}) => ({ id: name, name, every: 30, birthday: null, likes: [], gifts: [], notes: [], reminders: [], talks: [{ id: 't', date: NOW, via: '', note: '' }], ...more });
const names = (people, q) => Busca.find(people, q, NOW).map(r => r.person.name);

test('pergunta solta vira busca', () => {
  assert.deepEqual(Busca.words('Quem gosta de café?'), ['cafe']);
  assert.deepEqual(Busca.words('de'), ['de']);
  const people = [person('Ana', { likes: ['Café'] }), person('Bia', { likes: ['matcha'] }), person('Caio', { likes: ['samba'] })];
  assert.deepEqual(names(people, 'quem gosta de café?'), ['Ana', 'Bia']);
  assert.equal(Busca.find(people, 'cafés', NOW)[0].hits[0].near, false); assert.equal(Busca.find(people, 'café', NOW)[1].near, true);
});
test('acha em tudo que foi guardado', () => {
  const p = person('Ana', { group: 'Faculdade', gifts: [{ id: 'g', text: 'Vinil do Gil', done: true }], notes: [{ id: 'n', text: 'Alérgica a camarão' }], reminders: [{ id: 'r', text: 'Boa sorte na mudança', date: '2027-01-02' }, { id: 's', text: 'Recado antigo', date: '2026-01-02', done: true }], talks: [{ id: 't', date: '2026-08-09', via: '', note: 'Subiu a serra de bike' }] });
  for (const [q, kind] of [['faculdade', 'turma'], ['gil', 'presente'], ['camarao', 'nota'], ['mudança', 'recado'], ['serra', 'conversa']]) assert.equal(Busca.find([p], q, NOW)[0]?.hits[0].kind, kind, q);
  assert.deepEqual(names([p], 'antigo'), []);
});
test('todas as palavras precisam combinar com a mesma pessoa', () => {
  const people = [person('Caio', { likes: ['samba'] }), person('Caio Outro'), person('Ana', { likes: ['samba'] })];
  assert.deepEqual(names(people, 'caio samba'), ['Caio']); assert.deepEqual(names(people, 'caio'), ['Caio', 'Caio Outro']); assert.deepEqual(names(people, 'caio foguete'), []);
});
test('procura do começo da palavra, sem ligar pra acento', () => {
  assert.deepEqual(names([person('José')], 'jose'), ['José']); assert.deepEqual(names([person('Ana', { notes: [{ text: 'opção vegana' }] })], 'cao'), []);
  assert.deepEqual(names([person('Ana-Júlia')], 'jul'), ['Ana-Júlia']);
});
test('aniversário, presente, saudade e palavra larga', () => {
  const ana = person('Ana', { birthday: { d: 3, m: 1, y: null }, likes: ['violão'] }), bia = person('Bia', { birthday: { d: 9, m: 5, y: 1990 }, gifts: [{ id: 'g', text: 'Meia', done: false }] }), caio = person('Caio', { talks: [{ id: 'x', date: '2026-01-01', via: '', note: '' }] }), all = [ana, bia, caio];
  assert.deepEqual(names(all, 'aniversário em janeiro'), ['Ana']); assert.deepEqual(names(all, 'jan'), ['Ana']); assert.deepEqual(names(all, 'aniversariantes'), ['Ana', 'Bia']);
  assert.deepEqual(names(all, 'presente'), ['Bia']); assert.deepEqual(names(all, 'quem tá com saudade'.replace('tá ', '')), ['Caio']); assert.deepEqual(names(all, 'música'), ['Ana']);
});
test('marca o pedaço certo mesmo com acento e emoji', () => {
  assert.deepEqual(Busca.mark('🌻 Café com pão', 'cafe pao'), [['🌻 ', false], ['Café', true], [' com ', false], ['pão', true]]);
  assert.deepEqual(Busca.mark('Nada aqui', 'zebra'), [['Nada aqui', false]]); assert.deepEqual(Busca.mark('', 'x'), []);
  const nfd = 'Cafe\u0301 bom'; assert.equal(Busca.mark(nfd, 'cafe').map(s => s[0]).join(''), nfd);
});
test('as ideias de busca sempre acham alguém', () => {
  const people = Oi.samples(NOW).map(Oi.cleanPerson), ideas = Busca.ideas(people, NOW);
  assert.ok(ideas.length >= 3); for (const q of ideas) assert.ok(names(people, q).length, q);
  assert.deepEqual(Busca.ideas([], NOW), []); assert.deepEqual(Busca.find(people, '  ?', NOW), []);
});
test('texto comprido mostra o pedaço que combinou', () => {
  const long = `${'palavra '.repeat(30)}abacaxi ${'depois '.repeat(30)}`.trim(), cut = Busca.snip(long, 'abacaxi');
  assert.ok(cut.includes('abacaxi') && cut.startsWith('…') && cut.endsWith('…') && [...cut].length <= 92, cut); assert.equal(Busca.snip('curto', 'x'), 'curto');
  assert.ok(Busca.snip(long, 'palavra').startsWith('palavra'));
});

test('acha quem tem rolê marcado, pelo nome do rolê também, e esquece o que passou', () => {
  const plan = { id: 'r1', kind: 'bar', date: '2026-12-26', made: NOW }, all = [person('Ana', { plan }), person('Bia', { plan: { ...plan, id: 'r2', what: 'Pastel na feira' } }), person('Caio'), person('Duda', { plan: { ...plan, id: 'r3', date: '2026-12-20', made: '2026-12-10' } })];
  assert.deepEqual(names(all, 'quem tem rolê marcado?'), ['Ana', 'Bia']); assert.deepEqual(names(all, 'pastel'), ['Bia']); assert.equal(Busca.find(all, 'barzinho', NOW)[0].hits[0].kind, 'role');
  assert.ok(Busca.ideas(all, NOW).includes('Rolê marcado')); assert.ok(!Busca.ideas([all[2], all[3]], NOW).includes('Rolê marcado'));
});
