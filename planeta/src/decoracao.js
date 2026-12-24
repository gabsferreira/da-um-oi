// O modo decorar: papéis de parede, pisos, assentos, tapetes e luzes do quarto. Os nomes e as regras moram em src/visual.js (HOME).
// Todo assento serve o mesmo lugar: 0,113 de altura, no meio, olhando pro +x.
import * as THREE from 'three';
import { ball, box, cyl, part } from './pecas.js';
import { heartShape } from './amizade.js';
import { shade } from './roupas.js';

const TAU = Math.PI * 2, H = Math.PI / 2, WOOD = '#b98352', LOG = '#a06c40', WHITE = '#ffffff';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i)), both = f => [-1, 1].flatMap(f), disc = (r, n = 14) => new THREE.CircleGeometry(r, n);
const plane = (x0, x1, y0, y1, c, z = 0) => part(new THREE.PlaneGeometry(x1 - x0, y1 - y0), c, [(x0 + x1) / 2, (y0 + y1) / 2, z]);
const star = (r, k = 0.5) => { const s = new THREE.Shape(); list(10, i => { const a = H + i * TAU / 10, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }); return s; };

// ---------- papel de parede ----------
const DROPS = {
  bolinhas: (x, y, c) => [part(disc(0.0125), c, [x, y, 0])],
  coracoes: (x, y, c) => [part(heartShape(0.0085).scale(1, 1, 0.02), c, [x, y, 0])],
  flores: (x, y, c) => [...list(5, i => part(disc(0.0062, 10), c, [x + Math.cos(i * TAU / 5 + H) * 0.0088, y + Math.sin(i * TAU / 5 + H) * 0.0088, 0])), part(disc(0.0045, 10), '#ffd76b', [x, y, 0.0004])],
  estrelas: (x, y, c, i) => [part(new THREE.ShapeGeometry(star(i % 3 ? 0.0095 : 0.0165)), i % 3 ? c : '#ffe08a', [x, y, 0], [0, 0, i * 0.7])],
  nuvens: (x, y, c, i) => i % 2 ? [] : [part(disc(0.0135), c, [x - 0.013, y, 0]), part(disc(0.0175), c, [x + 0.002, y + 0.006, 0.0002]), part(disc(0.012), c, [x + 0.018, y, 0.0004]), plane(x - 0.014, x + 0.019, y - 0.0133, y, c, 0.0006)],
  folhas: (x, y, c, i) => { const a = i % 2 ? 0.5 : -0.5; return [part(new THREE.PlaneGeometry(0.0022, 0.04), c, [x, y, 0], [0, 0, a]), ...list(3, j => both(s => { const up = -0.01 + j * 0.0115; return [part(disc(0.0068, 12), c, [x - Math.sin(a) * up + Math.cos(a) * s * 0.0062, y + Math.cos(a) * up + Math.sin(a) * s * 0.0062, 0.0002], [0, 0, a - s * 0.8], [0.55, 1, 1])]; }))].flat(2); },
};
// hole: a janela, pra nada ser desenhado em cima dela.
export const paper = (kind, c, hole = null, tall = 0.74) => {
  const inHole = (x, y, m = 0.03) => hole && Math.abs(x - hole.x) < hole.w / 2 + m && y > hole.y - m - 0.01 && y < hole.y + hole.h + m;
  const upright = (x, w) => (hole && Math.abs(x - hole.x) < hole.w / 2 + w / 2 ? [plane(x - w / 2, x + w / 2, 0.05, hole.y, c), plane(x - w / 2, x + w / 2, hole.y + hole.h, tall, c)] : [plane(x - w / 2, x + w / 2, 0.05, tall, c)]);
  if (kind === 'liso') return [];
  if (kind === 'listras') return list(11, i => upright(-0.455 + i * 0.09, 0.042)).flat();
  if (kind === 'xadrez') {
    const deep = shade(c, WHITE, 0.45), cols = list(9, i => -0.44 + i * 0.11), rows = list(6, i => 0.12 + i * 0.11);
    return [...cols.flatMap(x => upright(x, 0.05)), ...rows.flatMap(y => (hole && y > hole.y - 0.03 && y < hole.y + hole.h + 0.03 ? [plane(-0.5, hole.x - hole.w / 2, y - 0.025, y + 0.025, c, 0.0003), plane(hole.x + hole.w / 2, 0.5, y - 0.025, y + 0.025, c, 0.0003)] : [plane(-0.5, 0.5, y - 0.025, y + 0.025, c, 0.0003)])), ...rows.flatMap(y => cols.flatMap(x => (inHole(x, y, 0.025) ? [] : [plane(x - 0.025, x + 0.025, y - 0.025, y + 0.025, deep, 0.0006)])))];
  }
  return list(9, row => list(9, col => { const x = -0.45 + col * 0.1125 + (row % 2 ? 0.056 : 0), y = 0.105 + row * 0.078; return x > 0.47 || y > tall - 0.03 || inHole(x, y) ? [] : DROPS[kind](x, y, c, row * 9 + col + (row % 2)); })).flat(2);
};

