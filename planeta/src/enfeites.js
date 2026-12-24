// As festas do ano em cima do planeta: luzes na casa, chapéu no morador, coisas no quintal e no ar.
import * as THREE from 'three';
import { clamp01, mix, random } from './receita.js';
import { ball, box, cyl, group, join, paint, part, solid } from './pecas.js';
import { flags, flame, signTexture } from './cantinhos.js';
import { heartShape } from './amizade.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, H = Math.PI / 2, UP = V(0, 1, 0), DARK = '#2a1c2e', CREAM = '#fff6e6';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
const { ConeGeometry, SphereGeometry, TorusGeometry } = THREE;
export const CORNER = [0.31, -0.2];

// ---------- chapéus ----------
const HATS = {
  natal: () => [part(new TorusGeometry(0.037, 0.0115, 10, 24), '#ffffff', [0, 0, 0], [H, 0, 0]), part(new ConeGeometry(0.037, 0.062, 20), '#e23b4e', [0, 0.034, 0]), part(new ConeGeometry(0.017, 0.045, 14), '#e23b4e', [0.017, 0.066, 0], [0, 0, -1.15]), part(ball(0.0135, 12, 9), '#ffffff', [0.04, 0.058, 0])],
  anonovo: () => cone(['#ffc83d', '#fff6e6', '#8f73e0']), carnaval: () => [...[['#37b38a', -0.6], ['#ffc83d', -0.3], ['#ff5d8c', 0], ['#6aa8f0', 0.3], ['#8f73e0', 0.6]].map(([c, a]) => part(ball(1, 12, 8), c, [Math.sin(a) * 0.045, 0.012 + Math.cos(a) * 0.045, -0.006], [0, 0, -a], [0.0125, 0.042, 0.005])), part(new TorusGeometry(0.036, 0.0085, 8, 24), '#ffc83d', [0, 0, 0], [H, 0, 0]), part(ball(0.0085, 10, 8), '#ff5d8c', [0, 0.006, 0.036])],
  pascoa: () => [-1, 1].flatMap(s => [part(ball(1, 14, 10), '#fff1e4', [s * 0.02, 0.045, 0], [0, 0, s * -0.22], [0.0125, 0.046, 0.009]), part(ball(1, 12, 9), '#ffb3c4', [s * 0.0202, 0.045, 0.0065], [0, 0, s * -0.22], [0.0072, 0.034, 0.0045])]).concat(part(new TorusGeometry(0.04, 0.0045, 8, 24, Math.PI), '#ff8fa3', [0, -0.022, 0])),
  junina: () => [part(cyl(0.074, 0.076, 0.006, 28), '#e5bf6b', [0, 0, 0]), part(new SphereGeometry(0.039, 22, 10, 0, TAU, 0, H), '#eccb7d', [0, 0.002, 0], [0, 0, 0], [1, 1.05, 1]), part(cyl(0.0405, 0.0405, 0.012, 24), '#e8604c', [0, 0.009, 0]), ...list(5, i => part(box(0.004, 0.02, 0.004, 0.001), '#d6a94f', [-0.06 + i * 0.006, 0.002, 0.04 - i * 0.004], [0.4 * i, 0, 0.6]))],
  bruxas: () => [part(cyl(0.066, 0.068, 0.005, 28), '#4a3570', [0, 0, 0]), part(new ConeGeometry(0.037, 0.07, 20), '#5a4188', [0, 0.036, 0]), part(new ConeGeometry(0.015, 0.04, 14), '#5a4188', [0.013, 0.077, 0], [0, 0, -0.9]), part(cyl(0.0365, 0.0385, 0.011, 24), '#ff9a3c', [0, 0.008, 0]), part(box(0.015, 0.012, 0.004, 0.001), '#ffd76b', [0, 0.008, 0.038])],
};
const cone = ([a, b, c]) => [part(new ConeGeometry(0.033, 0.075, 20), a, [0, 0.036, 0]), ...list(9, i => { const t = i / 9, r = 0.031 * (1 - t); return part(ball(0.0055, 8, 6), i % 2 ? b : c, [Math.cos(i * 2.4) * r, 0.004 + t * 0.07, Math.sin(i * 2.4) * r]); }), part(ball(0.011, 10, 8), b, [0, 0.076, 0]), part(new TorusGeometry(0.033, 0.0045, 6, 22), b, [0, 0, 0], [H, 0, 0])];
// De lado, pra não esconder o broto.
const TILT = { junina: [0, 0.147, -0.012, -0.12], bruxas: [0.013, 0.15, -0.006, -0.22], pascoa: [0, 0.15, 0.004, 0], carnaval: [0, 0.149, -0.004, 0] };
export const hatFor = (season, mat) => {
  if (!HATS[season]) return null;
  const [x, y, z, roll] = TILT[season] || [0.027, 0.148, 0, -0.5], h = solid(mat, ...HATS[season]());
  h.position.set(x, y, z); h.rotation.z = roll; if (season === 'junina') h.rotation.x = -0.18;
  return h;
};

