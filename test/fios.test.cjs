const test = require('node:test');
const assert = require('node:assert/strict');
const Fios = require('../src/fios.js');
const Oi = require('../src/logic.js');

const NOW = '2026-12-24';
const who = (id, more = {}) => Oi.cleanPerson({ id, name: `Nome ${id}`, ...more });
const meet = (gang, date = '2026-12-01') => ({ id: `t-${gang}`, date, via: 'Pessoalmente', gang });
const has = (people, a, b) => Fios.web(people).find(it => it.key === Fios.key(a, b))?.why || null;

test('fios nascem da constelação, do encontro, do rolê e do toque', () => {
  const plan = { id: 'r1', kind: 'cafe', date: '2026-12-26', made: NOW };
  const all = [who('a', { group: 'Bairro', ties: ['d'] }), who('b', { group: 'Bairro', talks: [meet('g1')] }), who('c', { talks: [meet('g1')], plan }), who('d', { plan })];
  assert.deepEqual(has(all, 'a', 'b'), ['turma']);
  assert.deepEqual(has(all, 'b', 'c'), ['encontro']);
  assert.deepEqual(has(all, 'c', 'd'), ['role']);
  assert.deepEqual(has(all, 'd', 'a'), ['fio']);
  assert.equal(has(all, 'a', 'c'), null);
});

test('fio com quem não existe, ou consigo, não vale', () => {
  assert.equal(Fios.web([who('a', { ties: ['a', 'sumiu'] }), who('b')]).length, 0);
  assert.deepEqual(who('a', { ties: ['b', 'b', 3, 'com espaço', null] }).ties, ['b']);
  assert.equal('ties' in who('a', { ties: 'b' }), false);
  assert.equal('apart' in who('a', { apart: [] }), false);
});

test('amigo de amigo diz quem faz a ponte, e o caminho é o mais curto', () => {
  const all = [who('a', { ties: ['b', 'c'] }), who('b', { ties: ['d'] }), who('c', { ties: ['d'] }), who('d', { ties: ['e'] }), who('e'), who('f')], map = Fios.know(all);
  const { near, far } = Fios.circle(map, 'a');
  assert.deepEqual(near.map(q => q.id), ['b', 'c']);
  assert.deepEqual(far, [{ id: 'd', via: ['b', 'c'] }]);
  assert.deepEqual(Fios.path(map, 'a', 'e'), ['a', 'b', 'd', 'e']);
  assert.deepEqual(Fios.path(map, 'a', 'a'), ['a']);
  assert.equal(Fios.path(map, 'a', 'f'), null);
  assert.deepEqual(Fios.islands(map).map(l => l.length), [5, 1]);
  assert.deepEqual(Fios.circle(map, 'f'), { near: [], far: [] });
});

test('soltar e amarrar de novo volta pro começo, sem deixar resto', () => {
  const all = [who('a', { group: 'Bairro' }), who('b', { group: 'Bairro' }), who('c')], [a, b, c] = all, before = JSON.stringify(all);
  Fios.cut(b, a, all); assert.equal(has(all, 'a', 'b'), null);
  Fios.tie(a, b, all); assert.deepEqual(has(all, 'a', 'b'), ['turma']);
  Fios.tie(c, a, all); assert.deepEqual(has(all, 'a', 'c'), ['fio']);
  Fios.cut(a, c, all); assert.equal(has(all, 'a', 'c'), null);
  assert.equal(JSON.stringify(all), before);
});

test('quem se encontrou passa a se conhecer, mesmo com o fio solto', () => {
  const all = [who('a', { apart: ['b'], talks: [meet('g')] }), who('b', { talks: [meet('g')] })];
  assert.equal(has(all, 'a', 'b'), null);
  Fios.met(all);
  assert.deepEqual(has(all, 'a', 'b'), ['encontro']);
  assert.equal('apart' in all[0], false);
});

test('constelação solta não liga ninguém sozinha', () => {
  const all = [who('a', { group: 'Longe', loose: true }), who('b', { group: 'Longe' })];
  assert.equal(all[0].loose, true);
  assert.equal(has(all, 'a', 'b'), null);
  assert.equal('loose' in who('c', { loose: 'sim' }), false);
});

