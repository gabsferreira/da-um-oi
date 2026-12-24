const test = require('node:test'), assert = require('node:assert');
const Foto = require('../src/foto.js'), Fios = require('../src/fios.js');
const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const crowd = (n, seed = 7) => { const r = dice(seed), people = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, talks: [], group: r() < 0.6 ? `g${Math.floor(r() * (1 + n / 5))}` : '' })); for (const p of people) if (r() < 0.3) { const q = people[Math.floor(r() * n)]; if (q !== p) p.ties = [q.id]; } return people; };
const card = (n, seed) => { const people = crowd(n, seed); return Foto.place(Fios.layout(people, Fios.web(people), { size: Foto.SIZE, ratio: Foto.RATIO }).points); };
const SIZES = [2, 3, 4, 6, 9, 14, 22, 32, Foto.MAX], { AREA, STAMP } = Foto;

test('todo mundo cabe no cartão, longe da moldura e da frase', () => {
  for (const n of SIZES) for (const seed of [7, 99]) {
    const { spots, sun, r } = card(n, seed); assert.equal(spots.length, n);
    for (const q of [sun, ...spots]) { assert.ok(q.x - r >= AREA.x - 1 && q.x + r <= AREA.x + AREA.w + 1, `${n}: lado ${q.x} ${r}`); assert.ok(q.y - r >= AREA.y - 1, `${n}: em cima ${q.y} ${r}`); assert.ok(q.y + r * 1.3 <= AREA.y + AREA.h + 1, `${n}: embaixo ${q.y} ${r}`); }
  }
});
test('ninguém senta no colo de ninguém, e os planetas não somem de tão pequenos', () => {
  for (const n of SIZES) {
    const { spots, sun, r } = card(n), all = [sun, ...spots];
    all.forEach((a, i) => all.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= r * 1.75, `${n}: encostou`)));
    assert.ok(r >= (n > 30 ? 26 : n > 12 ? 34 : n > 6 ? 48 : 58), `${n}: miudinho, ${r}`); assert.ok(r <= 118, `${n}: gigante, ${r}`);
  }
});
test('o carimbo fica livre', () => {
  for (const n of SIZES) for (const seed of [7, 99, 1234]) { const { free, r } = card(n, seed); assert.ok(free > -r * 0.2, `${n}/${seed}: ${free} de ${r}`); }
});
test('sai sempre igual pra mesma turma', () => { assert.deepEqual(card(9), card(9)); });
test('frases curtas, sem cobrança', () => {
  for (const [n, t] of [[1, 0], [2, 1], [30, 41]]) for (const l of Foto.lines(n, t)) { assert.ok(l.length <= 44, l); assert.doesNotMatch(l, /—|–|undefined|sumi|esquec/i); }
  assert.ok(Foto.lines(30, 41).includes('30 mundins, 41 fios')); assert.ok(!Foto.lines(1, 0).some(l => /\d/.test(l)));
});
test('o fio desvia de você, e quase não mexe quando passa longe', () => {
  const [x, y] = Fios.bow(-200, 10, 200, 10, 64); assert.equal(Math.round(x), 0); assert.ok(y > 60, String(y));
  const far = Fios.bow(-100, 400, 100, 400, 64); assert.ok(Math.abs(far[1] - 420) < 1, String(far[1]));
  assert.ok(Fios.bow(0, 0, 0, 0, 64).every(Number.isFinite));
});
test('pinta todo mundo, os nomes só quando pode, e quem não coube vira conta', () => {
  const said = [], g = { addColorStop() {} }, pen = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: s.length * 12 }) : /Gradient/.test(String(k)) ? () => g : k === 'fillText' ? s => said.push(s) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const people = crowd(6), list = Fios.web(people), at = Foto.place(Fios.layout(people, list, { size: 64, ratio: 1 }).points), who = people.map((p, i) => ({ id: p.id, name: `Nome${i}`, initials: `N${i}`, tone: '#fff', image: null, group: p.group, hue: 10, moons: i ? [] : [20, 40] })), base = { w: 540, h: 675, who, list, at, bow: Fios.bow };
  Foto.paint(pen, { ...base, rest: 3 }); for (const p of who) { assert.ok(said.includes(p.name)); assert.ok(said.includes(p.initials)); } assert.ok(said.includes('e mais 3')); assert.ok(said.includes('eu'));
  said.length = 0; Foto.paint(pen, { ...base, names: false }); assert.ok(!said.some(s => /^Nome/.test(s)));
});
test('girando, ninguém sai da moldura, e a volta começa e termina na foto', () => {
  for (const n of [1, ...SIZES]) for (const seed of [7, 99]) {
    const people = crowd(n, seed), at = Foto.place(Fios.layout(people, Fios.web(people), { size: Foto.SIZE, ratio: Foto.RATIO }).points), group = new Map(people.map(p => [p.id, p.group])), turn = Foto.carousel(at, id => group.get(id), Fios);
    for (let ms = 0; ms <= Foto.REEL; ms += 120) {
      const { spots, r } = turn(...Foto.moment(ms)); assert.equal(spots.length, n);
      for (const q of spots) { const R = r * q.f; assert.ok(q.x - R >= AREA.x - 2 && q.x + R <= AREA.x + AREA.w + 2 && q.y - R >= AREA.y - 2 && q.y + R <= AREA.y + AREA.h + 2, `${n}/${seed} em ${ms}: ${q.x} ${q.y} ${R}`); }
      assert.ok(r >= at.r * 0.6, `${n}/${seed}: encolheu demais, ${r} de ${at.r}`);
    }
    for (const ms of [0, Foto.REEL]) { const { spots, sun, r } = turn(...Foto.moment(ms)); assert.ok(Math.abs(r - at.r) < 0.01 && Math.abs(sun.x - at.sun.x) < 0.01); spots.forEach((q, i) => assert.ok(Math.hypot(q.x - at.spots[i].x, q.y - at.spots[i].y) < 0.01 && Math.abs(q.f - 1) < 0.001)); }
  }
});
test('a volta nunca anda pra trás nem dá tranco', () => {
  let last = Foto.moment(0)[0], step = 0;
  for (let ms = 33; ms <= Foto.REEL; ms += 33) { const [yaw, how] = Foto.moment(ms), d = yaw - last; assert.ok(d >= -1e-9 && how >= 0 && how <= 1); assert.ok(Math.abs(d - step) < 0.004, `tranco em ${ms}`); last = yaw; step = d; }
  assert.ok(Math.abs(last - Math.PI * 2) < 1e-6);
});