// ---------- piso ----------
export const WOODS = { clara: ['#ecd0ab', '#e4c49a', '#f1dabb'], mel: ['#e3b98a', '#dcae7c', '#e9c497'], nogueira: ['#a8714b', '#9b6642', '#b37d56'] };
const flat = (g, c, x, z, y = 0.0006, turn = 0) => part(g, c, [x, y, z], [-H, 0, turn]);
export const floor = (kind, tone, tones = WOODS.mel) => {
  const slab = c => part(box(1, 0.024, 1, 0.004), c, [0, -0.012, 0]);
  if (kind === 'xadrez') { const dark = shade(tone, '#5b3a6e', 0.28); return [slab('#fff8ec'), ...list(8, i => list(8, j => ((i + j) % 2 ? [flat(new THREE.PlaneGeometry(0.1245, 0.1245), dark, -0.4365 + i * 0.1247, -0.4365 + j * 0.1247)] : []))).flat(2)]; }
  if (kind === 'azulejo') return [slab('#c9d9ee'), ...list(6, i => list(6, j => { const x = -0.4155 + i * 0.1662, z = -0.4155 + j * 0.1662, b = '#4f7fd0'; return [flat(new THREE.PlaneGeometry(0.159, 0.159), '#fbfdff', x, z), flat(new THREE.RingGeometry(0.05, 0.057, 28), b, x, z, 0.0011), ...list(4, k => flat(disc(0.019, 12).scale(1, 0.6, 1), b, x + Math.cos(k * H) * 0.022, z - Math.sin(k * H) * 0.022, 0.0012, k * H)), flat(disc(0.0085, 12), '#ffc83d', x, z, 0.0016), ...list(4, k => flat(disc(0.022, 8), '#8fb3ec', x + (k % 2 ? 1 : -1) * 0.0795, z + (k > 1 ? 1 : -1) * 0.0795, 0.0008))]; })).flat(2)];
  if (kind === 'grama') return [slab('#7fcb7c'), ...list(120, i => { const x = ((i * 0.618) % 1 - 0.5) * 0.95, z = ((i * 0.7548 + 0.31) % 1 - 0.5) * 0.95; return Math.hypot(x - 0.04, z - 0.13) < 0.23 ? [] : i % 6 === 0 ? [...list(5, k => flat(disc(0.0052, 8), WHITE, x + Math.cos(k * TAU / 5) * 0.0062, z + Math.sin(k * TAU / 5) * 0.0062, 0.0075)), flat(disc(0.0042, 8), '#ffd24d', x, z, 0.0085)] : both(s => [part(new THREE.ConeGeometry(0.0042, 0.02, 5), i % 2 ? '#5fb565' : '#a0dc8c', [x + s * 0.004, 0.008, z], [0, 0, -s * 0.4])]); }).flat()];
  if (kind === 'carpete') { const c = shade(tone, WHITE, 0.32); return [slab(shade(tone, '#5b3a6e', 0.12)), flat(new THREE.PlaneGeometry(0.93, 0.93), c, 0, 0), ...list(10, i => list(10, j => flat(disc(0.0075, 8), shade(c, WHITE, 0.4), -0.4185 + i * 0.093, -0.4185 + j * 0.093, 0.001, 0))).flat()]; }
  return list(8, i => part(box(1, 0.024, 0.1235, 0.004), (WOODS[kind] || tones)[(i * 5) % 3], [0, -0.012, -0.4375 + i * 0.125]));
};

