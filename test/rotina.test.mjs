import test from 'node:test';
import assert from 'node:assert/strict';
import Gostos from '../src/gostos.js';
import { CHORES, ROOM, chore, doing, draw, suits } from '../planeta/src/rotina.js';
import { roomFor } from '../planeta/src/casa.js';
import { doingLine, line } from '../planeta/src/falas.js';

const HOURS = ['manha', 'dia', 'tarde', 'noite'];
const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const many = (ctx, n = 400, rnd = dice(9)) => { const seen = {}; for (let i = 0; i < n; i++) { const k = chore(ctx, rnd); seen[k] = (seen[k] || 0) + 1; } return seen; };

test('cada hora tem os próprios afazeres', () => {
  for (const hour of HOURS) {
    const seen = Object.keys(many({ hour }));
    assert.ok(seen.length >= 4, `${hour}: ${seen}`);
    for (const k of seen) assert.ok(CHORES[k].hours.includes(hour), `${k} de ${hour}`);
  }
  assert.ok(!many({ hour: 'dia' }).fogueira && !many({ hour: 'noite' }).pipa);
});

test('o gosto da pessoa puxa o afazer, sem virar obrigação', () => {
  const plain = many({ hour: 'noite' }), camper = many({ hour: 'noite', kinds: ['barraca'] });
  assert.ok(camper.fogueira > plain.fogueira * 1.3);
  assert.ok(Object.keys(camper).length >= 4);
});

test('com saudade ficam só os sossegados, e a carta vem mais', () => {
  for (const hour of HOURS) { const seen = Object.keys(many({ hour, low: true })); assert.ok(seen.length >= 1); for (const k of seen) assert.ok(CHORES[k].calm, k); }
  assert.ok(many({ hour: 'tarde', low: true }).carta > many({ hour: 'tarde' }).carta);
});

test('dentro de casa cada hora também tem o seu jeito', () => {
  for (const hour of HOURS) {
    const seen = Object.keys(many({ hour, from: ROOM })), low = Object.keys(many({ hour, from: ROOM, low: true }));
    assert.ok(seen.length >= 4, `${hour}: ${seen}`); assert.ok(low.length >= 2, `${hour}: ${low}`);
    for (const k of seen) assert.ok(ROOM[k].hours.includes(hour), k);
    for (const k of low) assert.ok(ROOM[k].calm, k);
  }
  assert.ok(!many({ hour: 'noite', from: ROOM }).fogueira && !many({ hour: 'manha', from: ROOM }).sombra);
  // O mesmo nome nos dois lugares quer dizer a mesma coisa.
  for (const k of Object.keys(ROOM)) if (CHORES[k]) assert.deepEqual(ROOM[k].text, CHORES[k].text, k);
});

test('nunca repete o afazer de antes quando tem outro', () => {
  for (const hour of HOURS) for (const last of Object.keys(CHORES)) assert.ok(!many({ hour, last }, 60)[last]);
});

test('o sorteio com peso sempre devolve alguém da lista', () => {
  const list = ['a', 'b', 'c'];
  for (const r of [0, 0.3, 0.999999, 1]) assert.ok(list.includes(draw(list, () => 1, () => r)));
  assert.equal(draw(list, x => x === 'b' ? 1 : 0, () => 0.5), 'b');
});

test('os cantinhos de cada hora existem de verdade', () => {
  const kinds = new Set(Gostos.all.map(g => g.kind));
  for (const c of [...Object.values(CHORES), ...Object.values(ROOM)]) for (const k of c.fan) assert.ok(kinds.has(k), k);
  assert.ok(suits('estrelas', 'noite') && !suits('estrelas', 'dia') && !suits('estrelas', 'nada'));
});

test('a legenda conta o que ele faz, curtinha, e respeita quem está murcho ou esperando o primeiro oi', () => {
  for (const [key, it] of [...Object.entries(CHORES), ...Object.entries(ROOM)]) for (const hour of it.hours) {
    const said = doing(key, 'Ana', hour);
    assert.match(said, /^Ana tá .+\.$/); assert.ok(said.length < 52 && !/undefined|—/.test(said), said);
    assert.equal(doingLine(key, { fresh: 1, never: false, name: 'Ana', hour }), said);
    assert.equal(doingLine(key, { fresh: 0.2, never: false, name: 'Ana', hour }), '');
    assert.equal(doingLine(key, { fresh: 1, never: true, name: 'Ana', hour }), '');
  }
  assert.equal(doingLine(null, { fresh: 1, never: false, name: 'Ana', hour: 'dia' }), '');
  assert.notEqual(doing('cafe', 'Ana', 'manha'), doing('cafe', 'Ana', 'tarde'));
});

test('no meio de um afazer ele tem o que dizer', () => {
  for (const kind of [...Object.keys(CHORES), ...Object.keys(ROOM)]) {
    const said = new Set();
    for (let turn = 0; turn < 9; turn++) { const it = line({ kind, asleep: false, low: false, fresh: 1, birthday: false }, turn); assert.ok(it.length > 3 && it.length < 40 && !it.includes('—'), it); said.add(it); }
    assert.ok(said.size >= 4, kind);
  }
});

test('em casa, quem visita acha um lugar livre que não tapa o dono', () => {
  const all = ['tapete', 'estante', 'mesa', 'frente', 'janela', 'sofa', 'cama', 'beirada', 'parede', 'sombra'];
  for (const taken of all) for (const want of all) { const k = roomFor(want, taken); assert.ok(k && k !== 'cama' && k !== taken, `${want} com ${taken}: ${k}`); }
  assert.equal(roomFor('frente', 'mesa', true), 'sofa'); assert.notEqual(roomFor('frente', 'mesa'), 'frente'); assert.equal(roomFor('sofa', 'tapete'), 'sofa');
  for (const c of Object.values(ROOM)) for (const k of c.at) assert.ok(all.includes(k), k);
});

test('a toalha do rolê só chama quando está estendida, e no dia chama mais', () => {
  for (const hour of HOURS) for (const low of [false, true]) {
    const none = many({ hour, low }).toalha || 0, set = many({ hour, low, spread: 1 }).toalha, today = many({ hour, low, spread: 2 }).toalha;
    assert.equal(none, 0); assert.ok(set > 0 && today > set, `${hour}: ${set} e ${today}`);
  }
});