// ---------- na casa ----------
const LIGHTS = ['#ff5d6c', '#ffd76b', '#5fd38a', '#6ab8ff', '#ff9de0'];
// As duas beiradas do telhado, da ponta ao meio.
const eaves = k => [...list(k, i => { const t = (i + 0.5) / k * 2 - 1; return [t * 0.19, 0.405 - Math.abs(t) * 0.172, 0.186]; }), ...[-1, 1].flatMap(s => list(5, i => [s * 0.198, 0.223, 0.14 - i * 0.075]))];
const strings = (mats, k = 13) => {
  const at = eaves(k), dots = odd => new THREE.Mesh(join(at.filter((_, i) => i % 2 === odd).map((p, i) => part(ball(0.0105, 8, 6), LIGHTS[(i * 2 + odd) % 5], p, [0, 0, 0], [1, 1.25, 1]))), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const a = dots(0), b = dots(1);
  return { o: group(a, b), tick: (t, k) => [a, b].forEach((m, i) => m.material.color.setScalar(mix(0.4, 0.62 + 0.55 * clamp01(0.5 + Math.sin(t * 2.6 + i * Math.PI) * 1.4), k))) };
};
const bunting = (mats, colors) => solid(mats.nook, ...flags([-0.2, 0.232, 0.19], [0.0, 0.412, 0.19], 0.012, 6, colors), ...flags([0.0, 0.412, 0.19], [0.2, 0.232, 0.19], 0.012, 6, colors), ...flags([-0.2, 0.228, 0.18], [-0.2, 0.228, -0.18], 0.014, 7, colors), ...flags([0.2, 0.228, 0.18], [0.2, 0.228, -0.18], 0.014, 7, colors));
const snowRoof = () => [...[-1, 1].map(s => part(box(0.238, 0.02, 0.352, 0.01), '#ffffff', [s * 0.108, 0.337, 0], [0, 0, -s * 0.76])), part(cyl(0.022, 0.022, 0.352, 12), '#ffffff', [0, 0.411, 0], [H, 0, 0]), ...[-1, 1].flatMap(s => list(9, i => part(ball(0.016 + (i * 7 % 3) * 0.003, 8, 6), '#ffffff', [s * 0.192, 0.245, -0.165 + i * 0.041], [0, 0, 0], [1, 0.8, 1.35]))), part(box(0.084, 0.016, 0.084, 0.007), '#ffffff', [0.095, 0.496, -0.06])];
export const wreath = (x, y, z, k = 1) => [part(new TorusGeometry(0.026 * k, 0.0085 * k, 8, 22), '#2f8a56', [x, y, z]), ...list(6, i => part(ball(0.0042 * k, 6, 5), '#ff5d6c', [x + Math.cos(i * TAU / 6) * 0.026 * k, y + Math.sin(i * TAU / 6) * 0.026 * k, z + 0.007 * k])), ...[-1, 1].map(s => part(new ConeGeometry(0.0085 * k, 0.016 * k, 4), '#e23b4e', [x + s * 0.008 * k, y - 0.026 * k, z + 0.008 * k], [0, 0, s * H]))];
const boots = mat => [-1, 1].map(s => { const leg = solid(mat, part(cyl(0.0125, 0.0125, 0.07, 12), '#e23b4e', [0, 0.03, 0]), part(new TorusGeometry(0.0125, 0.0055, 8, 16), '#ffffff', [0, 0.064, 0], [H, 0, 0]), part(cyl(0.0125, 0.012, 0.024, 12), DARK, [0, 0.08, 0]), part(ball(0.0125, 10, 8), DARK, [0, 0.092, 0.009], [0, 0, 0], [1, 0.8, 1.7])); leg.position.set(0.095 + s * 0.0145, 0.485, -0.06); return leg; });
export const present = (x, z, s, c, r, yaw) => { const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z); return [part(box(s, s * 0.8, s, 0.004), c, [0, s * 0.4, 0]), part(box(s * 1.03, s * 0.82, s * 0.2, 0.002), r, [0, s * 0.41, 0]), part(box(s * 0.2, s * 0.82, s * 1.03, 0.002), r, [0, s * 0.41, 0]), ...[-1, 1].map(q => part(ball(s * 0.17, 8, 6), r, [q * s * 0.15, s * 0.88, 0], [0, 0, q * 0.5], [1.3, 0.7, 0.8]))].map(g => g.applyMatrix4(m)); };