// ---------- onde sentar ----------
const feet = (x, z) => both(a => both(b => [part(cyl(0.011, 0.008, 0.024, 10), LOG, [0.01 + a * x, 0.012, b * z])]));
const smoothUp = u => { const k = Math.min(1, Math.max(0, (u - 0.25) / 0.45)); return k * k * (3 - 2 * k); };
const cloth = (at, u0, u1, c, thick = 0.004) => both(side => {
  const g = new THREE.PlaneGeometry(1, 1, 3, 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(u0 + (p.getX(i) + 0.5) * (u1 - u0), p.getY(i) * 2, side * thick / 2));
  if (side < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; }
  g.computeVertexNormals();
  return [part(g, c)];
});
const SEATS = {
  sofa: c => { const soft = shade(c, WHITE, 0.16), dark = shade(c, '#5a2f4a', 0.14); return [
    part(box(0.17, 0.06, 0.4, 0.02), dark, [0.01, 0.052, 0]), ...both(z => [part(box(0.076, 0.045, 0.176, 0.02), soft, [0.03, 0.093, z * 0.0885], [0, 0, 0], [1.62, 1, 1]), part(box(0.055, 0.13, 0.18, 0.026), soft, [-0.052, 0.155, z * 0.089], [0, 0, 0.16]), part(box(0.17, 0.115, 0.056, 0.026), c, [0.01, 0.088, z * 0.208])]), ...feet(0.06, 0.17),
    part(box(0.066, 0.19, 0.43, 0.026), c, [-0.082, 0.12, 0]), part(box(0.082, 0.082, 0.03, 0.014), '#ffd76b', [0.018, 0.152, 0.142], [0, -0.5, 0.3]), part(heartShape(0.034), '#ff9db4', [0.03, 0.15, -0.142], [0, H - 0.4, 0.12])]; },
  poltrona: c => { const soft = shade(c, WHITE, 0.2), dark = shade(c, '#5a2f4a', 0.14); return [
    part(box(0.19, 0.066, 0.27, 0.026), dark, [0.01, 0.055, 0]), part(box(0.16, 0.05, 0.19, 0.024), soft, [0.03, 0.093, 0]), part(new THREE.SphereGeometry(1, 24, 16), c, [-0.066, 0.175, 0], [0, 0, 0.12], [0.05, 0.13, 0.15]), part(ball(1, 22, 14), soft, [-0.034, 0.17, 0], [0, 0, 0.12], [0.034, 0.092, 0.108]),
    ...both(z => [part(new THREE.CapsuleGeometry(0.034, 0.12, 6, 16), c, [0.015, 0.128, z * 0.122], [0, 0, H]), part(box(0.17, 0.09, 0.056, 0.024), c, [0.01, 0.082, z * 0.122])]), ...feet(0.065, 0.1), ...list(3, i => part(ball(0.0062, 8, 6), '#ffd76b', [-0.0035 - Math.abs(i - 1) * 0.004, 0.185, (i - 1) * 0.05])),
    // Banquinho pros pés
    part(cyl(0.056, 0.06, 0.042, 26), c, [0.045, 0.045, 0.235]), part(ball(1, 22, 12), soft, [0.045, 0.066, 0.235], [0, 0, 0], [0.058, 0.02, 0.058]), ...list(3, i => part(cyl(0.007, 0.0055, 0.026, 8), LOG, [0.045 + Math.cos(i * TAU / 3) * 0.036, 0.013, 0.235 + Math.sin(i * TAU / 3) * 0.036]))]; },
  rede: c => {
    const R = 0.236, bands = [c, WHITE, shade(c, WHITE, 0.45), '#ffd76b', shade(c, WHITE, 0.45), WHITE, c];
    // u: de um lado ao outro do pano; v: de um gancho ao outro.
    const at = (u, v, lift) => { const a = Math.abs(v), wide = 0.098 * (1 - a ** 3.2 * 0.9); return [0.012 + u * wide, 0.099 + a ** 2.1 * 0.205 + u * u * 0.052 * (1 - a * a) + lift, v * R * 0.9]; };
    return [...bands.flatMap((b, i) => cloth(at, -1 + i * 2 / 7, -1 + (i + 1) * 2 / 7, b)),
      ...both(s => [...list(5, i => { const z0 = s * R * 0.86, x = 0.012 + (i - 2) * 0.006; return part(cyl(0.0016, 0.0016, 0.05, 5), '#e9d3b0', [(x + 0.012) / 2 + (i - 2) * 0.002, 0.303, (z0 + s * R) / 2], [s * 0.95, 0, (i - 2) * 0.12]); }), part(cyl(0.0115, 0.0145, 0.35, 12), WOOD, [0.012, 0.175, s * (R + 0.012)]), part(ball(0.0165, 12, 8), LOG, [0.012, 0.352, s * (R + 0.012)]), part(new THREE.TorusGeometry(0.0085, 0.003, 8, 16), '#ffc83d', [0.012, 0.318, s * R], [0, H, 0]), part(box(0.17, 0.022, 0.03, 0.01), LOG, [0.012, 0.011, s * (R + 0.012)])]), part(box(0.022, 0.018, R * 2, 0.008), LOG, [0.012, 0.012, 0]),
      // Franjinhas nas beiradas
      ...both(s => list(15, i => { const v = -0.7 + i * 0.1, [x, y, z] = at(s, v, 0); return part(new THREE.ConeGeometry(0.0062, 0.03, 6), i % 2 ? WHITE : '#ffd76b', [x + s * 0.002, y - 0.014, z], [Math.PI, 0, 0]); }))];
  },
  pufe: c => {
    // Um saco de bolinhas: gordo embaixo, encosto alto atrás e o amassado de quem sentou.
    const soft = shade(c, WHITE, 0.2), g = new THREE.SphereGeometry(1, 44, 30), p = g.attributes.position;
    const shape = (x, y, z) => { const up = (y + 1) / 2, lean = Math.max(0, up - 0.35), wide = 1 - lean ** 1.6 * 0.62, dent = Math.exp(-(((x - 0.45) / 0.5) ** 2) - (z / 0.6) ** 2) * smoothUp(up) * 0.34; return [x * wide * 0.158 - lean * 0.115, Math.max(0.002, (up * 0.3 - dent * 0.3) * (x > 0 ? 1 - x * 0.34 * smoothUp(up) : 1)), z * wide * 0.185]; };
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i)));
    g.computeVertexNormals();
    const seams = list(6, i => { const a = i * TAU / 6 + 0.52, pts = list(15, j => { const y = -0.85 + j * 0.128, r = Math.sqrt(1 - y * y) * 1.012; return new THREE.Vector3(...shape(Math.cos(a) * r, y, Math.sin(a) * r)); }); return part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.0026, 6), soft); });
    const [tx, ty] = shape(0, 1, 0);
    return [part(g, c), ...seams, part(cyl(0.012, 0.017, 0.016, 14), soft, [tx, ty + 0.002, 0]), part(new THREE.TorusGeometry(0.0125, 0.0036, 8, 18), '#ffd76b', [tx - 0.004, ty + 0.018, 0], [0, 0.4, 0])];
  },
  balanco: c => { const soft = shade(c, WHITE, 0.2), wood = '#fff6e6', R = 0.215; return [
    ...both(s => [...both(a => [part(cyl(0.0105, 0.0125, 0.47, 12), wood, [0.005 + a * 0.052, 0.228, s * (R + 0.028)], [0, 0, a * 0.225])]), part(box(0.085, 0.016, 0.018, 0.007), wood, [0.005, 0.2, s * (R + 0.028)]), ...both(a => [part(cyl(0.0032, 0.0032, 0.345, 8), '#ffc83d', [0.005 + a * 0.048, 0.277, s * (R - 0.025)], [0, 0, 0])])]), part(cyl(0.0125, 0.0125, R * 2 + 0.09, 14), wood, [0.005, 0.452, 0], [H, 0, 0]),
    // Toldinho com babado
    ...list(9, i => part(box(0.2, 0.009, 0.0542, 0.004), i % 2 ? WHITE : c, [0.005, 0.476, -0.2168 + i * 0.0542])), ...both(s => list(9, i => part(ball(0.0268, 12, 8), i % 2 ? WHITE : c, [0.005 + s * 0.098, 0.473, -0.2168 + i * 0.0542], [0, 0, 0], [0.22, 0.85, 1]))),
    part(box(0.135, 0.016, 0.4, 0.007), WOOD, [0.012, 0.082, 0]), part(box(0.125, 0.028, 0.375, 0.013), soft, [0.015, 0.101, 0]), part(box(0.02, 0.11, 0.39, 0.009), c, [-0.052, 0.155, 0], [0, 0, 0.14]), part(box(0.07, 0.07, 0.028, 0.013), '#ffd76b', [0.0, 0.147, 0.135], [0, -0.4, 0.25]), part(heartShape(0.028), '#ff9db4', [0.0, 0.142, -0.135], [0, H - 0.35, 0.12])]; },
};
export const seat = (kind, c) => (SEATS[kind] || SEATS.sofa)(c);

