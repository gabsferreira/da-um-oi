// O que a amizade constrói: a árvore das conversas, o bichinho, o varal, a torre, o balão e o anel de flores.
// Cada degrau só soma. Quando a saudade aperta tudo fica apagadinho, mas nada some.
import * as THREE from 'three';
import { clamp01, mix, random, smooth } from './receita.js';
import { ball, box, cyl, group, join, paint, part, solid } from './pecas.js';
import { bulbs, rope } from './cantinhos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0), DARK = '#2a1c2e', CREAM = '#fff6e6';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
export const TREE = [-0.35, -0.1], MAX_LIGHTS = 24;

// ---------- bichinhos ----------
const both = f => [-1, 1].flatMap(f);
const eyes = (x, y, z, r = 0.0052) => both(s => [part(ball(r, 10, 8), DARK, [s * x, y, z], [0, 0, 0], [0.9, 1.2, 0.6]), part(ball(r * 0.36, 6, 5), '#ffffff', [s * x + r * 0.3, y + r * 0.5, z + r * 0.5])]);
const blush = (x, y, z) => both(s => [part(ball(0.006, 8, 6), '#ff9fb0', [s * x, y, z], [0, s * 0.6, 0], [1, 0.6, 0.4])]);
const paws = (c, x = 0.018, z = 0.02) => both(s => [part(ball(0.011, 10, 8), c, [s * x, 0.007, z], [0, 0, 0], [1, 0.65, 1.3])]);
export const PETS = {
  coelho: () => { const c = '#fff1e4'; return [part(ball(0.034, 18, 13), c, [0, 0.032, -0.008], [0, 0, 0], [0.95, 0.95, 1.1]), part(ball(0.029, 18, 13), c, [0, 0.074, 0.012]), ...both(s => [part(ball(1, 12, 9), c, [s * 0.013, 0.118, 0.002], [-0.12, 0, s * -0.16], [0.0085, 0.031, 0.006]), part(ball(1, 10, 8), '#ffb3c4', [s * 0.0132, 0.118, 0.0065], [-0.12, 0, s * -0.16], [0.005, 0.023, 0.003])]), part(ball(0.0145, 10, 8), '#ffffff', [0, 0.034, -0.046]), ...eyes(0.0125, 0.078, 0.038), part(ball(0.0035, 8, 6), '#ff8fa3', [0, 0.071, 0.0405]), ...blush(0.0205, 0.069, 0.033), ...paws(c)]; },
  pintinho: () => { const c = '#ffdc5e'; return [part(ball(0.036, 18, 13), c, [0, 0.038, -0.002], [0, 0, 0], [1, 0.95, 1.05]), part(ball(0.027, 18, 13), c, [0, 0.076, 0.012]), part(new THREE.ConeGeometry(0.0085, 0.016, 10), '#ff9a3c', [0, 0.073, 0.044], [Math.PI / 2, 0, 0], [1.2, 1, 0.8]), ...both(s => [part(ball(1, 10, 8), '#ffcf3f', [s * 0.034, 0.04, -0.004], [0, 0, s * 0.3], [0.009, 0.018, 0.02]), part(ball(0.009, 8, 6), '#ff9a3c', [s * 0.013, 0.004, 0.012], [0, 0, 0], [1, 0.4, 1.5])]), ...list(3, i => part(ball(0.0055, 8, 6), '#ffcf3f', [(i - 1) * 0.006, 0.104 + (i % 2) * 0.004, 0.008], [0, 0, (1 - i) * 0.5], [0.6, 1.7, 0.6])), ...eyes(0.0125, 0.081, 0.034), ...blush(0.0195, 0.072, 0.03)]; },
  raposa: () => { const c = '#f08a45'; return [part(ball(0.032, 18, 13), c, [0, 0.034, -0.008], [0, 0, 0], [0.92, 1, 1.1]), part(ball(0.022, 14, 10), CREAM, [0, 0.032, 0.012]), part(ball(0.03, 18, 13), c, [0, 0.076, 0.01], [0, 0, 0], [1.08, 0.92, 0.95]), part(ball(0.016, 12, 9), CREAM, [0, 0.067, 0.031], [0, 0, 0], [1.25, 0.75, 0.85]), part(ball(0.0045, 8, 6), DARK, [0, 0.072, 0.045]), ...both(s => [part(new THREE.ConeGeometry(0.013, 0.027, 4), c, [s * 0.0195, 0.106, 0.004], [0, 0.6, -s * 0.25]), part(new THREE.ConeGeometry(0.007, 0.016, 4), DARK, [s * 0.021, 0.116, 0.004], [0, 0.6, -s * 0.25])]), part(ball(1, 14, 10), c, [0.012, 0.036, -0.055], [-0.7, 0.2, 0], [0.018, 0.018, 0.036]), part(ball(0.013, 10, 8), CREAM, [0.018, 0.058, -0.08]), ...eyes(0.0135, 0.08, 0.0365), ...blush(0.0235, 0.071, 0.031), ...paws('#7a3d24')]; },
  tartaruga: () => { const c = '#9bcf78', shell = '#3f8f6a'; return [part(new THREE.SphereGeometry(0.046, 20, 10, 0, TAU, 0, Math.PI / 2), shell, [0, 0.016, -0.006], [0, 0, 0], [1, 0.92, 1.12]), part(new THREE.TorusGeometry(0.044, 0.007, 8, 24), '#e7d9a0', [0, 0.018, -0.006], [Math.PI / 2, 0, 0], [1, 1.12, 1]), ...list(6, i => { const a = i * TAU / 6; return part(ball(0.0105, 8, 6), '#62b58b', [Math.cos(a) * 0.026, 0.047, Math.sin(a) * 0.029 - 0.006], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6], [1, 0.35, 1]); }), part(ball(0.0125, 8, 6), '#62b58b', [0, 0.0575, -0.006], [0, 0, 0], [1, 0.3, 1]), part(ball(0.0225, 16, 12), c, [0, 0.043, 0.052]), ...both(s => [part(ball(0.0125, 10, 8), c, [s * 0.034, 0.009, 0.026], [0, 0, 0], [1, 0.7, 1.2]), part(ball(0.0115, 10, 8), c, [s * 0.032, 0.008, -0.036], [0, 0, 0], [1, 0.7, 1.2])]), ...eyes(0.0105, 0.048, 0.0705), ...blush(0.0165, 0.04, 0.0675)]; },
  urso: () => { const c = '#a8704a'; return [part(ball(0.036, 18, 13), c, [0, 0.036, -0.006], [0, 0, 0], [0.98, 1, 0.95]), part(ball(0.022, 14, 10), '#e6c39a', [0, 0.034, 0.0145]), part(ball(0.032, 18, 13), c, [0, 0.084, 0.006]), ...both(s => [part(ball(0.0125, 12, 9), c, [s * 0.0235, 0.109, 0.002], [0, 0, 0], [1, 1, 0.6]), part(ball(0.0075, 8, 6), '#e6c39a', [s * 0.0235, 0.109, 0.0068], [0, 0, 0], [1, 1, 0.5]), part(ball(0.0115, 10, 8), c, [s * 0.034, 0.046, 0.008], [0, 0, s * 0.5], [0.8, 1.5, 0.9])]), part(ball(0.014, 12, 9), '#e6c39a', [0, 0.076, 0.032], [0, 0, 0], [1.1, 0.8, 0.8]), part(ball(0.0045, 8, 6), DARK, [0, 0.081, 0.043]), ...eyes(0.0135, 0.09, 0.0345), ...blush(0.0235, 0.08, 0.0295), ...paws(c)]; },
  sapo: () => { const c = '#6cc06b'; return [part(ball(0.038, 18, 13), c, [0, 0.03, -0.002], [0, 0, 0], [1.08, 0.86, 1]), part(ball(0.027, 14, 10), '#dff0b8', [0, 0.025, 0.0165], [0, 0, 0], [1.05, 0.85, 0.85]), part(ball(0.031, 18, 13), c, [0, 0.06, 0.01], [0, 0, 0], [1.2, 0.78, 0.95]), ...both(s => [part(ball(0.0125, 12, 9), c, [s * 0.0205, 0.084, 0.012]), part(ball(0.0092, 10, 8), '#ffffff', [s * 0.021, 0.086, 0.0185]), part(ball(0.0055, 10, 8), DARK, [s * 0.0205, 0.0865, 0.0252]), part(ball(0.0145, 10, 8), c, [s * 0.036, 0.013, -0.006], [0, 0, 0], [0.9, 0.9, 1.4]), part(ball(0.0095, 8, 6), c, [s * 0.024, 0.005, 0.03], [0, 0, 0], [1.2, 0.5, 1.4])]), part(new THREE.TorusGeometry(0.013, 0.0018, 6, 16, Math.PI), DARK, [0, 0.0625, 0.0385], [0.1, 0, Math.PI]), ...blush(0.0275, 0.058, 0.034)]; },
};