// ---------- no quintal ----------
export const YARD = {
  natal(mats) {
    const g = new THREE.Group(), k = 1.25, tiers = [[0.098, 0.13, 0.115], [0.079, 0.115, 0.185], [0.056, 0.1, 0.25]];
    g.add(solid(mats.nook, part(cyl(0.013, 0.016, 0.06, 10), '#8a6242', [0, 0.025, 0]), ...tiers.map(([r, h, y], i) => part(new ConeGeometry(r, h, 18), ['#2a7d52', '#2f8a5a', '#359763'][i], [0, y, 0])), ...tiers.flatMap(([r, h, y], j) => list(7 - j, i => { const a = i * TAU / (7 - j) + j; return part(ball(0.0135, 8, 6), '#ffffff', [Math.cos(a) * r * 0.93, y - h / 2 + 0.006, Math.sin(a) * r * 0.93], [0, 0, 0], [1.25, 0.6, 1.25]); })), ...present(0.085, 0.075, 0.05, '#ff8fa3', CREAM, 0.4), ...present(-0.06, 0.1, 0.04, '#6aa8f0', '#ffd76b', -0.3), ...present(0.02, 0.115, 0.034, '#8f73e0', '#ffffff', 0.9)));
    const dots = odd => new THREE.Mesh(join(list(17, i => { const t = i / 17, a = i * 2.4 + odd * 1.2, y = 0.075 + t * 0.19, [r, h, c] = tiers[Math.min(2, Math.floor((y - 0.05) / 0.075))]; const q = r * clamp01((c + h / 2 - y) / h) + 0.004; return part(ball(0.0078, 8, 6), LIGHTS[(i * 2 + odd) % 5], [Math.cos(a) * q, y, Math.sin(a) * q]); })), new THREE.MeshBasicMaterial({ vertexColors: true }));
    const a = dots(0), b = dots(1), star = new THREE.Mesh(starShape(0.026), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); star.position.y = 0.318;
    g.add(a, b, star); g.scale.setScalar(k);
    return { o: g, spot: 0.46, tick: (t, f) => { star.rotation.y = t * 0.8; [a, b].forEach((m, i) => m.material.color.setScalar(mix(0.4, 0.6 + 0.6 * clamp01(0.5 + Math.sin(t * 2.1 + i * Math.PI) * 1.4), f))); star.material.color.set('#ffe27a').multiplyScalar(mix(0.5, 1.1, f)); } };
  },
  junina(mats) {
    const g = new THREE.Group(), logs = list(7, i => { const a = i * TAU / 7; return part(cyl(0.0095, 0.0115, 0.105, 8), i % 2 ? '#8a5a34' : '#a06c40', [Math.cos(a) * 0.026, 0.042, Math.sin(a) * 0.026], [Math.sin(a) * -0.42, 0, Math.cos(a) * 0.42]); });
    g.add(solid(mats.nook, ...logs, ...list(9, i => { const a = i * TAU / 9; return part(ball(0.0145, 8, 6), i % 2 ? '#b8a99a' : '#a29384', [Math.cos(a) * 0.066, 0.006, Math.sin(a) * 0.066], [0, a, 0], [1, 0.7, 1.2]); })));
    const f = flame({ glow: parts => new THREE.Mesh(join(parts.flat(Infinity)), mats.lit) }, [0, 0.045, 0], 2.1); g.add(f.o); g.scale.setScalar(1.35);
    return { o: g, spot: 0.32, tick: t => f.tick(t) };
  },
  pascoa(mats) {
    const g = new THREE.Group();
    g.add(solid(mats.nook, part(cyl(0.066, 0.05, 0.052, 22), '#c98f4e', [0, 0.026, 0]), part(new TorusGeometry(0.066, 0.0075, 8, 26), '#b0713f', [0, 0.052, 0], [H, 0, 0]), part(new TorusGeometry(0.062, 0.0058, 8, 24, Math.PI), '#b0713f', [0, 0.054, 0]), ...list(6, i => { const a = i * TAU / 6; return egg([Math.cos(a) * 0.034, 0.066, Math.sin(a) * 0.034], i, 0.95); }).flat(), ...egg([0, 0.078, 0], 6, 1.05))); g.scale.setScalar(1.3);
    return { o: g, spot: 0.3, tick() {} };
  },
  bruxas(mats) { return { o: pumpkins(mats, [[0, 0, 1.25], [0.105, 0.035, 0.8], [-0.085, 0.06, 0.65]]), spot: 0.3, tick() {} }; },
};
const starShape = r => { const s = new THREE.Shape(list(10, i => { const a = i * TAU / 10 + H, q = i % 2 ? r * 0.48 : r; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); })); return new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.1, bevelThickness: r * 0.1, bevelSegments: 1 }).translate(0, 0, -r * 0.15); };
const EGGS = [['#ff9db4', '#fff6e6'], ['#8fd0f0', '#ffe27a'], ['#ffd257', '#ff8a6b'], ['#b9a2ff', '#fff6e6'], ['#8fdcae', '#ff9db4'], ['#ffb27a', '#fff6e6']];
const egg = ([x, y, z], i, k = 1) => { const [a, b] = EGGS[i % 6]; return [part(ball(0.02 * k, 14, 10), a, [x, y, z], [0, 0, 0], [1, 1.3, 1]), part(new TorusGeometry(0.0196 * k, 0.0028 * k, 6, 20), b, [x, y, z], [H, 0, 0]), ...list(4, j => part(ball(0.0036 * k, 6, 5), b, [x + Math.cos(j * H + i) * 0.0165 * k, y + 0.0135 * k, z + Math.sin(j * H + i) * 0.0165 * k]))]; };
const pumpkins = (mats, spots) => {
  const g = new THREE.Group(), one = (x, z, k) => [...list(8, i => { const a = i * TAU / 8; return part(ball(0.034 * k, 10, 8), i % 2 ? '#ff9a3c' : '#f5872c', [x + Math.cos(a) * 0.021 * k, 0.032 * k, z + Math.sin(a) * 0.021 * k], [0, -a, 0], [0.8, 0.92, 0.75]); }), part(cyl(0.006 * k, 0.009 * k, 0.022 * k, 8), '#5f8a3a', [x, 0.07 * k, z], [0, 0, 0.25])];
  const smile = (x, z, k) => { const f = z + 0.0455 * k; return [...[-1, 1].map(s => part(new ConeGeometry(0.0085 * k, 0.013 * k, 3), '#ffe27a', [x + s * 0.0135 * k, 0.04 * k, f], [0, 0, 0], [1, 1, 0.45])), part(new TorusGeometry(0.0145 * k, 0.0036 * k, 6, 12, Math.PI), '#ffe27a', [x, 0.03 * k, f - 0.001], [0, 0, Math.PI])]; };
  g.add(solid(mats.nook, ...spots.flatMap(s => one(...s)))); g.add(new THREE.Mesh(join(spots.flatMap(s => smile(...s))), mats.lit)); g.scale.setScalar(1.25);
  return g;
};