// ---------- tapete ----------
const mat = (shape, c, y, scale = 1, turn = 0) => part(new THREE.ExtrudeGeometry(shape, { depth: 0.0062, bevelEnabled: false, curveSegments: 26 }), c, [0, y, 0], [-H, 0, turn], [scale, scale, 1]);
const cut = f => { const s = new THREE.Shape(); f(s); return s; };
const heart = cut(s => { s.moveTo(0, -0.21); s.bezierCurveTo(-0.36, 0.02, -0.17, 0.26, 0, 0.1); s.bezierCurveTo(0.17, 0.26, 0.36, 0.02, 0, -0.21); });
const RUGS = {
  redondo: c => { const pale = shade(c, WHITE, 0.6); return [part(cyl(0.205, 0.205, 0.006, 48), c, [0, 0.003, 0]), part(cyl(0.165, 0.165, 0.0072, 44), pale, [0, 0.0036, 0]), part(cyl(0.12, 0.12, 0.0084, 40), c, [0, 0.0042, 0]), part(cyl(0.065, 0.065, 0.0096, 32), pale, [0, 0.0048, 0]), ...list(22, i => part(ball(0.0165, 8, 6), shade(c, WHITE, i % 2 ? 0.6 : 0.25), [Math.cos(i * TAU / 22) * 0.208, 0.0035, Math.sin(i * TAU / 22) * 0.208], [0, 0, 0], [1, 0.25, 1]))]; },
  coracao: c => [mat(heart, c, 0, 1.12, 0.78), mat(heart, shade(c, WHITE, 0.55), 0.0014, 0.9, 0.78), mat(heart, c, 0.0028, 0.66, 0.78)],
  estrela: c => [mat(star(0.262, 0.6), '#ffc83d', 0, 1, 0.78), mat(star(0.262, 0.6), '#fff0b8', 0.0014, 0.78, 0.78), mat(star(0.262, 0.6), c, 0.0028, 0.5, 0.78)],
  nuvem: () => [[0, 0.02, 0.125], [-0.12, 0.045, 0.09], [0.125, 0.05, 0.095], [-0.055, -0.05, 0.1], [0.07, -0.045, 0.098]].flatMap(([x, z, r], i) => [part(cyl(r + 0.012, r + 0.012, 0.0052, 36), '#cfe0ff', [x, 0.0026 + i * 0.0001, z]), part(cyl(r, r, 0.0074, 36), WHITE, [x, 0.0037 + i * 0.0001, z])]),
  melancia: () => [part(cyl(0.225, 0.225, 0.006, 52), '#4fae66', [0, 0.003, 0]), part(cyl(0.2, 0.2, 0.0072, 48), '#e9f7d8', [0, 0.0036, 0]), part(cyl(0.184, 0.184, 0.0084, 46), '#ff7383', [0, 0.0042, 0]), ...list(14, i => { const a = i * TAU / 14 * 1, r = i % 2 ? 0.13 : 0.075; return part(ball(1, 10, 6), '#4a2f3f', [Math.cos(a) * r, 0.0085, Math.sin(a) * r], [0, -a, 0], [0.0125, 0.0022, 0.0066]); })],
  arcoiris: () => { const C = ['#ff7f8f', '#ffa95e', '#ffd95e', '#7fd49a', '#7fb4f5', '#b093ee'], arc = (a, b) => cut(s => { s.absarc(0, 0, a, 0, Math.PI, false); s.absarc(0, 0, b, Math.PI, 0, true); }), spin = (x, z) => [x * Math.cos(0.78) + z * Math.sin(0.78), -x * Math.sin(0.78) + z * Math.cos(0.78)]; const [dx, dz] = spin(0, 0.1); return [...C.map((c, i) => mat(arc(0.262 - i * 0.031, 0.232 - i * 0.031), c, 0, 1, 0.78)), ...both(s => [[0.17, 0, 0.05], [0.215, 0.012, 0.042], [0.125, 0.012, 0.04]].map(([x, z, r], i) => { const [a, b] = spin(s * x, z); return part(cyl(r, r, 0.0086 + i * 0.0002, 26), WHITE, [a, 0.0043, b]); }))].map(g => g.translate(dx, 0, dz)); },
  margarida: c => [part(cyl(0.2, 0.2, 0.0046, 40), shade(c, '#5aa86a', 0.35), [0, 0.0023, 0]), ...list(9, i => { const a = i * TAU / 9; return [part(cyl(0.062, 0.062, 0.0058 + (i % 3) * 0.0006, 26), '#ffd9e6', [Math.cos(a) * 0.152, 0.0029, Math.sin(a) * 0.152], [0, -a, 0], [1.24, 1, 0.92]), part(cyl(0.052, 0.052, 0.0074 + (i % 3) * 0.0006, 26), WHITE, [Math.cos(a) * 0.15, 0.0037, Math.sin(a) * 0.15], [0, -a, 0], [1.24, 1, 0.9])]; }).flat(), part(cyl(0.086, 0.086, 0.0098, 34), '#ffb92e', [0, 0.0049, 0]), part(cyl(0.064, 0.064, 0.0112, 30), '#ffd45c', [0, 0.0056, 0])],
  nenhum: () => [],
};
export const rug = (kind, c) => (RUGS[kind] || RUGS.redondo)(c);

