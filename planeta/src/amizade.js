// O que a amizade constrói: a árvore das conversas, o bichinho (que mora em bichinhos.js), o varal, a torre, o balão e o anel de flores.
// Cada degrau só soma. Quando a saudade aperta tudo fica apagadinho, mas nada some.
import * as THREE from 'three';
import { clamp01, mix, random, smooth } from './receita.js';
import { ball, box, cyl, group, join, paint, part, solid } from './pecas.js';
import { bulbs, rope } from './cantinhos.js';
import { createPet } from './bichinhos.js';
export { PETS, heartShape, petBody } from './bichinhos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0), DARK = '#2a1c2e', CREAM = '#fff6e6';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
export const TREE = [-0.35, -0.1], MAX_LIGHTS = 24;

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
    const posts = [[-0.51, 0.09, 0.2], [0.43, -0.04, 0.24], [0.41, 0.24, 0.2]], tie = ([x, z, h]) => on(x, z, h - 0.004), knot = on(TREE[0], TREE[1], 0.21 * tree.size), eave = on(0.17, 0.04, 0.25);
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