// ---------- no ar ----------
// Cai devagar, em volta do planeta inteiro. Sobe, se rise for negativo.
const shower = (geo, material, colors, k, rnd, { from = 1.62, to = 1.05, speed = 0.07, sway = 0.05, spin = 1, home = false } = {}) => {
  const m = new THREE.InstancedMesh(geo, material, k), c = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), s = V(1, 1, 1);
  m.frustumCulled = false;
  const bits = list(k, i => { m.setColorAt(i, c.set(colors[i % colors.length])); const y = home ? mix(0.8, 1, rnd()) : mix(-0.5, 1, rnd()), a = rnd() * TAU, r = Math.sqrt(1 - y * y); return { d: V(Math.cos(a) * r, y, Math.sin(a) * r), at: rnd(), v: mix(0.7, 1.3, rnd()), w: rnd() * TAU, s: mix(0.7, 1.35, rnd()) }; });
  return { o: m, tick: t => { bits.forEach((b, i) => { const u = (b.at + t * speed * b.v) % 1; p.copy(b.d); p.x += Math.sin(t * 0.8 + b.w) * sway; p.z += Math.cos(t * 0.7 + b.w) * sway; p.normalize(); q.setFromUnitVectors(UP, p); if (spin) q.multiply(new THREE.Quaternion().setFromEuler(e.set(t * spin * b.v + b.w, b.w, t * spin * 0.7))); p.multiplyScalar(mix(from, to, u)); m.setMatrixAt(i, M.compose(p, q, s.setScalar(b.s * Math.min(1, u * 8, (1 - u) * 8) + 1e-4))); }); m.instanceMatrix.needsUpdate = true; } };
};
const fireworks = rnd => {
  const k = 30, sets = [['#ffd76b', '#ff8fa3'], ['#9fd8ff', '#ffffff'], ['#c9a2ff', '#ffd1dc'], ['#a7f0c0', '#ffe9a8']], M = new THREE.Matrix4(), p = V(0, 0, 0), c = new THREE.Color();
  const shots = list(3, i => { const m = new THREE.InstancedMesh(ball(0.012, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), k); m.frustumCulled = false; return { m, off: i / 3, lap: -1, at: V(0, 0, 0), rays: list(k, () => V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(mix(0.8, 1.1, rnd()))) }; });
  return { o: group(...shots.map(s => s.m)), tick: t => shots.forEach((s, n) => {
    const x = t / 3.4 + s.off, lap = Math.floor(x), u = x - lap;
    if (lap !== s.lap) { s.lap = lap; const a = lap * 2.4 + n * 2.1; s.at.set(Math.sin(a) * 0.62, 1.5 + Math.sin(lap * 1.7 + n) * 0.1, -0.35 + Math.cos(a) * 0.3); const [e, f] = sets[(lap + n) % 4]; for (let i = 0; i < k; i++) s.m.setColorAt(i, c.set(i % 2 ? e : f)); s.m.instanceColor.needsUpdate = true; }
    // Sobe como um risquinho e abre.
    for (let i = 0; i < k; i++) {
      if (u < 0.22) p.copy(s.at).multiplyScalar(mix(0.72, 1, 1 - (1 - u / 0.22) ** 2)).addScaledVector(UP, -i * 0.004); else { const v = (u - 0.22) / 0.78; p.copy(s.at).addScaledVector(s.rays[i], 0.34 * (1 - (1 - v) ** 3)); p.y -= v * v * 0.14; }
      const z = u < 0.22 ? (i < 8 ? 0.7 : 0) : (1 - (u - 0.22) / 0.78) ** 0.7 * 1.15; s.m.setMatrixAt(i, M.makeScale(z + 1e-4, z + 1e-4, z + 1e-4).setPosition(p));
    }
    s.m.instanceMatrix.needsUpdate = true;
  }) };
};
const CONFETTI = ['#ff5d8c', '#ffc83d', '#37b38a', '#6aa8f0', '#8f73e0', '#ffffff'];
const scrap = () => new THREE.BoxGeometry(0.018, 0.0025, 0.011);