test('o céu dos fios: sempre igual, ninguém em cima de ninguém, nem do sol', () => {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const n of [1, 2, 3, 6, 9, 15, 28, 60, 130]) for (const ratio of [0.6, 1.7]) {
    const all = Array.from({ length: n }, (_, i) => who(`p${i}`, { ...(r() < 0.7 && { group: `g${Math.floor(r() * Math.ceil(n / 7))}` }), ties: r() < 0.4 ? [`p${Math.floor(r() * n)}`] : [] }));
    const list = Fios.web(all), { points, box } = Fios.layout(all, list, { size: 64, ratio });
    assert.deepEqual(Fios.layout(all, list, { size: 64, ratio }).points, points);
    points.forEach((p, i) => {
      assert.ok(Math.hypot(p.x / 98, p.y / 108) > 1.1, `sol ${n}`);
      assert.ok(p.x - 32 >= box.x && p.x + 32 <= box.x + box.w && p.y - 32 >= box.y && p.y + 54 <= box.y + box.h + 1, `caixa ${n}`);
      for (const q of points.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 74, `${n} pessoas: ${p.id} e ${q.id}`);
    });
  }
});

test('quem se conhece mora mais perto', () => {
  const all = Array.from({ length: 24 }, (_, i) => who(`p${i}`, { group: `g${i % 4}` })), list = Fios.web(all), at = new Map(Fios.layout(all, list, {}).points.map(p => [p.id, p]));
  const far = (a, b) => Math.hypot(at.get(a).x - at.get(b).x, at.get(a).y - at.get(b).y), mean = l => l.reduce((s, v) => s + v, 0) / l.length;
  const same = [], other = []; for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) (i % 4 === j % 4 ? same : other).push(far(`p${i}`, `p${j}`));
  assert.ok(mean(same) < mean(other) * 0.62, `${mean(same)} e ${mean(other)}`);
});

test('com pouca gente, nenhum fio cruza outro à toa', () => {
  const all = [who('a', { group: 'F' }), who('b', { group: 'F' }), who('c', { group: 'F' }), who('d', { group: 'B' }), who('e', { ties: ['b'] }), who('f', { group: 'B', ties: ['c'] })], list = Fios.web(all);
  for (const ratio of [0.6, 0.8, 1.2, 2.4]) {
    const at = new Map(Fios.layout(all, list, { ratio }).points.map(p => [p.id, p])), turn = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const cross = list.flatMap((p, i) => list.slice(i + 1).filter(q => { const [a, b, c, d] = [p.a, p.b, q.a, q.b].map(id => at.get(id)); return new Set([a, b, c, d]).size === 4 && turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b); }));
    assert.deepEqual(cross, [], `proporção ${ratio}`);
  }
});
test('quem apresentou vira fio, forma fila e nunca dá volta', () => {
  const P = (id, more = {}) => Oi.cleanPerson({ id, name: id, ...more }), people = [P('ana'), P('bia', { by: 'ana' }), P('caio', { by: 'bia' }), P('duda')], at = id => people.find(p => p.id === id);
  assert.deepEqual(Fios.web(people).map(it => [it.key, it.why[0]]), [['ana|bia', 'ponte'], ['bia|caio', 'ponte']]);
  assert.deepEqual(Fios.origin(people, 'caio'), ['caio', 'bia', 'ana']); assert.deepEqual(Fios.brought(people, 'ana'), ['bia']);
  assert.deepEqual(Fios.hosts(people, 'ana').map(p => p.id), ['duda']); assert.deepEqual(Fios.hosts(people, 'caio').map(p => p.id), ['ana', 'bia', 'duda']);
  Fios.by(at('ana'), at('caio'), people); assert.equal(at('ana').by, undefined, 'não dá volta');
  Fios.by(at('duda'), at('caio'), people); assert.equal(at('duda').by, 'caio'); Fios.cut(at('caio'), at('duda'), people); assert.equal(at('duda').by, undefined); assert.ok(!Fios.know(people).get('caio').has('duda'));
  at('ana').by = 'caio'; assert.deepEqual(Fios.origin(people, 'ana'), ['ana', 'caio', 'bia'], 'dado estragado não trava');
  assert.equal(P('eu', { by: 'eu' }).by, undefined); assert.equal(P('eu', { by: '<b>' }).by, undefined);
});