const createPet = ({ kind, mat, height, blocks, still, rnd }) => {
  const body = solid(mat, ...PETS[kind]()), heart = new THREE.Mesh(heartShape(), new THREE.MeshBasicMaterial({ color: '#ff6f8f' })), root = group(body, heart);
  heart.visible = false; root.scale.setScalar(1.45);
  const dir = V(0, 1, 0), ahead = V(0, 0, 1), to = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), basis = new THREE.Matrix4();
  let moving = false, phase = rnd() * 6, joy = 0, y = 0, set = false, side = rnd() < 0.5 ? 1 : -1, idle = 0;
  const flat = v => v.addScaledVector(dir, -v.dot(dir)).normalize();
  const free = () => { for (const [at, r] of blocks) { const d = Math.acos(Math.max(-1, Math.min(1, dir.dot(at)))), min = r * 0.86; if (d < min) { flat(a.copy(dir).sub(at)); dir.addScaledVector(a, min - d).normalize(); } } };
  return {
    root, dir,
    pet() { joy = 2.4; },
    update(dt, t, { friend, eye, low, asleep }) {
      // Anda do lado do morador; quando ele está triste, fica coladinho.
      a.crossVectors(friend.dir, friend.ahead).normalize();
      const d = low ? 0.125 : asleep ? 0.13 : 0.165;
      to.copy(friend.dir).multiplyScalar(Math.cos(d)).addScaledVector(a, side * Math.sin(d) * 0.94).addScaledVector(friend.ahead, Math.sin(d) * 0.34).normalize();
      const left = Math.acos(Math.max(-1, Math.min(1, dir.dot(to))));
      if (!set || still) { dir.copy(to); free(); set = true; ahead.copy(eye); }
      else if (left > (joy ? 0.24 : moving ? 0.03 : 0.1)) {
        moving = true; flat(b.copy(to)); ahead.lerp(b, Math.min(1, dt * 8)); flat(ahead);
        dir.addScaledVector(ahead, Math.min(left, (0.13 + left * 1.5) * dt)).normalize(); free(); phase += dt * 10;
      } else { if (moving) idle = 0; moving = false; idle += dt; ahead.lerp(flat(a.copy(eye)), Math.min(1, dt * 4)); }
      flat(ahead); joy = Math.max(0, joy - dt);
      const up = still ? 0 : joy ? Math.abs(Math.sin(t * 8)) * 0.045 : moving ? Math.abs(Math.sin(phase)) * 0.026 : idle % 7 < 0.5 ? Math.sin(idle % 7 / 0.5 * Math.PI) * 0.016 : 0;
      y += (up - y) * Math.min(1, dt * 18);
      const h = height(dir), nap = asleep && !joy && !moving, breath = still ? 0 : Math.sin(t * (nap ? 1.3 : 2.6)) * 0.018;
      body.position.y = y + (h < 0.004 ? -0.012 : 0);
      body.scale.set(1 - y * 2 + (nap ? 0.07 : 0), (nap ? 0.8 : low ? 0.93 : 1) + y * 3 + breath, 1 - y * 2 + (nap ? 0.07 : 0));
      body.rotation.set(low && !joy ? 0.16 : 0, 0, joy ? Math.sin(t * 8) * 0.16 : 0);
      root.position.copy(dir).multiplyScalar(1 + Math.max(0, h) - 0.002);
      a.crossVectors(dir, ahead).normalize(); root.quaternion.setFromRotationMatrix(basis.makeBasis(a, dir, b.crossVectors(a, dir)));
      const u = 1 - joy / 2.4; heart.visible = joy > 0;
      if (joy) { heart.position.set(0, 0.135 + u * 0.05, 0); heart.scale.setScalar(Math.sin(clamp01(u * 1.02) * Math.PI) * 1.1 + 1e-3); heart.rotation.y = Math.sin(t * 3) * 0.5; }
    },
  };
};
export const heartShape = (r = 0.019) => { const s = new THREE.Shape(); s.moveTo(0, -r * 1.05); s.bezierCurveTo(-r * 1.9, r * 0.1, -r * 0.9, r * 1.35, 0, r * 0.5); s.bezierCurveTo(r * 0.9, r * 1.35, r * 1.9, r * 0.1, 0, -r * 1.05); return new THREE.ExtrudeGeometry(s, { depth: r * 0.35, bevelEnabled: true, bevelSize: r * 0.14, bevelThickness: r * 0.14, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -r * 0.17); };

// ---------- árvore das conversas: um ipê com uma luzinha pra cada dia de papo ----------
const createTree = (mats, days) => {
  const k = mix(0.62, 1.12, Math.sqrt(clamp01((days - 1) / (MAX_LIGHTS - 1)))), g = new THREE.Group(), top = new THREE.Group();
  const limb = (a, b, r0, r1) => { const from = V(...a), way = V(...b).sub(from), long = way.length(), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.normalize())); return part(cyl(r1, r0, long, 10), '#7a5238', from.addScaledVector(way, long / 2).toArray(), [q.x, q.y, q.z]); };
  g.add(solid(mats.nook, limb([0, -0.01, 0], [0.012, 0.09, 0], 0.03, 0.02), limb([0.012, 0.085, 0], [-0.004, 0.2, 0], 0.021, 0.014), limb([0.006, 0.12, 0], [0.085, 0.21, 0.02], 0.013, 0.007), limb([0.008, 0.11, 0], [-0.08, 0.2, 0.02], 0.013, 0.007), limb([0, 0.15, 0], [0.01, 0.22, -0.07], 0.011, 0.006),
    ...list(5, i => { const a = i * TAU / 5 + 0.4; return part(ball(0.017, 8, 6), '#7a5238', [Math.cos(a) * 0.025, 0, Math.sin(a) * 0.025], [0, 0, 0], [1.3, 0.6, 1]); }),
    ...list(16, i => { const a = i * 2.4, d = 0.05 + (i % 6) * 0.021; return part(ball(0.0085, 6, 4), i % 2 ? '#ffd54f' : '#ffc12e', [Math.cos(a) * d, 0.003 - d * d * 0.42, Math.sin(a) * d], [0, a, 0], [1.2, 0.3, 0.8]); })));
  const puffs = [[0, 0.265, 0, 0.088], [0.088, 0.232, 0.018, 0.062], [-0.086, 0.228, 0.02, 0.064], [0.03, 0.235, -0.072, 0.062], [-0.03, 0.225, 0.07, 0.06], [0.045, 0.3, 0.03, 0.054], [-0.05, 0.295, -0.01, 0.056], [0.052, 0.215, 0.066, 0.046]];
  top.add(solid(mats.nook, ...puffs.map(([x, y, z, r], i) => part(new THREE.IcosahedronGeometry(r, 3), ['#ffc62f', '#ffd24a', '#ffba24'][i % 3], [x, y, z])),
    ...list(40, i => { const [x, y, z, r] = puffs[i % puffs.length], a = i * 2.4, e = Math.sin(i * 1.7) * 0.8, q = Math.cos(e); return part(ball(0.012, 6, 5), i % 3 ? '#ffe07a' : '#fff0b0', [x + Math.cos(a) * q * r * 0.97, y + Math.sin(e) * r * 0.97, z + Math.sin(a) * q * r * 0.97]); })));
  // As luzinhas penduradas, uma cor de cada vez.
  const n = Math.min(days, MAX_LIGHTS), lamp = join([part(ball(0.0125, 10, 8), '#ffffff', [0, -0.03, 0], [0, 0, 0], [1, 1.2, 1]), part(cyl(0.0012, 0.0012, 0.026, 4), '#fff3d0', [0, -0.008, 0])]);
  const lights = new THREE.InstancedMesh(lamp, mats.lit, n), o = new THREE.Object3D(), tint = new THREE.Color();
  lights.frustumCulled = false;
  const spots = list(MAX_LIGHTS, i => { const a = i * 2.39996 + 1.1, low = i % 3; return [Math.cos(a) * [0.125, 0.095, 0.142][low], [0.2, 0.178, 0.232][low], Math.sin(a) * [0.118, 0.09, 0.128][low] + 0.008]; });
  const hang = (t, fresh) => { for (let i = 0; i < n; i++) { o.position.set(...spots[i]); o.rotation.set(Math.sin(t * 1.1 + i) * 0.13, 0, Math.cos(t * 0.9 + i * 2) * 0.13); const pop = i === n - 1 ? 1 + fresh * Math.sin(fresh * Math.PI * 3) * 0.9 : 1; o.scale.setScalar(pop / k ** 0.5); o.updateMatrix(); lights.setMatrixAt(i, o.matrix); } lights.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) lights.setColorAt(i, tint.set(['#ff9db4', '#fff3d0', '#a9d8ff', '#ffc4f0', '#c9f2d0'][i % 5]));
  hang(1, 0); top.add(lights); g.add(top);
  return Object.assign(g, { size: k, lights, hang, top });
};