// ---------- a semana da festa ----------
// Chega uma caixa por dia: uma quando faltam sete dias, sete na véspera e na festa. No lugar do bolo, uma plaquinha conta.
export const PILE = [0.2, 0.345];
const BOXES = [[-0.045, 0, 0.056, '#ff8fa3', CREAM, 0.3], [0.03, -0.03, 0.05, '#6aa8f0', '#ffd76b', -0.35], [0.008, 0.045, 0.046, '#8f73e0', '#ffffff', 0.8], [0.078, 0.012, 0.044, '#37b38a', '#ffd1dc', 0.15], [-0.02, -0.062, 0.042, '#ffc83d', '#e8604c', 0.6], [-0.044, 0, 0.036, '#ffd76b', '#8f73e0', -0.2, 0.05], [0.03, -0.029, 0.034, '#ff9db4', '#37b38a', 0.7, 0.045]];
export const createParty = ({ soon, recipe, near, height, stand, cake, still }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, root = new THREE.Group(), dir = near(...PILE), live = [];
  const set = (o, d, yaw) => { o.position.copy(d).multiplyScalar(1 + height(d) - 0.003); o.quaternion.copy(stand(d, yaw)); root.add(o); return o; };
  const pile = set(group(solid(mats.nook, ...BOXES.slice(0, Math.min(7, 8 - soon)).flatMap(([x, z, s, c, r, yaw, y = 0]) => present(x, z, s, c, r, yaw).map(g => g.translate(0, y, 0))))), dir, 0);
  const spots = { festa: [pile, 0.17] };
  if (soon) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1125), new THREE.MeshStandardMaterial({ map: signTexture(soon === 1 ? 'É amanhã!' : `Faltam ${soon} dias`), roughness: 0.8 }));
    face.position.set(0, 0.13, 0.0085); face.rotation.x = -0.12;
    const sign = set(group(solid(mats.nook, part(box(0.018, 0.1, 0.014, 0.004), '#8a6242', [0, 0.045, -0.006]), part(box(0.216, 0.128, 0.015, 0.007), '#b98352', [0, 0.13, 0], [-0.12, 0, 0]), ...flags([-0.115, 0.215, 0.004], [0.115, 0.215, 0.004], 0.018, 6), ...[-1, 1].map(s => part(cyl(0.004, 0.004, 0.22, 8), '#fff6e6', [s * 0.115, 0.105, 0.002])), ...[-1, 1].map(s => part(ball(0.009, 8, 6), s < 0 ? '#ff5d8c' : '#ffc83d', [s * 0.115, 0.22, 0.002]))), face), near(0.03, 0.36), 0);
    sign.scale.setScalar(0.92);
    spots.contagem = [sign, 0.25];
  } else {
    spots.bolo = [cake, 0.24];
    const rain = shower(scrap(), new THREE.MeshStandardMaterial({ roughness: 0.8 }), CONFETTI, 90, random(recipe.seed + 99), { speed: 0.06, spin: 2 });
    root.add(rain.o); live.push(rain); rain.tick(2.3);
  }
  return { root, own: [root], mats, dir, spots, update(dt, t) { if (!still) for (const l of live) l.tick(t); } };
};