test('tocar duas vezes na mesma pessoa, no nascimento, não deixa rastro', () => {
  const all = [who('novo'), who('b', { group: 'Bairro' }), who('c')], [p, b, c] = all;
  for (const q of [b, c]) {
    assert.equal(Fios.linked(p, q, all), false);
    Fios.tie(p, q, all); assert.ok(Fios.linked(p, q, all) && Fios.linked(q, p, all));
    Fios.cut(p, q, all); assert.equal(Fios.linked(p, q, all), false);
  }
  for (const q of all) assert.equal((q.ties || []).length + (q.apart || []).length, 0);
});

test('a turma chegando: do primeiro papo mais antigo até hoje, com quem apresentou na frente', () => {
  const t = date => [{ id: `t${date}`, date, via: 'WhatsApp' }];
  const all = [who('novo'), who('b', { by: 'c', talks: t('2026-03-01') }), who('c', { talks: t('2026-06-01') }), who('a', { talks: [...t('2026-05-02'), ...t('2026-01-01')], ties: ['b'] })], got = Fios.story(all, NOW);
  assert.deepEqual(got.map(q => q.id), ['a', 'c', 'b', 'novo']);
  assert.deepEqual(got.map(q => q.date), ['2026-01-01', '2026-03-01', '2026-03-01', NOW]);
  assert.deepEqual(got.map(q => q.by), [null, null, 'c', null]);
  assert.deepEqual(got[2].knows.sort(), ['a', 'c']); assert.deepEqual(got[0].knows, []);
  assert.deepEqual(Fios.story([], NOW), []);
  const loop = [who('x', { by: 'y' }), who('y', { by: 'x' })]; assert.equal(Fios.story(loop, NOW).length, 2, 'dado estragado não trava');
  const many = Array.from({ length: 300 }, (_, i) => who(`p${i}`, { by: i ? `p${i - 1}` : undefined })); assert.equal(new Set(Fios.story(many, NOW).map(q => q.id)).size, 300);
});

test('rodinhas pra juntar: todo mundo se conhece, sem rolê marcado e sem encontro recente', () => {
  const ids = (people, now = NOW) => Fios.huddles(people, now).map(q => [...q.ids].join(''));
  const club = more => ['a', 'b', 'c'].map(id => who(id, { group: 'Bairro', ...more }));
  assert.deepEqual(Fios.huddles(club(), NOW), [{ ids: ['a', 'b', 'c'], club: 'Bairro', since: null }]);
  assert.equal(Fios.huddles(club({ talks: [meet('g', '2026-09-24')] }), NOW)[0].since, 91);
  assert.deepEqual(ids(club({ talks: [meet('g', '2026-12-10')] })), [], 'acabaram de se ver');
  assert.deepEqual(ids(club({ plan: { id: 'r', kind: 'cafe', date: '2026-12-30', made: NOW } })), [], 'já tem rolê');
  assert.deepEqual(ids(club({ loose: true })), [], 'constelação de gente que não se conhece');
  assert.deepEqual(ids([who('a', { ties: ['b', 'c'] }), who('b'), who('c')]).length, 1, 'um meio termo: só quem se conhece de verdade');
  assert.equal(ids([who('a', { ties: ['b', 'c'] }), who('b'), who('c')])[0].length, 2);
  const big = Array.from({ length: 120 }, (_, i) => who(`p${i}`, { group: i < 60 ? 'Enorme' : `G${i % 12}` })), got = Fios.huddles(big, NOW);
  assert.equal(got.length, 2); assert.equal(new Set(got.flatMap(q => q.ids)).size, got.flatMap(q => q.ids).length);
  assert.deepEqual(Fios.huddles([], NOW), []); assert.deepEqual(Fios.huddles([who('a')], NOW), []);
});