// ---------- luz ----------
// base: o que não acende. bulb: forma que brilha, com a cor apagada e a acesa. up: onde fica a luz.
const LAMPS = {
  abajur: () => ({ base: [part(cyl(0.036, 0.042, 0.012, 22), '#ffc83d', [0, 0.006, 0]), part(cyl(0.0052, 0.0052, 0.31, 10), '#ffc83d', [0, 0.16, 0])], bulb: new THREE.CylinderGeometry(0.038, 0.062, 0.078, 26, 1, true).translate(0, 0.325, 0), off: '#cbb9cf', on: '#ffe0a3' }),
  cogumelo: () => { const spot = (a, up, r) => { const q = H - up, x = Math.cos(a) * Math.sin(q), z = Math.sin(a) * Math.sin(q), y = Math.cos(q); return part(ball(r, 12, 8), '#fff6e6', [x * 0.112, 0.17 + y * 0.092, z * 0.112]); }; return { base: [part(cyl(0.05, 0.062, 0.014, 26), '#fff6e6', [0, 0.007, 0]), part(cyl(0.032, 0.046, 0.17, 24), '#fff6e6', [0, 0.092, 0]), spot(0.75, 0.85, 0.02), ...list(5, i => spot(0.2 + i * TAU / 5, 0.3 + (i % 2) * 0.12, 0.017 - (i % 2) * 0.003)), part(ball(0.0045, 8, 6), '#4a2f3f', [0.028, 0.09, 0.02]), part(ball(0.0045, 8, 6), '#4a2f3f', [0.018, 0.09, 0.031])], bulb: new THREE.SphereGeometry(1, 34, 16, 0, TAU, 0, H).scale(0.115, 0.095, 0.115).translate(0, 0.17, 0), off: '#d9525a', on: '#ff7f78' }; },
  lua: () => { const s = new THREE.Shape(), R = 0.082; s.absarc(0, 0, R, 0.95, TAU - 0.95 + 0.0, false); s.absarc(R * 0.62, 0, Math.hypot(R * Math.cos(0.95) - R * 0.62, R * Math.sin(0.95)), -1.62, 1.62, true); return { base: [part(cyl(0.04, 0.048, 0.014, 24), '#8f83d6', [0, 0.007, 0]), part(cyl(0.005, 0.005, 0.18, 10), '#ffc83d', [0, 0.1, 0]), part(new THREE.ExtrudeGeometry(star(0.018), { depth: 0.005, bevelEnabled: false }), '#ffd76b', [0.034, 0.262, 0.022], [0, 0.78, 0])], bulb: new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 26 }).translate(0, 0, -0.007).rotateY(0.78).translate(0, 0.268, 0), off: '#d5cbe6', on: '#fff0b0' }; },
  lava: () => ({ base: [part(cyl(0.03, 0.05, 0.075, 26), '#8f73e0', [0, 0.0375, 0]), part(cyl(0.022, 0.034, 0.045, 24), '#8f73e0', [0, 0.292, 0])], bulb: new THREE.CylinderGeometry(0.032, 0.045, 0.2, 26).translate(0, 0.172, 0), off: '#b9a6e6', on: '#ffb0d0', blobs: true }),
  disco: () => ({ base: [part(cyl(0.04, 0.048, 0.014, 24), '#ff8fb5', [0, 0.007, 0]), part(cyl(0.0052, 0.0052, 0.4, 10), '#e8def2', [-0.03, 0.2, -0.03]), part(cyl(0.0042, 0.0042, 0.046, 8), '#e8def2', [-0.015, 0.4, -0.015], [H, 0.78, 0, 'YXZ']), part(cyl(0.0022, 0.0022, 0.05, 6), '#e8def2', [0, 0.378, 0])], bulb: new THREE.IcosahedronGeometry(0.066, 3).translate(0, 0.3, 0), off: '#b7b3d8', on: '#ffffff', disco: true }),
};
export const lamp = kind => (LAMPS[kind] || LAMPS.abajur)();