export const createFest = ({ season, recipe, near, height, stand, house, still }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, plain = new THREE.MeshStandardMaterial({ roughness: 0.8 }), root = new THREE.Group(), own = [root], live = [], rnd = random(recipe.seed + 512), dir = near(...CORNER);
  const onHouse = o => { house.add(o); own.push(o); }, add = l => { root.add(l.o); live.push(l); };
  const spots = {};
  if (YARD[season]) { const y = YARD[season](mats); y.o.position.copy(dir).multiplyScalar(1 + height(dir) - 0.003); y.o.quaternion.copy(stand(dir, 0.35)); add(y); spots.enfeite = [y.o, y.spot]; }
  if (season === 'natal') {
    const legs = boots(mats.nook), s = strings(mats); live.push(s); onHouse(s.o);
    onHouse(solid(mats.nook, ...snowRoof(), ...wreath(-0.055, 0.112, 0.152))); legs.forEach(onHouse);
    live.push({ tick: t => legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.22; }) });
    add(shower(ball(0.0085, 7, 5), plain, ['#ffffff'], 130, rnd, { spin: 0, speed: 0.055 }));
  }
  if (season === 'anonovo') { const s = strings(mats); live.push(s); onHouse(s.o); add(fireworks(rnd)); add(shower(scrap(), plain, ['#ffd76b', '#fff3d0', '#f5c04a', '#ffffff'], 60, rnd, { speed: 0.06 })); }
  if (season === 'carnaval') { onHouse(bunting(mats, ['#ff5d8c', '#ffc83d', '#37b38a', '#6aa8f0', '#8f73e0'])); add(shower(scrap(), plain, CONFETTI, 130, rnd, { speed: 0.08, spin: 2 })); }
  if (season === 'junina') onHouse(bunting(mats, ['#e8604c', '#ffc83d', '#6aa8f0', '#37b38a', '#ff8fa3']));
  if (season === 'pascoa') root.add(solid(mats.nook, ...[[0.33, 0.28], [-0.3, 0.33], [0.12, 0.42], [-0.44, 0.1], [0.46, 0.06], [-0.1, 0.44]].flatMap(([x, z], i) => { const d = near(x, z), p = d.clone().multiplyScalar(1 + height(d) + 0.024); return egg(p.toArray(), i, 1.15); })));
  if (season === 'amigo') add(shower(heartShape(0.017), new THREE.MeshBasicMaterial(), ['#ff6f8f', '#ffb3c4', '#ffd76b', '#ffffff'], 26, rnd, { from: 1.12, to: 1.85, speed: 0.1, spin: 0, home: true }));
  const out = { root, own, mats, dir, spots, update(dt, t, fresh) { if (!still) for (const l of live) l.tick(t, fresh); } };
  for (const l of live) l.tick(2.3, 1);
  return out;
};