test('o céu com fundo: plano é igual ao mapa, girando ninguém escapa e quem é tocado vem pra frente', () => {
  const points = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, x: Math.cos(i) * (40 + i * 5), y: Math.sin(i * 2) * 200 })), reach = 240, z = Fios.deep(points, id => (Number(id.slice(1)) % 3 ? '' : 'Bairro'), reach);
  for (const q of points) {
    const at = { x: q.x, z: z.get(q.id) }; assert.ok(Math.hypot(at.x, at.z) <= reach * 1.251 && Math.abs(at.z) >= reach * 0.2);
    assert.deepEqual(Fios.orbit(q.x, q.y, at.z, reach, 0, 0, 0), [q.x, q.y, 1]);
    for (let yaw = -7; yaw < 7; yaw += 0.5) { const [x, , f] = Fios.orbit(q.x, q.y, at.z, reach, yaw, 0.16); assert.ok(Math.abs(x) < reach * 1.45 && f > 0.6 && f < 1.9); }
    const yaw = Fios.front(at, 2.5), [x, , f] = Fios.orbit(at.x, 0, at.z, reach, yaw, 0); assert.ok(Math.abs(x) < 0.001 && f >= 1); assert.ok(Math.abs(yaw - 2.5) <= Math.PI + 0.001);
  }
  const [a, b] = [points[4], points[31]].map(q => ({ x: q.x, z: z.get(q.id) })), yaw = Fios.abreast(a, b), [, , fa] = Fios.orbit(a.x, 0, a.z, reach, yaw, 0), [, , fb] = Fios.orbit(b.x, 0, b.z, reach, yaw, 0);
  assert.ok(Math.abs(fa - fb) < 0.001 && fa >= 1);
});