// ---------- cores que combinam ----------
// O que ninguém escolheu segue a cor do mundim, ou a da parede nova.
const hsl = c => new THREE.Color(c).getHSL({}), hex = (h, s, l) => `#${new THREE.Color().setHSL((h + 1) % 1, Math.min(1, s), Math.min(1, l)).getHexString()}`;
// Mesma cor, outro lugar da roda: o sofá e o tapete combinam com a parede sem sumir nela.
const turnHue = (c, by, s, l) => { const q = hsl(c); return hex(q.h + by, q.s * s, q.l * l); };
// Parede clarinha não serve de tinta pros móveis: aqui ela ganha corpo.
const punchy = c => { const q = hsl(c); return hex(q.h, Math.max(0.4, q.s * 0.9), Math.min(0.74, Math.max(0.6, q.l))); };
export const palette = (casa, tone) => {
  const own = casa || {}, base = own.parede ? punchy(own.parede) : tone;
  return { base, wall: own.parede || shade(tone, '#fff4e8', 0.42), sofa: own.tecido || turnHue(base, 0.52, 1.25, 0.86), rug: turnHue(base, 0.92, 1.2, 0.92), blanket: own.colcha || turnHue(base, 0.06, 1.2, 0.9) };
};
export const inkOf = wall => shade(wall, WHITE, hsl(wall).l > 0.62 ? 0.62 : 0.32);