// ---------- o resto que chega ----------
const createTower = (mats, tone) => {
  const stone = '#fff6e6', roof = '#0d5c44', g = new THREE.Group();
  const flag = solid(mats.nook, part(box(0.055, 0.032, 0.003, 0.001), '#ff8fa3', [0.03, 0, 0]));
  flag.position.set(0, 0.66, 0);
  g.add(solid(mats.nook, part(cyl(0.062, 0.068, 0.42, 22), stone, [0, 0.21, 0]), part(cyl(0.078, 0.07, 0.03, 22), '#d9798a', [0, 0.405, 0]), part(cyl(0.066, 0.066, 0.075, 22), stone, [0, 0.45, 0]), part(new THREE.ConeGeometry(0.096, 0.135, 22), roof, [0, 0.55, 0]), part(cyl(0.0028, 0.0028, 0.075, 6), CREAM, [0, 0.645, 0]), part(ball(0.0065, 8, 6), '#ffc83d', [0, 0.685, 0]),
    ...list(8, i => { const a = i * TAU / 8; return part(cyl(0.004, 0.004, 0.026, 6), stone, [Math.cos(a) * 0.076, 0.432, Math.sin(a) * 0.076]); }), part(new THREE.TorusGeometry(0.076, 0.0036, 6, 28), stone, [0, 0.445, 0], [Math.PI / 2, 0, 0]), part(box(0.05, 0.018, 0.02, 0.005), tone, [0, 0.198, 0.066]), part(ball(0.0095, 8, 6), '#ff8fa3', [-0.013, 0.214, 0.07]), part(ball(0.0095, 8, 6), '#ffc83d', [0.004, 0.215, 0.071]), part(ball(0.009, 8, 6), '#ff8fa3', [0.018, 0.213, 0.07])), flag);
  const lit = new THREE.Mesh(join([part(cyl(0.021, 0.021, 0.01, 18), '#ffe49a', [0, 0.245, 0.0625], [Math.PI / 2, 0, 0]), part(box(0.026, 0.044, 0.01, 0.004), '#ffe49a', [0, 0.455, 0.063]), part(box(0.01, 0.044, 0.026, 0.004), '#ffe49a', [-0.063, 0.455, 0])]), mats.lit);
  g.add(lit); g.position.set(-0.165, 0, -0.085);
  return Object.assign(g, { flag });
};
const createBalloon = (mats, tone) => {
  const c = [tone, CREAM, '#ff8fa3', CREAM], shape = [[0.026, -0.088], [0.052, -0.062], [0.08, -0.018], [0.09, 0.028], [0.078, 0.066], [0.045, 0.092], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const skin = new THREE.SplineCurve(shape).getPoints(16).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
  return solid(mats.nook, ...list(16, i => part(new THREE.LatheGeometry(skin, 3, i * TAU / 16, TAU / 16), c[i % 4], [0, 0.16, 0])),
    part(new THREE.TorusGeometry(0.027, 0.0035, 6, 20), '#d9798a', [0, 0.072, 0], [Math.PI / 2, 0, 0]), ...list(4, i => { const a = i * TAU / 4 + TAU / 8; return part(cyl(0.0013, 0.0013, 0.05, 4), '#8a6242', [Math.cos(a) * 0.022, 0.048, Math.sin(a) * 0.022], [Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1]); }), part(cyl(0.024, 0.02, 0.03, 14), '#b0713f', [0, 0.012, 0]), part(new THREE.TorusGeometry(0.0235, 0.0036, 6, 18), '#8a5a34', [0, 0.027, 0], [Math.PI / 2, 0, 0]));
};

const blossom = c => join([...list(5, i => { const a = i * TAU / 5; return part(ball(0.0215, 9, 6), c, [Math.cos(a) * 0.024, 0, Math.sin(a) * 0.024], [0, -a, 0.3], [1, 0.42, 0.8]); }), part(ball(0.0145, 10, 7), c === '#ffc83d' ? '#c9742a' : '#ffc83d', [0, 0.006, 0], [0, 0, 0], [1, 0.8, 1])]);

export const createBond = ({ bond, recipe, tone, near, height, stand, house, still, blocks }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, root = new THREE.Group(), own = [root], rnd = random(recipe.seed + 311);
  const on = (x, z, h = 0) => { const d = near(x, z); return d.multiplyScalar(1 + height(d) + h).toArray(); };
  const out = { root, own, mats, dir: near(...TREE), spots: {}, pops: {} };
  let tree, pet, tower, balloon, ring;
  if (bond.level >= 1) {
    tree = createTree(mats, bond.days);
    const d = near(...TREE); tree.position.copy(d).multiplyScalar(1 + height(d) - 0.003);
    // De frente pra fora, com a casa ao fundo.
    tree.quaternion.copy(stand(d, Math.atan2(TREE[0], TREE[1] + 0.42)));
    root.add(tree); out.tree = tree; out.spots.arvore = [tree, 0.4 * tree.size];
  }
  if (bond.level >= 2) { pet = createPet({ kind: bond.pet.kind, mat: mats.nook, height, blocks, still, rnd }); root.add(pet.root); out.pet = pet; out.spots.bicho = [pet.root, 0.24]; }
  if (bond.level >= 3) {
    const posts = [[-0.42, 0.2, 0.2], [0.43, -0.04, 0.24], [0.41, 0.24, 0.2]], tie = ([x, z, h]) => on(x, z, h - 0.004), knot = on(TREE[0], TREE[1], 0.21 * tree.size), eave = on(0.17, 0.04, 0.25);
    const lines = [[knot, tie(posts[0]), 0.032, 6], [eave, tie(posts[1]), 0.034, 5], [tie(posts[1]), tie(posts[2]), 0.034, 6]];
    root.add(solid(mats.nook, ...posts.map(([x, z, h]) => { const d = near(x, z), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d)); return part(cyl(0.006, 0.0085, h, 8).translate(0, h / 2, 0), CREAM, on(x, z), [q.x, q.y, q.z]); }), ...posts.map(([x, z, h]) => part(ball(0.011, 10, 8), '#ff8fa3', on(x, z, h))), ...lines.map(([a, b, sag]) => rope(a, b, sag, CREAM, 0.0016))));
    const lamps = new THREE.Mesh(join(lines.flatMap(([a, b, sag, k]) => bulbs(a, b, sag, k))), mats.lit); root.add(lamps); out.spots.varal = [house, 0.62];
  }
  if (bond.level >= 4) { tower = createTower(mats, tone); house.add(tower); own.push(tower); out.spots.torre = [tower, 0.72]; }
  if (bond.level >= 5) {
    balloon = createBalloon(mats, tone); balloon.scale.setScalar(1.3); balloon.dir = V(0, 1, 0); out.spots.balao = [balloon, 0.36]; root.add(balloon); out.balloon = balloon;
  }
  if (bond.level >= 6) {
    ring = new THREE.Group();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), lay = (geo, material, k, size, wide) => { const o = new THREE.InstancedMesh(geo, material, k); o.frustumCulled = false; for (let i = 0; i < k; i++) { const a = (i + rnd() * 0.7) / k * TAU, r = 1.235 + (rnd() - 0.5) * wide; o.setMatrixAt(i, m.compose(V(Math.cos(a) * r, (rnd() - 0.5) * 0.035, Math.sin(a) * r), q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 1.6, rnd() * TAU, (rnd() - 0.5) * 1.6)), V(1, 1, 1).multiplyScalar(size * mix(0.7, 1.25, rnd())))); } ring.add(o); return o; };
    recipe.petals.slice(0, 3).forEach(c => lay(blossom(c), mats.nook, 26, 1, 0.07));
    lay(part(ball(1, 8, 6), '#7ccf8a', [0, 0, 0], [0, 0, 0], [0.012, 0.004, 0.028]), mats.nook, 40, 1, 0.12);
    lay(part(new THREE.OctahedronGeometry(0.0125), '#fff0b8'), mats.lit, 40, 1, 0.17);
    lay(part(ball(0.0055, 6, 5), '#ffffff'), mats.lit, 80, 1, 0.2);
    // Poeirinha de luz que junta tudo num anel só.
    const dust = new THREE.Mesh(new THREE.RingGeometry(1.14, 1.35, 120, 6), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    const at = dust.geometry.attributes.position, veil = new Float32Array(at.count * 4), tint = new THREE.Color('#fff3d6');
    for (let i = 0; i < at.count; i++) { const far = (Math.hypot(at.getX(i), at.getY(i)) - 1.245) / 0.105; veil.set([tint.r, tint.g, tint.b, 0.5 * (1 - far * far) ** 1.5 || 0], i * 4); }
    dust.geometry.setAttribute('color', new THREE.BufferAttribute(veil, 4)); dust.rotation.x = -Math.PI / 2; ring.add(dust);
    const front = new THREE.Object3D(); front.position.set(0, 0, 1.235); root.add(ring, front); out.spots.anel = [front, 0.12];
  }
  const grown = { arvore: tree, varal: null, torre: tower, balao: balloon, anel: ring }, base = { torre: 1, balao: 1.3, anel: 1 };
  let lamp = 0, large = 1;
  return Object.assign(out, {
    // Chegou coisa nova: ela brota com um pulinho.
    born(key) { if (!still) out.pops[key] = 1; },
    enlarge(k) { large = k; },
    lit() { if (!still) lamp = 1; },
    update(dt, t, ctx) {
      lamp = Math.max(0, lamp - dt / 1.4);
      if (tree) { if (!still) tree.hang(t, lamp); tree.top.rotation.z = still ? 0 : Math.sin(t * 0.9) * 0.018; }
      for (const key in grown) {
        const o = grown[key]; if (!o) continue;
        const p = out.pops[key] = Math.max(0, (out.pops[key] || 0) - dt / 1.1), u = 1 - p, s = p ? smooth(0, 0.55, u) * (1 + Math.sin(clamp01((u - 0.35) / 0.65) * Math.PI * 2) * 0.16 * p) : 1;
        o.scale.setScalar(Math.max(1e-3, s * (key === 'arvore' ? tree.size * large * (1 + Math.sin(lamp * Math.PI * 3) * lamp * 0.07) : base[key])));
      }
      if (pet) pet.update(dt, t, ctx);
      if (tower) tower.flag.rotation.y = still ? 0.4 : Math.sin(t * 2.2) * 0.45 + 0.3;
      if (balloon) {
        // Passeia por trás da casa e dá a volta no mundo.
        const a = still ? 0.42 : t * 0.075 - 0.45, d = near(0, -0.62);
        balloon.position.copy(d).multiplyScalar(Math.cos(a)).addScaledVector(V(1, 0, 0), Math.sin(a)); balloon.dir.copy(balloon.position).normalize(); balloon.quaternion.setFromUnitVectors(UP, balloon.dir); balloon.position.multiplyScalar(1.46 + (still ? 0 : Math.sin(t * 0.7) * 0.015));
        if (ctx.close > 0.02 && ctx.seeing !== 'balao') balloon.scale.multiplyScalar(Math.max(1e-3, 1 - ctx.close));
      }
      if (ring && !still) ring.rotation.y = t * 0.05;
    },
  });
};