test('passeios: o caminho mais comprido, quem junta as turmas e a fila de quem trouxe quem', () => {
  const keys = people => Fios.tours(people).map(q => q.key), row = 'abcdef'.split('').map((id, i, all) => who(id, i ? { ties: [all[i - 1]] } : {}));
  const [far, knot] = Fios.tours(row); assert.equal(far.key, 'longe'); assert.equal(far.trail.length, 6); assert.deepEqual([far.trail[0], far.trail.at(-1)].sort(), ['a', 'f']);
  assert.equal(knot.key, 'elo'); assert.ok(['c', 'd'].includes(knot.on)); assert.equal(knot.ends.length, 2);
  assert.deepEqual(keys([]), []); assert.deepEqual(keys([who('a')]), []); assert.deepEqual(keys(['a', 'b', 'c'].map(id => who(id, { group: 'Bairro' }))), [], 'todo mundo se conhece: não tem passeio');
  const born = [who('a'), who('b', { by: 'a' }), who('c', { by: 'b' })]; assert.deepEqual(Fios.tours(born).find(q => q.key === 'fila').trail, ['a', 'b', 'c']);
  assert.deepEqual(keys([...born, who('d', { by: 'c' })]), ['longe', 'elo'], 'o mesmo caminho não aparece duas vezes');
  const big = Array.from({ length: 300 }, (_, i) => who(`p${i}`, { group: `G${i % 15}`, ties: i ? [`p${i - 1}`] : [] })), t = performance.now(), got = Fios.tours(big);
  assert.ok(performance.now() - t < 400); for (const { trail } of got) if (trail) { const map = Fios.know(big); trail.forEach((id, i) => assert.ok(!i || map.get(id).has(trail[i - 1]))); }
});
test('que laço é esse: contar amarra o fio, trocar troca, apagar deixa o fio', () => {
  const all = [who('a', { group: 'Bairro' }), who('b', { group: 'Bairro' }), who('c')], [a, b, c] = all, kin = (x, y) => Fios.know(all).get(x).get(y)?.kin;
  Fios.bind(a, b, 'casal', all); assert.equal(kin('a', 'b'), 'casal'); assert.equal(kin('b', 'a'), 'casal'); assert.deepEqual(has(all, 'a', 'b'), ['fio', 'turma']);
  // Trocar pelo outro lado não deixa dois laços no mesmo fio.
  Fios.bind(b, a, 'familia', all); assert.equal(kin('a', 'b'), 'familia'); assert.equal(a.kin, undefined);
  Fios.bind(a, b, '', all); assert.equal(kin('a', 'b'), undefined); assert.deepEqual(has(all, 'a', 'b'), ['turma']);
  // Sem outro motivo pra se conhecerem, o fio continua depois que o laço some.
  Fios.bind(a, c, 'trabalho', all); Fios.bind(a, c, '', all); assert.deepEqual(has(all, 'a', 'c'), ['fio']);
  Fios.bind(a, c, 'estudo', all); assert.equal(Fios.circle(Fios.know(all), 'c').near[0].kin, 'estudo');
  Fios.cut(c, a, all); assert.equal(has(all, 'a', 'c'), null); assert.equal(a.kin, undefined);
});
test('laço esquisito do backup não entra, e o bom sobrevive', () => {
  assert.deepEqual(who('a', { kin: { b: 'casal', c: 'chefe', 'x y': 'casal' } }).kin, { b: 'casal' });
  for (const kin of [null, 'casal', ['casal'], 3, {}]) assert.equal(who('a', { kin }).kin, undefined);
  assert.equal(new Set(Fios.KINS.map(k => k.icon)).size, Fios.KINS.length); for (const k of Fios.KINS) assert.doesNotMatch(k.line, /amigos|namorad|casados|—/);
  // Laço com alguém que já saiu do céu não vira fio solto.
  assert.deepEqual(Fios.web([who('a', { kin: { sumiu: 'casal' } })]), []);
});
test('toda lua sabe que laço vira', () => {
  const Luas = require('../src/luas.js');
  for (const k of Luas.KINDS) assert.ok(Fios.kinOf(Fios.fromMoon(k.key)), k.key);
  assert.equal(Fios.fromMoon('nada'), '');
});
test('será que se conhecem: primeiro quem tem gente em comum, nunca quem já tem resposta', () => {
  const all = [who('a', { ties: ['b'] }), who('b', { ties: ['c', 'd'] }), who('c', { ties: ['e'] }), who('d', { ties: ['e'] }), who('e'), who('f', { apart: ['a'] })], got = Fios.wonder(all), keys = got.map(q => q.key);
  // b e e têm c e d em comum; c e d têm b e e.
  assert.deepEqual(new Set(keys.slice(0, 2)), new Set(['b|e', 'c|d'])); assert.deepEqual([...got.find(q => q.key === 'b|e').via].sort(), ['c', 'd']);
  assert.ok(!keys.includes('a|b')); assert.ok(!keys.includes('a|f')); assert.equal(new Set(keys).size, keys.length); assert.deepEqual(Fios.wonder(all), got);
  assert.ok(!Fios.wonder(all, ['b|e']).some(q => q.key === 'b|e')); assert.deepEqual(Fios.wonder(all, keys), []); assert.deepEqual(Fios.wonder([]), []); assert.deepEqual(Fios.wonder([who('a')]), []);
});
test('será que se conhecem: 300 pessoas sem travar', () => {
  const all = Array.from({ length: 300 }, (_, i) => who(`p${i}`, { group: `Turma ${i % 12}`, ties: i % 5 ? [] : [`p${(i * 7 + 1) % 300}`] })), t = performance.now();
  assert.ok(Fios.wonder(all).length > 50); assert.ok(performance.now() - t < 400);
});

test('resposta errada tem volta: desfazer e voltar trazem a mesma pergunta', () => {
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8'), row = name => app.split('\n').find(l => l.startsWith(`    '${name}'`));
  assert.match(row('wonder-yes'), /again: Fios\.key\(a\.id, b\.id\)/); assert.match(row('wonder-no'), /back: Fios\.key/);
  assert.match(row('wonder-back'), /done\.filter\(k => k !== doubt\.back\)/); assert.match(app, /it\.key === doubt\.again/);
});

test('a perguntinha da página da pessoa usa as mesmas respostas do mapa', () => {
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8'), row = name => app.split('\n').find(l => l.startsWith(`    '${name}'`));
  assert.match(app, /const maybeView = .*\n\s*if \(near\.length > 3/); assert.match(row('maybe-yes'), /Fios\.tie\(a, b, state\.people\)/);
  assert.match(row('maybe-no'), /WONDER_KEY/); assert.match(row('maybe-no'), /back: Fios\.key/);
});

test('no mapa, Esc termina de ligar e depois apaga quem está aceso', () => {
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8');
  assert.match(app, /'Escape' && !dialog\.open && !typing\(\) && currentRoute\(\) === 'fios'.*'fio-done' : 'fio-off'/);
});