// Na foto pequena a parede ganha um tom a mais, pro desenho aparecer.
const deeper = c => { const q = hsl(c); return hex(q.h, q.s, q.l * 0.88); };
// ---------- a fotinho de cada opção ----------
// Um pedaço de parede ou de piso, ou o móvel inteiro. from: de onde a câmera olha.
const PEEK = { papel: [0, 0.84, 0.54], piso: [0.75, 0.95, 1], sofa: [1, 0.55, 0.8], tapete: [0.7, 1.25, 0.7], luz: [0.7, 0.3, 0.7] };
export const sample = (key, value, casa, tone) => {
  const c = palette(casa, tone), from = PEEK[key];
  if (key === 'papel') return { from, bits: [part(box(1, 0.74, 0.03, 0.012), deeper(c.wall), [0, 0.37, -0.0165]), ...paper(value || 'bolinhas', WHITE)].map(g => g.translate(0, -0.37, 0).rotateX(-1)), near: 0.19 };
  if (key === 'piso') return { from, bits: floor(value, c.base), near: 0.62 };
  if (key === 'sofa') return { from, bits: seat(value, c.sofa) };
  if (key === 'tapete') return { from, bits: rug(value, c.rug) };
  const { base, bulb, on, blobs, disco } = lamp(value);
  return { from, bits: [...base, ...(disco ? speckle(bulb) : [part(bulb, shade(on, WHITE, 0.1))]), ...(blobs ? [0, 1, 2].map(i => part(ball(0.017, 12, 8), i % 2 ? '#ff5f9e' : '#ff8a5c', [0.024, 0.12 + i * 0.05, 0.026])) : [])] };
};
// O globo de festa tem um brilho diferente em cada espelhinho.
export const speckle = bulb => { const g = bulb.index ? bulb.toNonIndexed() : bulb, n = g.attributes.position.count, c = new Float32Array(n * 3), q = new THREE.Color(); g.deleteAttribute('uv'); for (let i = 0; i < n; i += 3) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1; q.setHSL(0.6 + a * 0.35, 0.5, 0.72 + b * 0.28); for (let j = 0; j < 3; j++) q.toArray(c, (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return [g]; };
