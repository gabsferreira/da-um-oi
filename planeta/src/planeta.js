// O planeta em 3D. Recebe a receita de um amigo e o frescor (1 florido, 0 abandonado) e cuida do resto.
import * as THREE from 'three';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01, mix, random, smooth } from './receita.js';
import * as P from './pecas.js';
import { createNook, glowPool, SCALE } from './cantinhos.js';
import { createDoll } from './ator.js';
import { createDweller } from './morador.js';
import { createGuest } from './visita.js';
import { createBond, TREE } from './amizade.js';
import { CORNER, PILE, createFest, createParty, hatFor } from './enfeites.js';
import { GARDEN, createGarden } from './jardim.js';
import { DIG, TURN, createCapsule } from './capsula.js';
import { TURN as FRONT, createSign } from './placa.js';
import { SPREAD, TURN as LAID, createPicnic } from './pique.js';
import { createPack } from './bichinhos.js';
import { createStars } from './estrelas.js';
import { createMoons } from './luas.js';
import { createLife } from './vida.js';
import { createHome } from './casa.js';
import { sample } from './decoracao.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), FOCUS = V(0, 0.77, 0.64).normalize(), SPOT = V(0, 0.74, 0.67).normalize(), FACE = V(0, 0.9, 0.44).normalize(), BED = V(0, 0.56, 0.83).normalize(), LOW = V(0, 0.82, 0.57).normalize();
const FOV = 26, WAVE = 0.75, TAU = Math.PI * 2;
const color = c => new THREE.Color(c);

const FIELD = /* glsl */`
uniform float uFrom, uTo, uWave; uniform vec3 uOrigin;
float field(vec3 d) { return mix(uFrom, uTo, smoothstep(0., 1., (uWave - acos(clamp(dot(normalize(d), uOrigin), -1., 1.))) / ${WAVE})); }`;

// Enquadra o retrato: nada cortado, planeta no meio e o mínimo de sobra. Ignora floquinhos e pontinhos soltos.
const fit = (data, n, out) => {
  const scale = n * 0.79 / 3.08, mid = n * 0.556 + scale * 0.25, solid = (x, y) => data[(y * n + x) * 4 + 3] > 130;
  let top = n, bottom = 0, half = 0;
  for (let y = 0; y < n; y++) for (let x = 0, run = 0; x < n; x++) {
    run = solid(x, y) ? run + 1 : 0;
    if (run >= 4) { top = Math.min(top, y); bottom = y; half = Math.max(half, x - n / 2, n / 2 - (x - run)); }
  }
  const side = Math.min(n, Math.max((bottom - top) * 1.02, half * 2.02, scale * 2.86)), from = Math.max(0, Math.min(n - side, (top + bottom - side) / 2));
  // Raio e altura do centro, em frações da foto: o app usa pra encaixar a foto em cima do planeta de verdade.
  out.frame = [scale / side, (mid - from) / side].map(v => v.toFixed(4)).join(' ');
  return [(n - side) / 2, from, side, side];
};

export const createPlanet = (canvas, { still = false } = {}) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let quality = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(quality);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 30);
  const world = new THREE.Group();
  scene.add(world);

  const sky = new THREE.HemisphereLight('#ffffff', '#ffffff', 1), sun = new THREE.DirectionalLight('#ffffff', 1), rim = new THREE.DirectionalLight('#ffffff', 1);
  // Contraluz: um fio de luz na borda separa o planeta do céu.
  rim.position.set(-1.6, 1.5, -2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -1.75, right: 1.75, top: 1.75, bottom: -1.75, near: 1, far: 9 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
  scene.add(sky, sun, sun.target, rim);

  // Sol de papel atrás do planeta: ele se põe conforme o tempo passa. De noite vira lua.
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 64), new THREE.MeshBasicMaterial({ color: '#ffc83d' }));
  const air = new THREE.Group();
  scene.add(disc, air);

  const time = { value: 0 };
  const field = { uFrom: { value: 1 }, uTo: { value: 1 }, uWave: { value: 10 }, uOrigin: { value: UP.clone() } };
  const localFresh = dir => mix(field.uFrom.value, field.uTo.value, smooth(0, 1, (field.uWave.value - Math.acos(Math.max(-1, Math.min(1, dir.dot(field.uOrigin.value))))) / WAVE));

  // Plantas balançam com o vento.
  const windy = (() => {
    const m = P.paint();
    m.onBeforeCompile = s => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 9. + instanceMatrix[3].z * 7.;
          transformed.x += sin(uTime * 1.6 + ph) * position.y * .13; transformed.z += cos(uTime * 1.2 + ph) * position.y * .08;`);
    };
    return m;
  })();
  const mat = P.paint();

  const land = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  land.onBeforeCompile = s => {
    Object.assign(s.uniforms, field);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; varying float vH; varying vec3 vDir;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = aH; vDir = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vH; varying vec3 vDir;${FIELD}
      float lumps(vec3 p) { return sin(p.x * 7. + sin(p.y * 5.)) * sin(p.y * 8. + 1.7) * sin(p.z * 6. + sin(p.x * 4.)); }`)
      .replace('#include <color_fragment>', `
      float f = field(vDir), spot = lumps(vDir * 1.35);
      vec3 grassA = mix(vec3(.42, .40, .17), vec3(.16, .52, .16), f), grassB = mix(vec3(.33, .37, .17), vec3(.25, .63, .20), f);
      vec3 sand = mix(vec3(.52, .40, .27), vec3(.93, .72, .42), f), soil = mix(vec3(.18, .12, .09), vec3(.48, .24, .13), f);
      vec3 grass = mix(grassA, grassB, smoothstep(.0, .05, spot));
      diffuseColor.rgb = mix(sand, grass, smoothstep(.0215, .0245, vH + spot * .006));
      diffuseColor.rgb = mix(soil, diffuseColor.rgb, smoothstep(-.03, -.004, vH));
      float edge = f * (1. - f) * 4. * step(.001, abs(uTo - uFrom)) * step(uWave, 4.);
      diffuseColor.rgb += edge * vec3(.55, .42, .08);`);
  };
  const water = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  water.onBeforeCompile = s => {
    Object.assign(s.uniforms, field, { uTime: time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; varying float vH; varying vec3 vDir;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = aH; vDir = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vH; varying vec3 vDir; uniform float uTime;${FIELD}`)
      .replace('#include <color_fragment>', `
      float f = field(vDir), deep = smoothstep(-.004, -.05, vH);
      vec3 shallow = mix(vec3(.24, .38, .40), vec3(.22, .72, .70), f), far = mix(vec3(.13, .23, .33), vec3(.03, .38, .56), f);
      diffuseColor.rgb = mix(shallow, far, deep);
      float wob = sin(vDir.x * 22. + uTime * .7) * sin(vDir.y * 19. - uTime * .5) * sin(vDir.z * 21.) * .0025;
      float shore = -(vH + wob), ring = fract(shore * 60. + uTime * .16);
      float foam = 1. - smoothstep(.0028, .0046, shore);
      foam = max(foam, smoothstep(.0, .06, ring) * (1. - smoothstep(.1, .17, ring)) * (1. - smoothstep(.012, .034, shore)) * .7);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.38, .40, .40), vec3(.95, 1., .97), f), foam * mix(.45, 1., f));`);
  };

  // ---------- montagem ----------
  let onComet = () => {};
  // soon: quantos dias faltam pro aniversário na última semana (0 no dia), ou null.
  let soon = null, cur = null, global = 1, target = 1, party = 0, partyOn = false, wave = null, dirty = true;
  // birth: o planeta nascendo. sprout: até onde as plantas já brotaram, a partir da casa.
  let birth = null, sprout = Infinity;
  const back = t => { const u = clamp01(t) - 1; return Math.max(1e-3, 1 + 2.9 * u ** 3 + 1.9 * u ** 2); };
  const spin = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), tmpR = new THREE.Matrix4(), tmpV = V(0, 0, 0), tmpQ = new THREE.Quaternion(), tmpC = color('#fff');

  // indoors: a visita dentro de casa. É outra cena na mesma tela; o planeta espera lá fora sem gastar desenho.
  let fine = 0, look = null, mirrored = false, booked = null, indoors = null;
  const trash = root => { root.removeFromParent(); root.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && ![mat, windy, land, water].includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); };
  const build = (recipe, tone) => {
    if (cur) { trash(cur.root); trash(cur.life.sky); trash(cur.moons.root); }
    const r = random(recipe.seed), noise = new SimplexNoise({ random: random(recipe.seed + 1) }), root = new THREE.Group();
    const home = UP.clone();
    // Objetos em volta da casa, espalhados sem se tocar.
    const n = recipe.things.length, turn = r() * TAU;
    const sites = recipe.things.map((t, i) => {
      // Até cinco em volta da casa; os outros moram do outro lado do mundo.
      const far = i >= 5, m = Math.min(n, 5), a = turn + (far ? (i - 4.75) / 3 : i / Math.max(m, 3)) * TAU, tilt = far ? 1.92 : 0.86 + (i % 2) * 0.2;
      return { ...t, dir: V(Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt)) };
    });
    const plot = V(GARDEN[0], 1, GARDEN[1]).normalize();
    const height = d => {
      let h = noise.noise3d(d.x * 1.5, d.y * 1.5, d.z * 1.5) * 0.62 + noise.noise3d(d.x * 3.4 + 9, d.y * 3.4, d.z * 3.4) * 0.28 + noise.noise3d(d.x * 8, d.y * 8 + 5, d.z * 8) * 0.08 - recipe.sea;
      h = h > 0 ? 0.034 * smooth(0, 0.14, h) + Math.max(0, h - 0.12) * 0.13 : h * 0.16;
      const pad = (dir, inner, outer, level) => { const a = Math.acos(Math.max(-1, Math.min(1, d.dot(dir)))); h = mix(level, h, smooth(inner, outer, a)); };
      pad(home, 0.36, 0.56, 0.036); if (garden) pad(plot, 0.17, 0.3, 0.036);
      for (const s of sites) pad(s.dir, 0.33, 0.47, 0.036);
      return h;
    };
    const shell = (material, radius) => {
      let g = new THREE.IcosahedronGeometry(1, fine || (innerWidth < 700 ? 44 : 60));
      g.deleteAttribute('uv'); g.deleteAttribute('normal');
      g = mergeVertices(g, 1e-5);
      const pos = g.attributes.position, aH = new Float32Array(pos.count), nor = new Float32Array(pos.count * 3);
      const d = V(0, 0, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), e = 0.012;
      for (let i = 0; i < pos.count; i++) {
        d.fromBufferAttribute(pos, i).normalize();
        const h = height(d);
        aH[i] = h;
        if (radius) { pos.setXYZ(i, ...d.clone().multiplyScalar(radius).toArray()); d.toArray(nor, i * 3); continue; }
        t1.set(-d.y, d.x, 0); if (t1.lengthSq() < 0.01) t1.set(0, -d.z, d.y); t1.normalize(); t2.crossVectors(d, t1);
        a.copy(d).multiplyScalar(1 + h);
        b.copy(d).addScaledVector(t1, e).normalize(); b.multiplyScalar(1 + height(b));
        c.copy(d).addScaledVector(t2, e).normalize(); c.multiplyScalar(1 + height(c));
        pos.setXYZ(i, a.x, a.y, a.z);
        b.sub(a); c.sub(a); b.cross(c).normalize(); if (b.dot(d) < 0) b.negate();
        b.toArray(nor, i * 3);
      }
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('aH', new THREE.BufferAttribute(aH, 1));
      const m = new THREE.Mesh(g, material);
      m.receiveShadow = true; m.castShadow = !radius;
      return m;
    };
    root.add(shell(land, 0), shell(water, 1));

    const stand = (dir, yaw) => new THREE.Quaternion().setFromUnitVectors(UP, dir).multiply(tmpQ.setFromAxisAngle(UP, yaw));
    const put = (obj, dir, yaw = 0) => { obj.position.copy(dir).multiplyScalar(1 + height(dir) - 0.003); obj.quaternion.copy(stand(dir, yaw)); root.add(obj); return obj; };
    const near = (x, z) => V(x, 1, z).normalize();

    const house = put(P.house(mat, tone), near(-0.03, -0.09)), mailbox = put(P.mailbox(mat), near(0.21, 0.14), 0.75);
    const cake = put(P.cake(mat), near(0.03, 0.36));
    const balloons = P.balloons(); balloons.position.set(0.065, 0.45, -0.06); house.add(balloons);
    const gloom = P.gloom(); gloom.position.set(0.02, 0.66, 0.02); house.add(gloom);
    const drops = Array.from({ length: P.RAIN }, () => [mix(-0.17, 0.17, r()), r(), mix(-0.09, 0.09, r()), mix(0.8, 1.25, r())]);
    const things = sites.map(s => {
      const own = { nook: P.paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }), pool: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) };
      const o = put(createNook(own, s.kind, s.text, P.join), s.dir, 0);
      // A frente do cantinho olha pro lado de fora, longe da casa.
      const out = s.dir.clone().sub(home).projectOnPlane(s.dir).normalize(), front = V(0, 0, 1).applyQuaternion(o.quaternion);
      const yaw = Math.atan2(tmpV.crossVectors(front, out).dot(s.dir), front.dot(out));
      o.quaternion.copy(stand(s.dir, yaw));
      o.scale.setScalar(SCALE);
      const right = V(1, 0, 0).applyQuaternion(o.quaternion), ahead = V(0, 0, 1).applyQuaternion(o.quaternion);
      // Ponto do chão do cantinho -> direção no planeta.
      const local = (x, z) => { const d = Math.hypot(x, z) || 1e-6, a = d * SCALE / 1.036; return s.dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, x / d * Math.sin(a)).addScaledVector(ahead, z / d * Math.sin(a)).normalize(); };
      return Object.assign(o, { info: s, mats: own, baseScale: SCALE, pop: 0, grow: 1, stand: local(...o.spot), blocks: o.walls.map(([x, z, q]) => [local(x, z), q * SCALE + 0.03]) });
    });
    const porch = put(glowPool(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [0.02, 0.1, 0.3]), home);

    // ---------- plantas ----------
    const crowds = [];
    const crowd = (geo, items, grow, material = windy, shade = false, tint = null, bend = null) => {
      if (!items.length) { geo.dispose(); return; }
      const mesh = new THREE.InstancedMesh(geo, material, items.length);
      mesh.frustumCulled = false; mesh.castShadow = shade; mesh.receiveShadow = true;
      for (const it of items) it.base = new THREE.Matrix4().compose(it.dir.clone().multiplyScalar(1 + height(it.dir) - 0.002), stand(it.dir, it.yaw), V(1, 1, 1));
      root.add(mesh);
      crowds.push({ mesh, items, grow, tint, bend });
    };
    const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
    const anywhere = () => { const y = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - y * y); return V(Math.cos(a) * q, y, Math.sin(a) * q); };
    // Logo à frente de cada cantinho passa a vista de perto: ali não nasce árvore.
    const views = [...sites.map(s => s.dir), near(...TREE), near(...CORNER), ...(garden ? [plot] : [])].map(dir => { const out = dir.clone().sub(home).projectOnPlane(dir).normalize(); return dir.clone().multiplyScalar(Math.cos(0.6)).addScaledVector(out, Math.sin(0.6)); });
    const scatter = (count, { gap = 0, low = 0.026, yard = 0.42, clear = 0.33, open = 0, min = 0.8, max = 1.2 } = {}) => {
      const out = [];
      for (let i = 0; i < count * 40 && out.length < count; i++) {
        const dir = anywhere();
        if (height(dir) < low || angle(dir, home) < yard || (open && Math.abs(dir.y) < 0.13) || (garden && angle(dir, plot) < (open ? 0.46 : 0.17)) || sites.some(s => angle(dir, s.dir) < clear) || (open && views.some(v => angle(dir, v) < open)) || (gap && out.some(o => angle(o.dir, dir) < gap))) continue;
        out.push({ dir, yaw: r() * TAU, s: mix(min, max, r()), late: r() });
      }
      return out;
    };
    const around = (dir, count, from, to, opts = {}) => Array.from({ length: count }, () => {
      const a = r() * TAU, d = mix(from, to, r());
      const q = V(Math.cos(a) * d, 1, Math.sin(a) * d).normalize().applyQuaternion(tmpQ.setFromUnitVectors(UP, dir));
      return { dir: q.clone(), yaw: r() * TAU, s: mix(opts.min || 0.8, opts.max || 1.2, r()), late: r() };
    });
    // Nada nasce em cima da casa, da caixa de correio, do morador ou do caminho.
    const busy = [[-0.03, -0.09, 0.225], [0.21, 0.14, 0.07], [-0.17, 0.19, 0.07], [0.03, 0.36, 0.1], [0.0, 0.15, 0.08], [0.1, 0.2, 0.08], [...TREE, 0.05], [...CORNER, 0.1], [...DIG, 0.1], ...(soon === null ? [] : [[...PILE, 0.11]]), ...(picnic ? [[...SPREAD, 0.14]] : []), ...(garden ? [[...GARDEN, 0.155]] : [])];
    const yard = items => items.filter(({ dir }) => busy.every(([x, z, d]) => Math.hypot(dir.x / dir.y - x, dir.z / dir.y - z) > d));

    // A flor vai de aberta a caída e seca. Umas aguentam mais que as outras; no fim sobra o cabinho.
    const alive = (f, it) => clamp01((f - 0.3 - it.late * 0.25) / 0.45);
    const bloom = (f, it) => { const t = alive(f, it); return mix(0.5 + it.late * 0.25, 1, t) + Math.sin(t * Math.PI) * 0.3; };
    const droop = (f, it) => (1 - smooth(0, 0.9, alive(f, it))) * (0.95 + it.late * 0.5);
    const dry = color('#8a6a4a'), healthy = color('#ffffff');
    const fade = (f, it, c) => c.copy(dry).lerp(healthy, smooth(0.05, 0.85, alive(f, it)));
    const wild = (f, it) => smooth(0.12 + it.late * 0.25, 0.95, 1 - f);
    const treeItems = scatter(recipe.trees, { gap: 0.24, clear: 0.42, open: 0.33, yard: 0.52, min: 0.95, max: 1.55 });
    const leaf = { redonda: ['#7d7434', '#3fae5c'], pinheiro: ['#5d6640', '#1f8a62'], florida: ['#8a6a55', '#ff9db4'] }[recipe.tree].map(color);
    crowd(P.trunk(recipe.tree), treeItems, () => 1, mat, true);
    crowd(P.crown(recipe.tree), treeItems.map(t => ({ ...t })), f => 0.74 + 0.26 * f + Math.sin(clamp01(f) * Math.PI) * 0.08, mat, true, (f, it, c) => c.copy(leaf[0]).lerp(leaf[1], smooth(0.1, 0.9, f)).multiplyScalar(0.9 + it.late * 0.2));
    const flowers = [], keep = items => { flowers.push(...items); return items; };
    recipe.petals.forEach(p => crowd(P.flower(p), keep([...scatter(95, { min: 0.9, max: 1.5 }), ...yard(around(home, 34, 0.2, 0.44, { min: 0.9, max: 1.4 })), ...sites.flatMap(s => around(s.dir, 9, 0.33, 0.42))]), bloom, windy, false, fade, droop));
    crowd(P.lawn(), [...scatter(330, { min: 0.8, max: 1.4 }), ...yard(around(home, 130, 0.12, 0.44))], f => 0.25 + 0.75 * f);
    crowd(P.weed(), [...scatter(210, { min: 0.8, max: 1.5, clear: 0.3 }), ...yard(around(home, 42, 0.25, 0.46, { min: 0.7, max: 1.1 })).filter(t => t.dir.z < 0.2 || Math.abs(t.dir.x) > 0.3), ...sites.flatMap(s => around(s.dir, 16, 0.24, 0.4, { min: 0.7, max: 1.1 }))], wild, windy, true);
    crowd(P.mushroom(), [...scatter(20, { min: 1, max: 1.9 }), ...yard(around(home, 9, 0.2, 0.38, { min: 1, max: 1.6 }))], (f, it) => smooth(0.45 + it.late * 0.2, 1, 1 - f), mat, true);
    crowd(P.stone(), [[-0.075, 0.12], [-0.03, 0.17], [0.035, 0.195], [0.1, 0.19], [0.155, 0.165]].map(([x, z], i) => ({ dir: near(x, z), yaw: i * 1.3, s: 1 + (i % 2) * 0.2, late: 0 })), () => 1, mat);

    const blocks = [[house.position.clone().normalize(), 0.27], [mailbox.position.clone().normalize(), 0.09], [near(...TREE), 0.085], [near(...CORNER), 0.12], ...(soon === null ? [] : [[near(...PILE), 0.1]]), ...(garden ? [[plot, 0.2]] : []), ...things.flatMap(o => o.blocks), ...treeItems.map(t => [t.dir, 0.075])];
    const friend = createDweller({ mat, tone, look, things, height, near, mailbox: mailbox.position.clone().normalize(), rnd: random(recipe.seed + 77 + new Date().getDate() * 41 + new Date().getHours() * 7), still, obstacles: blocks });
    root.add(friend.root, friend.stage);

    const clouds = new THREE.InstancedMesh(P.cloud(), new THREE.MeshStandardMaterial({ roughness: 1 }), 6);
    const puffs = [];
    clouds.castShadow = true; clouds.frustumCulled = false;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + r() * 0.5, y = [-0.5, 0.15, -0.15, -0.75, 0.05, -0.4][i], q = Math.sqrt(1 - y * y), dir = V(Math.cos(a) * q, y, Math.sin(a) * q);
      puffs.push({ dir, at: dir.clone().multiplyScalar(1.36 + r() * 0.08), q: stand(dir, r() * TAU), s: 0.85 + r() * 0.5, k: 1 });
      clouds.setMatrixAt(i, tmpM.compose(puffs[i].at, puffs[i].q, V(1, 1, 1).multiplyScalar(puffs[i].s)));
    }
    const drift = new THREE.Group().add(clouds);
    const life = createLife({ recipe, flowers, height, still }); life.onComet = () => onComet(); life.resize(dotSize());
    const petals = new THREE.InstancedMesh(P.petal(), mat, 60);
    petals.frustumCulled = false; petals.visible = false;
    petals.info = Array.from({ length: 60 }, (_, i) => { petals.setColorAt(i, color(recipe.petals[i % 3])); return { a: r() * TAU, out: 0.15 + r() * 0.75, up: 0.4 + r() * 0.55, turn: r() * 9, late: r() * 0.35 }; });
    petals.position.copy(mailbox.position); petals.quaternion.copy(mailbox.quaternion);
    const stars = createStars({ seed: recipe.seed, still });
    root.add(drift, life.root, petals, stars.root); const moons = createMoons({ still }); air.add(life.sky, moons.root);
    cur = { recipe, stars, moons, tone, place: { near, height, stand }, bond: null, fest: null, feast: null, garden: null, capsule: null, picnic: null, sign: null, pack: null, hat: null, root, porch, house, mailbox, friend, blocks, cake, balloons, gloom, drops, things, crowds, clouds, puffs, drift, life, petals };
    world.add(root);
    field.uOrigin.value.copy(mailbox.position).normalize();
    dirty = true;
  };

  // O que a amizade já construiu e a festa da época. Trocam sem refazer o planeta.
  // garden: as flores das lembranças, ou null. Só muda o terreno quando a primeira nasce.
  // capsule: { ready } quando tem cápsula do tempo enterrada no quintal, ou null.
  // pets: os bichos de verdade do amigo, [{ kind, name, cor }].
  let bond = null, season = null, garden = null, capsule = null, town = null, pets = null, picnic = null;
  const extras = () => [cur.bond, cur.fest, cur.feast, cur.garden, cur.capsule, cur.picnic, cur.sign, cur.pack].filter(Boolean);
  const petOf = key => key === 'bicho' ? cur.bond?.pet || null : typeof key === 'string' && key.startsWith('bicho:') ? cur.pack?.at(key) || null : null;
  const dressPack = () => { cur.pack?.own.forEach(trash); cur.pack = null; if (pets) { cur.pack = createPack({ pets, mats: { nook: P.paint(), lit: new THREE.MeshBasicMaterial() }, blocks: cur.blocks, rnd: random(cur.recipe.seed + 977), still, ally: () => cur.bond?.pet, ...cur.place }); cur.root.add(cur.pack.root); } dirty = true; };
  const dressCapsule = () => {
    if (cur.capsule) { cur.capsule.own.forEach(trash); cur.blocks.splice(cur.blocks.indexOf(cur.capsule.block), 1); cur.capsule = null; }
    if (capsule) { cur.capsule = createCapsule({ ready: capsule.ready, tone: cur.tone, still, ...cur.place }); cur.root.add(cur.capsule.root); cur.blocks.push(cur.capsule.block); }
    dirty = true;
  };
  // picnic: { kind, today } quando tem rolê marcado, ou null.
  const dressPicnic = () => {
    if (cur.picnic) { cur.picnic.own.forEach(trash); cur.blocks.splice(cur.blocks.indexOf(cur.picnic.block), 1); cur.picnic = null; }
    if (picnic) { cur.picnic = createPicnic({ ...picnic, tone: cur.tone, still, ...cur.place }); cur.root.add(cur.picnic.root); cur.blocks.push(cur.picnic.block); }
    dirty = true;
  };
  // town: o nome que o mundim ganhou, escrito na placa da entrada, ou null.
  const dressTown = () => {
    if (cur.sign) { cur.sign.own.forEach(trash); cur.blocks.splice(cur.blocks.indexOf(cur.sign.block), 1); cur.sign = null; }
    if (town) { cur.sign = createSign({ text: town, tone: cur.tone, still, ...cur.place }); cur.root.add(cur.sign.root); cur.blocks.push(cur.sign.block); }
    dirty = true;
  };
  const dressGarden = () => { const was = cur.garden; was?.own.forEach(trash); cur.garden = null; if (garden) { cur.garden = createGarden({ flowers: garden, still, was, ...cur.place }); cur.root.add(cur.garden.root); } dirty = true; };
  const dressBond = () => { cur.bond?.own.forEach(trash); cur.bond = null; if (bond?.level) { cur.bond = createBond({ bond, recipe: cur.recipe, tone: cur.tone, house: cur.house, blocks: cur.blocks, still, ...cur.place }); cur.root.add(cur.bond.root); } dirty = true; };
  const dressFest = () => {
    cur.fest?.own.forEach(trash); if (cur.hat) { cur.friend.wear(null); trash(cur.hat); } cur.fest = cur.hat = null;
    if (season) { cur.fest = createFest({ season, recipe: cur.recipe, house: cur.house, still, ...cur.place }); cur.root.add(cur.fest.root); cur.hat = hatFor(season, mat); if (cur.hat) cur.friend.wear(cur.hat); }
    dirty = true;
  };

  // Quem veio de visita hoje: { id, tone, look, kinds, shared, fresh }. Já estava por aqui quando o planeta foi só refeito.
  let guest = null, seated = false;
  const dressGuest = () => {
    if (cur.guest) { if (cur.guest.hat) trash(cur.guest.hat); trash(cur.guest.root); cur.guest = null; }
    if (guest) {
      cur.guest = createGuest({ ...guest, mat, things: cur.things, obstacles: cur.blocks, height: cur.place.height, near: cur.place.near, rnd: random(cur.recipe.seed + 311), still, host: cur.friend, settled: seated });
      const hat = hatFor(season, mat); if (hat) { cur.guest.wear(hat); cur.guest.hat = hat; }
      cur.root.add(cur.guest.root);
    }
    dirty = true;
  };

  const dressParty = () => { cur.feast?.own.forEach(trash); cur.feast = null; if (soon !== null) { cur.feast = createParty({ soon, recipe: cur.recipe, cake: cur.cake, still, ...cur.place }); cur.root.add(cur.feast.root); } dirty = true; };

  const growAll = () => {
    for (const { mesh, items, grow, tint, bend } of cur.crowds) {
      // Só entra na conta do desenho o que já brotou.
      let n = 0;
      for (const it of items) {
        const f = localFresh(it.dir), s = grow(f, it) * it.s * (sprout === Infinity ? 1 : smooth(0, 0.55, sprout - Math.acos(Math.min(1, Math.max(-1, it.dir.dot(field.uOrigin.value))))));
        if (s < 0.01) continue;
        tmpM.copy(it.base); if (bend) tmpM.multiply(tmpR.makeRotationX(bend(f, it)));
        mesh.setMatrixAt(n, tmpM.scale(tmpV.setScalar(s)));
        if (tint) { tint(f, it, tmpC); mesh.setColorAt(n, tmpC); }
        n++;
      }
      mesh.count = n; mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (tint && n) mesh.instanceColor.needsUpdate = true;
    }
  };

  // ---------- luz e céu ----------
  const ramp = (stops, f) => { const x = clamp01(f) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)); return tmpC.copy(stops[i]).lerp(stops[i + 1], x - i); };
  const set = list => list.map(color);
  // Do abandono à flor. O céu cheio de flor é o da hora do dia, igual ao da tela inicial.
  const HOURS = {
    manha: { sky: [['#3b3168', '#5b4a94', '#5a63b8'], ['#75608f', '#b98ab4', '#c3a6e0'], ['#b08ca6', '#f6bfa6', '#ffd3b8']], sun: '#ffe9cf', hemi: '#fff2f6', power: 0.96, rim: ['#ffc9dc', 1.1], disc: '#ffd98a', high: 0.62 },
    dia: { sky: [['#3b3168', '#5b4a94', '#3f63bd'], ['#75608f', '#c58bb0', '#8fb3ec'], ['#b08ca6', '#ffc7a6', '#ffe1cb']], sun: '#ffffff', hemi: '#ffffff', power: 1, rim: ['#cfe4ff', 0.7], disc: '#ffd257', high: 1.05 },
    tarde: { sky: [['#2f2757', '#4a3a80', '#42337f'], ['#6a5486', '#a8689c', '#c56fa6'], ['#a07c9c', '#f0a98f', '#ffb98d']], sun: '#ffd2a8', hemi: '#ffe0e2', power: 0.94, rim: ['#ff9fc4', 1.7], disc: '#ffb45c', high: 0.2 },
    noite: { sky: [['#141031', '#1a1440', '#16113c'], ['#2f2850', '#3d2f6a', '#45327e'], ['#5a4a72', '#8d5c8c', '#b56a98']], sun: '#a9b6ff', hemi: '#a9a8f2', power: 0.74, rim: ['#c9b4ff', 2.2], disc: '#fff0cf', high: 1.12 },
  };
  for (const h of Object.values(HOURS)) h.sky = h.sky.map(set);
  const SUN = set(['#ffc2b0', '#ff9d7a', '#ffe0b8', '#fff3df']), HEMI = set(['#b3a8ee', '#d09ab8', '#ffe6e4', '#fff4f2']), GROUND = set(['#75609c', '#8a5c78', '#c98a80', '#e8b3a4']);
  const CLOUD = set(['#a08cc4', '#e0a0a8', '#fff0ec', '#ffffff']);
  let onSky = () => {}, onDoing = () => {}, doing = null, plain = false, hour = 'dia', lamp = 0;
  const mood = f => {
    const h = HOURS[hour], night = hour === 'noite';
    sun.color.copy(ramp(SUN, f)).multiply(tmpC.set(h.sun)); sun.intensity = mix(1.7, 2.5, smooth(0, 0.9, f)) * h.power;
    sky.color.copy(ramp(HEMI, f)).multiply(tmpC.set(h.hemi)); sky.groundColor.copy(ramp(GROUND, f)).multiply(tmpC.set(h.hemi)); sky.intensity = mix(2.5, 1.45, f) * mix(1, h.power, 0.35) * (night ? mix(1.4, 1.1, f) : 1);
    rim.color.set(h.rim[0]); rim.intensity = h.rim[1];
    // Luz do espelho: de noite ou num planeta triste, dá pra ver a cor de verdade do que ele está vestindo.
    if (lamp) {
      sun.color.lerp(tmpC.set('#fff3df'), lamp); sun.intensity = mix(sun.intensity, 2.4, lamp);
      sky.color.lerp(tmpC.set('#fff4f2'), lamp); sky.groundColor.lerp(tmpC.set('#e8b3a4'), lamp); sky.intensity = mix(sky.intensity, 1.5, lamp); rim.intensity = mix(rim.intensity, 0.7, lamp);
    }
    sun.position.set(mix(-2.6, 2, smooth(0.1, 0.9, f)), mix(2.2, 3.4, f), 3.1);
    cur.clouds.material.color.copy(ramp(CLOUD, f)).multiply(tmpC.set(h.hemi));
    disc.position.set(0.98, mix(-1.2, h.high, smooth(0.05, 1, f)), -1.8); disc.scale.setScalar(night ? 0.72 : 1);
    disc.material.color.set(night ? '#b8a9c9' : '#ff7a4d').lerp(tmpC.set(h.disc), smooth(0.3, 0.9, f));
    // De noite as janelas, os varais de luz e as telas acendem. Quem está triste apaga.
    const glow = m => { m.opacity = night ? 1 : 0; m.visible = night; };
    for (const o of cur.things) {
      const k = localFresh(o.info.dir), awake = smooth(0.25, 0.6, k);
      o.mats.nook.color.set('#8a7ea0').lerp(tmpC.set('#ffffff'), smooth(0, 0.62, k));
      o.mats.lit.color.setScalar(mix(0.5, night ? 1.25 : 1, awake)); glow(o.mats.pool); o.mats.pool.opacity *= awake;
    }
    for (const o of extras()) {
      const k = localFresh(o.dir), awake = smooth(0.2, 0.6, k);
      o.mats.nook.color.set('#8a7ea0').lerp(tmpC.set('#ffffff'), smooth(0, 0.62, k));
      o.mats.lit.color.setScalar(mix(0.55, night ? 1.2 : 1, awake));
    }
    glow(cur.porch.material); cur.porch.material.opacity *= smooth(0.3, 0.6, f);
    onSky(h.sky.map(stops => ramp(stops, f).getStyle()), night ? 1 : smooth(0.35, 0.95, 1 - f), f);
  };

  // ---------- giro ----------
  // dreamy: modo sonho. O planeta gira sozinho e a câmera chega perto sem pressa.
  let glide = null, inertia = { x: 0, y: 0 }, idle = 0, dreamy = false, swayed = 0;
  const poseFor = (obj, at = FOCUS) => {
    const x = V(1, 0, 0), y = at.clone(), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize();
    x.crossVectors(y, z);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(obj.quaternion.clone().invert());
  };
  const HOME = { quaternion: new THREE.Quaternion() };
  const goTo = (q, secs = 0.9) => { inertia = { x: 0, y: 0 }; if (still) { spin.copy(q); glide = null; return; } glide = { from: spin.clone(), to: q, t: 0, secs }; };
  const rotate = (dx, dy) => { spin.premultiply(tmpQ.setFromAxisAngle(UP, dx)).premultiply(tmpQ.setFromAxisAngle(tmpV.set(1, 0, 0), dy)).normalize(); };

  // ---------- recado: do botão até a caixa de correio ----------
  const plane = P.paperPlane(); plane.visible = false; scene.add(plane);
  const trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 16);
  trail.frustumCulled = false; trail.visible = false; scene.add(trail);
  // post: 'nova' quando tem carta esperando na caixa de correio. seen: quanto o envelope já apareceu.
  let post = null, seen = 0;
  let flight = null, joy = 0, burst = null, flag = 0, meeting = null, close = 0, beat = 0, peep = 0;
  // De perto: 'amigo' ou o número de um cantinho. A câmera mira num ponto, com um tanto de aproximação.
  const VIEWS = { espelho: { y: FACE.y, z: FACE.z, up: 1.135, zoom: 3.3 }, porta: { y: FOCUS.y, z: FOCUS.z, up: 1.13, zoom: 5 }, amigo: { y: FACE.y, z: FACE.z, up: 1.17, zoom: 2.35 }, visita: { y: FACE.y, z: FACE.z, up: 1.16, zoom: 2.3 }, bicho: { y: LOW.y, z: LOW.z, up: 1.1, zoom: 3.3 }, balao: { y: FACE.y, z: FACE.z, up: 1.5, zoom: 2.1 }, casa: { y: FOCUS.y, z: FOCUS.z, up: 1.28, zoom: 1.55 }, jardim: { y: BED.y, z: BED.z, up: 1.07, zoom: 3.1 }, capsula: { y: BED.y, z: BED.z, up: 1.06, zoom: 3.3 }, pique: { y: BED.y, z: BED.z, up: 1.07, zoom: 3 }, caixa: { y: BED.y, z: BED.z, up: 1.17, zoom: 2.6 }, placa: { y: BED.y, z: BED.z, up: 1.19, zoom: 2.9 }, arvore: { y: SPOT.y, z: SPOT.z, up: 1.2, zoom: 2.2 }, lugar: { y: SPOT.y, z: SPOT.z, up: 1.15, zoom: 1.95 } }, view = { ...VIEWS.amigo };
  const eye = V(0, 0, 1), facing = new THREE.Quaternion();
  // Gira o menos possível até achar um lado sem casa nem árvore tapando a vista do morador.
  const alive = () => meeting === 'amigo' || meeting === 'espelho' ? cur.friend.dir : meeting === 'visita' ? cur.guest?.dir : petOf(meeting) ? petOf(meeting).dir : meeting === 'balao' ? cur.bond?.balloon?.dir : null;
  // front: quem não pode ficar na frente de pin.
  const lookAt = (at, beside = null, to = FACE, front = [], from = null, pin = at) => {
    const base = from || new THREE.Quaternion().setFromUnitVectors(at.clone().applyQuaternion(spin), to).multiply(spin);
    let best = Infinity;
    for (const yaw of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1]) {
      const q = base.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(to, yaw));
      let cost = Math.abs(yaw) * (from ? 0.4 : 0.12);
      for (const [dir, r] of cur.blocks) {
        const v = dir.clone().applyQuaternion(q);
        if (v.z > to.z && dir !== cur.capsule?.dir && dir.dot(at) > 0.7 && !(from && dir.dot(pin) > 0.999)) cost += Math.max(0, r * 0.8 + 0.1 - Math.abs(v.x)) * 6;
      }
      // Quem estiver por ali conversando também não tapa o canteiro nem a caixa de correio.
      for (const dir of front) { const v = dir.clone().applyQuaternion(q).sub(tmpV.copy(pin).applyQuaternion(q)); if (v.z > -0.02) cost += Math.max(0, 0.17 - Math.abs(v.x)) * 9; }
      // O bichinho não some atrás do amigo.
      if (beside) cost += Math.max(0, beside.clone().applyQuaternion(q).z - to.z + 0.02) * 14;
      if (cost < best) { best = cost; facing.copy(q); }
    }
  };
  // Bicho é baixinho: a volta inteira é testada de pouquinho em pouquinho, com um raio da carinha dele até a câmera. O que o raio acerta, tapa.
  const peek = new THREE.Raycaster(); peek.camera = camera;
  // again: já estava perto. Só muda de lugar se o bicho sumiu atrás de alguma coisa.
  const crouch = (pet, again = false) => {
    const now = again ? facing.clone() : spin, at = pet.dir, base = new THREE.Quaternion().setFromUnitVectors(at.clone().applyQuaternion(now), LOW).multiply(now), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), v = V(0, 0, 0), from = V(0, 0, 0), lens = V(0, 0, 0), side = V(0, 0, 0), p = V(0, 0, 0);
    const folks = [[cur.friend.dir, 0.15, 14], ...(cur.guest ? [[cur.guest.dir, 0.15, 14]] : []), ...[cur.bond?.pet, ...(cur.pack?.all || [])].filter(o => o && o !== pet).map(o => [o.dir, 0.095, 14]), ...cur.crowds.slice(2, 2 + cur.recipe.petals.length).flatMap(c => c.items).filter(it => it.dir.dot(at) > 0.95).map(it => [it.dir, 0.05, 7])];
    const walls = [cur.friend.root, cur.guest?.root, ...cur.things, cur.house, cur.mailbox, ...cur.crowds.slice(0, 2).map(c => c.mesh), cur.bond?.tree, cur.fest?.root, cur.feast?.root, cur.capsule?.root, cur.picnic?.root, cur.sign?.root].filter(Boolean);
    cur.root.updateWorldMatrix(true, true);
    const ground = 1 + Math.max(0, cur.place.height(at));
    // A câmera de quando ela já chegou perto, não a de agora.
    let best = Infinity; const near_ = size.h / (2 * Math.tan(FOV * Math.PI / 360) * Math.min(area.w / 2.52, area.h / 3.08) * VIEWS.bicho.zoom);
    for (let i = 0; i < 26; i++) {
      const yaw = Math.ceil(i / 2) * (i % 2 ? 0.25 : -0.25); let cost = Math.abs(yaw) * 0.12;
      q.copy(base).premultiply(turn.setFromAxisAngle(LOW, yaw));
      for (const [dir, r, k] of folks) { v.copy(dir).applyQuaternion(q); if (v.z > LOW.z - 0.02) cost += Math.max(0, r - Math.abs(v.x)) * k; }
      lens.set(0, 0, near_).applyQuaternion(turn.copy(q).invert()); side.set(0.05, 0, 0).applyQuaternion(turn);
      if (cost < best) for (const [x, up] of [[0, 0.13], [-1, 0.09], [1, 0.09], [0, 0.05]]) {
        from.copy(at).multiplyScalar(ground + up).addScaledVector(side, x);
        for (let s = 0.08; s < 0.7; s += 0.08) { p.copy(lens).sub(from).normalize().multiplyScalar(s).add(from); const far = p.length(); if (far < 1 + cur.place.height(p.divideScalar(far))) { cost += 0.8; break; } }
        peek.set(v.copy(from).applyQuaternion(world.quaternion), p.copy(lens).sub(from).normalize().applyQuaternion(world.quaternion)); peek.far = 1.6;
        if (peek.intersectObjects(walls, true).some(h => h.object.isMesh && h.object.material.depthWrite)) cost += 2;
        if (cost >= best) break;
      }
      if (again && !i) { if (cost < 1.6) return; best = cost - 0.8; continue; }
      if (cost < best) { best = cost; facing.copy(q); }
    }
  };
  const path = (t, out) => {
    const { a, b, c } = flight, end = cur.mailbox.getWorldPosition(tmpV); end.y += 0.19;
    const u = 1 - t;
    out.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(end, t * t * t);
    const loop = smooth(0.25, 0.6, t);
    out.y += (1 - Math.cos(loop * TAU)) * 0.17; out.x += Math.sin(loop * TAU) * 0.17;
    return out;
  };
  const land_ = () => { plane.visible = trail.visible = false; joy = 1; flag = 1; cur.friend.cheer(); burst = still ? null : { t: 0 }; const done = flight.done; flight = null; done(); };

  // ---------- quadro a quadro ----------
  let scale = 200, zoom = 1, distance = 6, area = { cx: 0, cy: 0, w: 1, h: 1 }, size = { w: 1, h: 1 };
  const dotSize = () => size.h * renderer.getPixelRatio() / (2 * Math.tan(FOV * Math.PI / 360));
  const layout = () => {
    scale = Math.min(area.w / 2.52, area.h / 3.08) * mix(zoom, view.zoom, close);
    distance = size.h / (2 * Math.tan(FOV * Math.PI / 360) * scale);
    camera.aspect = size.w / size.h; camera.position.set(0, 0, distance); camera.far = distance + 8;
    cur?.life.resize(dotSize());
    camera.setViewOffset(size.w, size.h, size.w / 2 - area.cx, size.h / 2 - (area.cy + mix(0.25, view.y * view.up * distance / (distance - view.z * view.up), close) * scale), size.w, size.h);
  };
  const a1 = V(0, 0, 0), a2 = V(0, 0, 0);
  const visit = dt => {
    if (!still) time.value += dt;
    idle += dt;
    const gap = target - global;
    if (gap) { global = still || Math.abs(gap) < 0.002 ? target : global + gap * Math.min(1, dt * 2.2); field.uFrom.value = field.uTo.value = global; dirty = true; }
    if (dirty) { mood(global); dirty = false; }
    indoors.step(dt, time.value, global);
    const { chore } = indoors.friend; if (chore !== doing) onDoing(doing = chore);
  };
  const step = dt => {
    if (indoors) { visit(dt); return; }
    if (!still) time.value += dt; // movimento reduzido: vento, água e neve parados
    const t = time.value;
    if (wave) {
      wave.t += dt / 2.6;
      field.uWave.value = smooth(0, 1, wave.t) * 0.35 * (Math.PI + WAVE) + clamp01(wave.t) * 0.65 * (Math.PI + WAVE);
      global = mix(wave.from, wave.to, smooth(0.02, 0.8, wave.t));
      if (wave.t >= 1) { field.uFrom.value = field.uTo.value; field.uWave.value = 10; global = target = wave.to; wave = null; }
      dirty = true;
    } else if (Math.abs(target - global) > 0.0004) {
      global = still ? target : global + (target - global) * Math.min(1, dt * 7);
      if (Math.abs(target - global) <= 0.0004) global = target;
      field.uFrom.value = field.uTo.value = global;
      dirty = true;
    }
    if (birth) {
      // Primeiro o planeta, depois a casa, as plantas em volta dela e, por último, quem mora lá.
      const at = birth.t += dt;
      world.scale.setScalar(back(at / 0.9)); cur.house.scale.setScalar(back((at - 0.55) / 0.5)); cur.mailbox.scale.setScalar(back((at - 0.85) / 0.45));
      cur.friend.root.scale.setScalar(birth.size * back((at - 1.25) / 0.45)); cur.friend.root.visible = at > 1.25;
      cur.fest?.root.scale.setScalar(mix(0.6, 1, smooth(0.9, 1.35, at)));
      sprout = Math.max(0, at - 0.7) * 1.9; dirty = true;
      if (!birth.hello && at > 1.5) { birth.hello = true; cur.friend.cheer(3); joy = 1; burst = { t: 0 }; birth.done(); }
      if (at > 2.9) endBirth();
    }
    const bulb = mirrored ? 1 : booked && hour === 'noite' ? 0.4 : 0;
    if (lamp !== bulb) { lamp = still ? bulb : lamp + Math.max(-dt * 2.5, Math.min(dt * 2.5, bulb - lamp)); if (!dirty) mood(global); }
    if (dirty) { growAll(); mood(global); dirty = false; }

    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.secs);
      spin.slerpQuaternions(glide.from, glide.to, smooth(0, 1, glide.t));
      if (glide.t === 1) glide = null;
    } else if (inertia.x || inertia.y) {
      rotate(inertia.x * dt, inertia.y * dt);
      const k = Math.exp(-dt * 3.2); inertia.x *= k; inertia.y *= k;
      if (Math.hypot(inertia.x, inertia.y) < 0.02) inertia = { x: 0, y: 0 };
    } else if (dreamy && meeting === null) rotate(dt * 0.13, 0);
    idle += dt;
    world.quaternion.copy(spin);
    if (!still) world.quaternion.premultiply(tmpQ.setFromAxisAngle(UP, Math.sin(t * 0.35) * 0.09 + (birth ? (1 - smooth(-0.6, 2, birth.t)) * -6 : 0))), cur.drift.rotation.y = t * 0.035;
    world.position.y = still ? 0 : Math.sin(t * 0.8) * 0.012;

    // Casa, balões e bolo
    const homeFresh = localFresh(field.uOrigin.value);
    cur.house.windows.material.color.set('#39324f').lerp(tmpC.set('#ffdf80'), smooth(0.3, 0.5, homeFresh)).multiplyScalar(hour === 'noite' ? 1.5 : 1);
    const vine = Math.max(1e-3, smooth(0.35, 0.95, 1 - homeFresh)); cur.house.vines.visible = vine > 0.01; cur.house.vines.scale.set(1, vine, 1);
    party += ((partyOn ? 1 : 0) - party) * Math.min(1, still ? 1 : dt * 5);
    for (const o of [cur.balloons, cur.cake]) { o.visible = party > 0.01 && !(mirrored && o === cur.cake); o.scale.setScalar(Math.max(1e-3, party * (o === cur.balloons ? 0.68 : 1))); }
    cur.balloons.rotation.set(Math.sin(t * 0.9) * 0.05, 0, Math.cos(t * 0.7) * 0.07);
    // Tem carta pra ler: a bandeirinha fica de pé e o envelope dá uns pulinhos na portinha.
    const up = post === 'nova' && !booked ? 1 : 0; if (booked) flag = seen = 0; flag += (up - flag) * Math.min(1, still ? 1 : dt * (up > flag ? 2.4 : flag > up && !joy ? 0.5 : 0)); cur.mailbox.flag.rotation.x = mix(1.5, 0, smooth(0, 0.4, flag));
    seen += (up - seen) * Math.min(1, still ? 1 : dt * 5); const { letter } = cur.mailbox, hop = still ? 0 : Math.max(0, Math.sin(t * 2.1)) ** 6 * 0.013;
    letter.visible = seen > 0.02 && !mirrored; letter.scale.setScalar(Math.max(1e-3, seen * 1.25)); letter.position.y = 0.196 + hop; letter.rotation.z = 0.16 + hop * 9;

    // Saudade apertou: chove em cima da casa.
    const wet = smooth(0.4, 0.12, homeFresh); cur.gloom.visible = wet > 0.02; cur.gloom.scale.setScalar(Math.max(0.01, wet));
    if (cur.gloom.visible) {
      cur.gloom.position.x = 0.02 + (still ? 0 : Math.sin(t * 0.5) * 0.02);
      cur.drops.forEach(([x, at, z, v], i) => { const k = (at + t * v * 0.9) % 1; cur.gloom.rain.setMatrixAt(i, tmpM.makeScale(1, 1, 1).setPosition(x, -0.05 - k * 0.5, z)); });
      cur.gloom.rain.instanceMatrix.needsUpdate = true;
    }

    eye.set(0, 0.25, 1).normalize().applyQuaternion(tmpQ.copy(world.quaternion).invert());
    joy = Math.max(0, joy - dt / 3.6);
    const { using, chore } = cur.friend.update(dt, t, { fresh: homeFresh, eye, party: partyOn, hour: plain || birth ? null : hour, spread: !cur.picnic ? 0 : picnic.today ? 2 : 1 });
    if (chore !== doing) onDoing(doing = chore);
    cur.bond?.update(dt, t, { friend: cur.friend, eye, low: homeFresh < 0.42, asleep: cur.friend.asleep, seeing: meeting, close: meeting === null ? 0 : close });
    cur.pack?.update(dt, t, { friend: cur.friend, eye, low: homeFresh < 0.42, asleep: cur.friend.asleep, seeing: meeting });
    if (cur.guest) { cur.guest.root.visible = !mirrored && !booked; if (cur.guest.root.visible) cur.guest.update(dt, t, { fresh: homeFresh, own: guest.fresh, eye, pets: [cur.bond?.pet, ...(cur.pack?.all || [])].filter(Boolean).map(q => q.dir) }); }
    cur.fest?.update(dt, t, homeFresh); cur.feast?.update(dt, t); cur.garden?.update(dt, t, homeFresh); cur.capsule?.update(dt, t); cur.picnic?.update(dt, t); cur.sign?.update(dt, t); const dark = hour === 'noite' ? 1 : smooth(0.35, 0.95, 1 - homeFresh); cur.stars.update(dt, t, world.quaternion, dark);
    cur.moons.root.visible = !mirrored && !birth; cur.moons.update(dt, t, dark, close);
    // De perto e de bom humor, uma borboleta pousa na florzinha da cabeça dele.
    cur.life.root.visible = !mirrored; cur.life.update(dt, t, { fresh: localFresh, night: hour === 'noite', dark, near: close, calm: !!booked || mirrored || !!birth, head: meeting === 'amigo' && !cur.friend.asleep && !joy ? world.worldToLocal(cur.friend.crown(a1)) : null });
    // O que ele está usando responde.
    if (using && !still && (beat += dt) > 1.5) { beat = 0; using.thing.pop = Math.max(using.thing.pop, 0.75); }
    // Chegou perto: a câmera acompanha.
    const near = meeting === null ? 0 : 1, to = VIEWS[petOf(meeting) ? 'bicho' : meeting] || VIEWS.lugar, k = still ? 1 : Math.min(1, dt * (dreamy ? 1.3 : 4.5));
    if (Math.abs(near - close) > 0.001 || (near && Math.abs(view.zoom - to.zoom) > 0.002)) {
      if (near) for (const n in view) view[n] = close < 0.02 ? to[n] : view[n] + (to[n] - view[n]) * k;
      close += (near - close) * k; layout();
    }
    if (meeting !== null) {
      const who = alive(), who_ = petOf(meeting), spot = who_ ? LOW : FACE;
      if (who) facing.premultiply(tmpQ.setFromUnitVectors(a1.copy(who).applyQuaternion(facing), spot)).normalize();
      // Se o morador passar na frente do bichinho, a câmera dá a volta.
      if (who_ && !still) {
        if (close > 0.8 && (peep += dt) > 1.1) { peep = 0; crouch(who_, true); }
        a1.copy(cur.friend.dir).applyQuaternion(facing);
        const over = a1.z - spot.z + 0.03;
        if (over > 0 && Math.abs(a1.x) < 0.11) facing.premultiply(tmpQ.setFromAxisAngle(spot, (a1.x < 0 ? -1 : 1) * Math.min(dt * 2.4, over * 14 * dt + dt * 0.3))).normalize();
      }
      spin.slerp(facing, still ? 1 : Math.min(1, dt * (dreamy ? 1.4 : 4)));
    }

    // De perto, as nuvens que tapariam a vista se recolhem.
    if (close > 0 || cur.puffs.some(c => c.k < 1)) {
      cur.puffs.forEach((c, i) => {
        const hide = close > 0.02 && meeting !== null && a1.copy(c.dir).applyQuaternion(cur.drift.quaternion).applyQuaternion(world.quaternion).z > 0.12;
        c.k = clamp01(c.k + (hide ? -1 : 1) * (still ? 1 : dt * 2.2));
        cur.clouds.setMatrixAt(i, tmpM.compose(c.at, c.q, a2.setScalar(Math.max(0.001, c.s * smooth(0, 1, c.k)))));
      });
      cur.clouds.instanceMatrix.needsUpdate = true;
    }

    for (const o of cur.things) {
      o.pop = Math.max(0, o.pop - dt / 0.6);
      const p = still ? 0 : Math.sin((1 - o.pop) * Math.PI * 3) * o.pop * 0.14;
      if (o.grow < 1) o.grow = Math.min(1, o.grow + dt / 0.75);
      const up = o.grow < 1 ? o.baseScale * back(o.grow) : o.baseScale;
      o.scale.set(up * (1 - p * 0.6), up * (1 + p), up * (1 - p * 0.6));
      // Só gasta energia com o que está do lado de cá.
      if (!still && a1.copy(o.info.dir).applyQuaternion(world.quaternion).z > -0.35) o.tick(t, localFresh(o.info.dir));
    }

    world.updateMatrixWorld(true);
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 1.7);
      const e = mix(flight.t, smooth(0, 1, flight.t), 0.5);
      path(e, a1); path(Math.min(1, e + 0.012), a2);
      plane.position.copy(a1); if (a2.distanceToSquared(a1) > 1e-8) plane.lookAt(a2);
      plane.rotateZ(Math.sin(e * 9) * 0.35); plane.scale.setScalar(mix(1.5, 0.75, e));
      for (let i = 0; i < 16; i++) { const k = e - (i + 2) * 0.016; path(Math.max(0, k), a2); trail.setMatrixAt(i, tmpM.makeScale(1, 1, 1).scale(a1.setScalar(k > 0 && i % 2 === 0 ? 1 - i / 18 : 1e-4)).setPosition(a2)); }
      trail.instanceMatrix.needsUpdate = true;
      if (flight.t === 1) land_();
    }
    cur.petals.visible = !!burst;
    if (burst) {
      burst.t += dt / 2.6;
      cur.petals.info.forEach((p, i) => {
        const k = clamp01((burst.t - p.late * 0.3) / 0.8), out = p.out * (1 - (1 - k) ** 2.2);
        a1.set(Math.cos(p.a) * out, 0.18 + p.up * Math.sin(k * Math.PI * 0.8) - k * k * 0.5, Math.sin(p.a) * out);
        cur.petals.setMatrixAt(i, tmpM.compose(a1, tmpQ.setFromAxisAngle(UP, p.turn + t * 3), a2.setScalar(Math.max(1e-4, Math.sin(clamp01(k * 1.02) * Math.PI) * 1.5))));
      });
      cur.petals.instanceMatrix.needsUpdate = true;
      if (burst.t > 1.2) burst = null;
    }
  };

  // ---------- provador: a foto de cada opção de roupa ----------
  // Usa um cantinho da mesma tela antes do quadro de verdade, então ninguém vê acontecer.
  const dolls = new Map();
  let booth = null;
  const snap = () => {
    if (!booth) {
      const stage = new THREE.Scene(), light = new THREE.DirectionalLight('#fff3df', 2.5), back = new THREE.DirectionalLight('#cfe4ff', 0.9);
      light.position.set(0.9, 1.5, 1.7); back.position.set(-1, 0.8, -1.4);
      stage.add(new THREE.HemisphereLight('#fff4f2', '#e8b3a4', 1.6), light, back);
      booth = { stage, mat: P.paint(), lens: new THREE.PerspectiveCamera(20, 1, 0.05, 5) };
    }
    const [key, { look: worn, head, piece, px, done }] = dolls.entries().next().value, big = Math.min(px, canvas.width, canvas.height), { stage, lens } = booth;
    dolls.delete(key);
    let doll;
    if (piece) {
      // Peça da casa: a câmera se afasta até caber tudo.
      const { bits, from, near } = sample(piece.part, piece.value || (piece.part === 'papel' && indoors?.print), piece.casa, cur.tone), mesh = P.solid(booth.mat, ...(bits.length ? bits : [P.part(P.box(0.2, 0.2, 0.2), '#ffffff', [0, 0, 0], [0, 0, 0], 1e-6)])); mesh.geometry.computeBoundingSphere(); const { center, radius } = mesh.geometry.boundingSphere;
      doll = { root: mesh, free: () => mesh.geometry.dispose() }; stage.add(mesh);
      lens.position.set(...from).normalize().multiplyScalar((near || radius) / Math.sin(Math.PI / 18) * 0.94).add(center); lens.lookAt(center);
    } else {
      doll = createDoll(booth.mat, cur.tone, cur.recipe.things[0]?.kind, worn);
      doll.root.rotation.y = head ? -0.42 : -0.3; stage.add(doll.root);
      const tall = head ? Math.max(0, doll.lift - 0.012) : 0;
      lens.position.set(0, head ? 0.18 + tall * 0.5 : 0.13, head ? 0.68 + tall * 3 : 0.82); lens.lookAt(0, head ? 0.135 + tall * 0.45 : 0.096, 0);
    }
    renderer.setScissorTest(true); renderer.setScissor(0, 0, big / quality, big / quality); renderer.setViewport(0, 0, big / quality, big / quality);
    renderer.render(stage, lens);
    const out = Object.assign(document.createElement('canvas'), { width: px, height: px });
    out.getContext('2d').drawImage(canvas, 0, canvas.height - big, big, big, 0, 0, px, px);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, size.w, size.h);
    stage.remove(doll.root); doll.free(); done(out);
  };

  const endBirth = () => { if (!birth) return; world.scale.setScalar(1); cur.house.scale.setScalar(1); cur.mailbox.scale.setScalar(1); cur.fest?.root.scale.setScalar(1); cur.friend.root.scale.setScalar(birth.size); cur.friend.root.visible = true; sprout = Infinity; birth = null; dirty = true; };

  let last = 0, slow = 0, raf = 0, active = true, odd = false, onFrame = () => {};
  const paint = () => { if (indoors) renderer.render(indoors.scene, indoors.camera); else renderer.render(scene, camera); };
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (!cur) return;
    // Parado, 30 quadros por segundo bastam e poupam bateria. Um minuto e meio sem ninguém mexer, 20. Em tela de 120, no máximo 60.
    const calm = indoors ? !(indoors.busy || idle < 0.5 || target !== global) : !(wave || birth || flight || meeting !== null || close > 0.01 || burst || glide || joy || cur.stars.busy || cur.life.busy || inertia.x || inertia.y || idle < 0.5 || Math.abs(target - global) > 0.0004), gap = (now - last) / 1000;
    if (gap < (calm ? (idle > 90 && !dreamy ? 0.047 : 0.03) : 0.0105)) return;
    last = now;
    step(Math.min(0.25, Math.max(0.001, gap)));
    // Sombra é metade do trabalho: parado, ela pode atualizar em quadros alternados.
    if (dolls.size) snap();
    if (!calm || (odd = !odd)) renderer.shadowMap.needsUpdate = true;
    paint();
    onFrame();
    // Aparelho engasgando: baixa a nitidez antes de perder a fluidez.
    if (gap < 0.3) slow = slow * 0.95 + (gap > (calm ? 0.045 : 0.03) ? 1 : 0) * 0.05;
    if (slow > 0.7 && quality > 1 && !booked) { quality = Math.max(1, quality - 0.5); renderer.setPixelRatio(quality); sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; slow = 0; renderer.shadowMap.needsUpdate = true; }
  };
  const run = () => { cancelAnimationFrame(raf); if (active && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', run);
  run();

  const nth = (key, name, count) => { const n = typeof key === 'string' && key.startsWith(name) ? Number(key.slice(name.length)) : -1; return n >= 0 && n < count ? n : null; };
  const starOf = key => nth(key, 'estrela:', cur.stars.count), moonOf = key => nth(key, 'lua:', cur.moons.count);
  // Poses do postal. held: o instante do gesto que vale quando o movimento está reduzido.
  const POSES = [['wave', 0.14], ['cheer', 0.24], ['sit', 1], ['dance', 0.3]], pose = i => ({ name: POSES[i % POSES.length][0], held: POSES[i % POSES.length][1], cam: true, dur: 9e9 });
  const allSpots = () => ({ ...cur.fest?.spots, ...cur.feast?.spots, ...cur.bond?.spots, ...cur.garden?.spots, ...cur.capsule?.spots, ...cur.picnic?.spots, ...cur.sign?.spots, ...cur.pack?.spots, caixa: [cur.mailbox, 0.27], ...(cur.guest && { visita: [cur.guest.root, 0.36] }) });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  return {
    run(on) { if (on !== active) { active = on; run(); } },
    get settled() { return indoors ? indoors.settled : !glide && (meeting === null || close > 0.9); }, set onSky(fn) { onSky = fn; }, set onDoing(fn) { onDoing = fn; }, set onFrame(fn) { onFrame = fn; },
    show(recipe, tone, fresh, birthday, extra = {}) {
      if (!extra.keep) this.home(null);
      ({ bond = null, season = null, soon = null, look = null, garden = null, capsule = null, town = null, pets = null, picnic = null, moons = null } = extra); mirrored = false; guest = null; seated = !!extra.keep;
      const stay = extra.keep && cur && !still;
      endBirth(); wave = flight = burst = glide = null; meeting = null; if (!stay) close = 0; plane.visible = trail.visible = false; joy = flag = 0;
      build(recipe, tone); if (bond?.level) dressBond(); if (garden) dressGarden(); if (capsule) dressCapsule(); if (picnic) dressPicnic(); if (town) dressTown(); if (pets) dressPack(); if (season) dressFest(); if (soon !== null) dressParty(); if (moons) cur.moons.set(moons);
      global = target = fresh; field.uFrom.value = field.uTo.value = fresh; field.uWave.value = 10;
      partyOn = birthday; party = birthday ? 1 : 0;
      inertia = { x: 0, y: 0 }; dirty = true; zoom = 1; layout();
      // Mesmo planeta com um cantinho a mais: a câmera sai de onde estava.
      if (stay) goTo(poseFor(HOME), 1.1); else spin.copy(poseFor(HOME));
      if (dreamy) rotate(-0.55, 0);
    },
    // A câmera volta pra frente do mundim, de onde quer que esteja.
    back() { if (indoors) return; meeting = null; inertia = { x: 0, y: 0 }; zoom = 1; goTo(poseFor(HOME), 0.9); },
    // O planeta balança de leve pros lados. a: o ângulo a partir de onde a câmera estava. k: o tamanho dele, 1 é o de sempre.
    sway(a, k = 1) { if (!still && meeting === null && !glide) rotate(a - swayed, 0); swayed = a; if (zoom !== k) { zoom = k; layout(); } },
    // Modo sonho ligado ou não. Com movimento reduzido nada gira.
    dream(on) { dreamy = on && !still; },
    // Um mundim novinho. done: quando quem mora lá aparece.
    birth(done) {
      if (still) { done(); return; }
      birth = { t: 0, size: cur.friend.root.scale.x, hello: false, done }; sprout = 0; dirty = true;
      world.scale.setScalar(1e-3);
    },
    // Retrato parado, com fundo transparente, pro céu e pras listas. Quem chama precisa dar outro show() depois.
    photo(recipe, tone, fresh, birthday, px, extra) {
      const was = hour, big = Math.round(px * 1.5);
      hour = 'dia';
      fine = 26; this.show(recipe, tone, fresh, birthday, extra); fine = 0;
      renderer.setPixelRatio(1); this.resize(big, big, { cx: big / 2, cy: big * 0.556, w: big, h: big * 0.79 });
      disc.visible = cur.drift.visible = cur.stars.root.visible = air.visible = false;
      // De longe, casa e morador precisam ser maiores pra dar pra ver.
      cur.house.scale.setScalar(1.3); cur.friend.root.scale.multiplyScalar(1.5); cur.bond?.pet?.root.scale.multiplyScalar(1.5); cur.bond?.enlarge(1.3); cur.pack?.enlarge(1.5);
      cur.gloom.position.y = 0.5; cur.balloons.position.y = 0.38;
      plain = true; for (let i = 0; i < 12; i++) step(0.1); plain = false; cur.life.root.visible = false; renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
      const paper = n => Object.assign(document.createElement('canvas'), { width: n, height: n }), out = paper(px), full = paper(big), pen = full.getContext('2d', { willReadFrequently: true });
      pen.drawImage(canvas, 0, 0, big, big);
      out.getContext('2d').drawImage(full, ...fit(pen.getImageData(0, 0, big, big).data, big, out), 0, 0, px, px);
      disc.visible = air.visible = true; hour = was; renderer.setPixelRatio(quality);
      return out;
    },
    setFresh(f) { if (wave) { wave = null; field.uFrom.value = field.uTo.value = global; field.uWave.value = 10; } target = f; },
    setBirthday(on) { partyOn = on; },
    setHour(h) { if (h !== hour) { hour = h; dirty = !!cur; indoors?.setHour(h); } },
    resize(w, h, free) { size = { w, h }; area = free; renderer.setSize(w, h, false); layout(); indoors?.resize(size, area); },
    zoomBy(k) { if (indoors) { indoors.zoomBy(k); return; } zoom = Math.max(0.8, Math.min(2.2, zoom * k)); layout(); },
    // from: ponto da tela de onde o recado sai.
    sayHi(from, done) {
      if (indoors) { indoors.sayHi(from, done); return; }
      zoom = 1; layout(); meeting = null; goTo(poseFor(HOME), 0.8);
      if (still) { flight = { done }; land_(); return; }
      ndc.set((from.x / size.w) * 2 - 1, 1 - (from.y / size.h) * 2);
      const a = V(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position).normalize();
      a.multiplyScalar((distance - 2.1) / -a.z).add(camera.position);
      flight = { t: 0, a, b: V(-1.35, -0.35, 2.0), c: V(-0.75, 1.75, 1.5), done };
      plane.visible = trail.visible = true;
    },
    bloom(to = 1) { target = to; if (still || indoors) return; field.uFrom.value = global; field.uTo.value = to; field.uWave.value = 0; wave = { t: 0, from: global, to }; },
    // Visita a um cantinho: a câmera chega perto e o morador pula até lá pra usar.
    // born: acabou de nascer, brota do chão.
    focus(i, born = false) { const o = cur.things[i]; if (born && !still) o.grow = -0.45; meeting = i; glide = null; inertia = { x: 0, y: 0 }; zoom = 1; facing.copy(poseFor(o, SPOT)); o.pop = 1; cur.friend.visit(o); },
    // Toque no morador: a câmera chega perto e ele responde.
    meet() { if (indoors) return indoors.meet(); meeting = 'amigo'; glide = null; inertia = { x: 0, y: 0 }; zoom = 1; lookAt(cur.friend.dir); return cur.friend.meet(); },
    // Outras coisas pra ver de perto: árvore das conversas, bichinho, casa, enfeite da época.
    see(key) {
      if (indoors) return indoors.see(key);
      glide = null; inertia = { x: 0, y: 0 }; zoom = 1;
      const star = starOf(key); if (star !== null) { meeting = null; goTo(poseFor(HOME), 1.1); cur.stars.poke(star); return true; }
      // A lua mora no céu: a câmera não precisa se mexer.
      const moon = moonOf(key); if (moon !== null) { meeting = null; cur.moons.poke(moon); return true; }
      const spots = allSpots(), o = spots[key]?.[0];
      if (!o) return false;
      if (petOf(key)) { meeting = key; crouch(petOf(key)); petOf(key).pet(); }
      else if (key === 'visita') { meeting = key; lookAt(cur.guest.dir, cur.friend.dir); cur.guest.meet(); }
      else if (key === 'capsula') { meeting = key; const { dir } = cur.capsule; facing.copy(poseFor({ quaternion: cur.place.stand(dir, TURN) }, BED)); cur.capsule.poke(); }
      else if (key === 'pique') { meeting = key; facing.copy(poseFor({ quaternion: cur.place.stand(cur.picnic.dir, LAID) }, BED)); cur.picnic.poke(); }
      else if (key === 'placa') { meeting = key; facing.copy(poseFor({ quaternion: cur.place.stand(cur.sign.dir, FRONT) }, BED)); cur.sign.poke(); }
      else if (key === 'caixa') { meeting = key; lookAt(cur.mailbox.position.clone().normalize(), null, BED, [cur.friend.dir, cur.guest?.dir].filter(Boolean), poseFor(cur.mailbox, BED)); }
      else if (key === 'balao') { meeting = key; lookAt(cur.bond.balloon.dir); }
      else if (key === 'arvore' || key === 'enfeite' || key in (cur.feast?.spots || {})) { meeting = key; facing.copy(poseFor(o, SPOT)); }
      else if (key.startsWith('flor:')) {
        // Quem mora ali vem regar, do lado que tiver espaço.
        const { near } = cur.place, side = [near(-0.06, 0.37), near(-0.5, 0.3), near(-0.13, 0.55)].map(at => [cur.blocks.reduce((s, [dir, r]) => s + (dir === cur.garden.dir ? 0 : Math.max(0, r + 0.07 - dir.angleTo(at))), 0), at]).reduce((a, b) => b[0] < a[0] - 0.01 ? b : a)[1];
        const came = cur.friend.tend(side, cur.garden.dir);
        meeting = 'jardim'; const aim = cur.garden.dir.clone().lerp(side, came ? 0.24 : 0).normalize();
        lookAt(aim, null, BED, [came ? side : cur.friend.dir, cur.guest?.dir].filter(Boolean), poseFor({ quaternion: cur.place.stand(aim, -0.35) }, BED), cur.garden.dir); cur.garden.poke(key);
      }
      else if (key === 'torre' || key === 'varal') { meeting = 'casa'; facing.copy(poseFor(HOME, FOCUS)); }
      else { meeting = null; goTo(poseFor(HOME), 1.1); }
      return true;
    },
    // next: { level, days, pet }. born: a chave do que acabou de chegar, ou true quando só nasceu mais uma luzinha.
    setBond(next, born = null) { const same = JSON.stringify(next) === JSON.stringify(bond); bond = next; if (!cur || (same && cur.bond)) return; dressBond(); if (typeof born === 'string') cur.bond?.born(born); if (born) cur.bond?.lit(); },
    // A caixa de correio: 'nova' com carta esperando, 'lida' ou null.
    setPost(next, jump = false) { post = next; if (jump) flag = seen = next === 'nova' ? 1 : 0; },
    // As flores das lembranças: [{ id, kind, tint, at }]. born: a que acabou de nascer.
    setGarden(next, born = null) { if (cur && JSON.stringify(next) !== JSON.stringify(garden)) { garden = next; dressGarden(); } if (born) cur?.garden?.born(born); },
    // A cápsula do tempo do quintal. born: acabou de ser enterrada.
    setTown(next) { if (!cur || next === town) return; town = next; dressTown(); cur.sign?.born(); },
    setCapsule(next, born = false) { if (!cur) return; if (JSON.stringify(next) !== JSON.stringify(capsule)) { capsule = next; dressCapsule(); } if (born) cur.capsule?.born(); },
    // A toalha do rolê. born: acabou de ser marcado.
    setPicnic(next, born = false) { if (!cur) return; if (JSON.stringify(next) !== JSON.stringify(picnic)) { picnic = next; dressPicnic(); } if (born) cur.picnic?.born(); },
    // Os bichos de verdade. born: a posição de quem acabou de chegar.
    setPets(next, born = -1) { if (!cur) return; if (JSON.stringify(next) !== JSON.stringify(pets)) { pets = next; dressPack(); } if (born >= 0) cur.pack?.born(born); },
    // Quem veio de visita, ou null. A mesma pessoa continua de onde estava.
    setGuest(next) { if (JSON.stringify(next) === JSON.stringify(guest) && !!cur?.guest === !!next) return; seated ||= guest?.id === next?.id; guest = next; if (cur) dressGuest(); },
    // Vontades realizadas: [{ text, when }]. born: a última acabou de acontecer e sai voando de cima de quem mora aqui.
    setStars(list, born = false) { if (cur) cur.stars.set(list, born ? cur.friend.root.position.clone().multiplyScalar(1.28) : null); },
    // As luas: [{ hue, small }]. born: a posição de quem acabou de chegar.
    setMoons(next, born = -1) { if (!cur || (born < 0 && JSON.stringify(next || []) === JSON.stringify(moons || []))) return; moons = next; cur.moons.set(next, born); },
    // Com a vontade na tela, os pensamentos de figurinha esperam.
    hush(on) { if (cur) cur.friend.hush = on; },
    // Vocês se falaram hoje: arco-íris de dia, aurora de noite. now: já estava lá quando a pessoa chegou.
    setToday(on, now = false) { if (!cur) return; cur.life.today = on; if (now) cur.life.settle(); }, set onComet(fn) { onComet = fn; },
    setSeason(next) { if (next === season && (!season || cur?.fest)) return; season = next; if (cur) { dressFest(); if (cur.guest) { seated = true; dressGuest(); } } },
    setSoon(next) { if (next === soon) return; soon = next; if (cur) dressParty(); },
    // Ganhou presente: comemora de perto, com pétalas.
    thank() { const now = this.meet(); if (indoors) { indoors.cheer(); return now; } cur.friend.cheer(); joy = 1; burst = still ? null : { t: 0 }; return now; },
    // Chegar na porta: a câmera mergulha na casa. Quem chama abre o lado de dentro em seguida.
    knock() { if (indoors || mirrored) return; endBirth(); glide = null; inertia = { x: 0, y: 0 }; zoom = 1; meeting = 'porta'; facing.copy(poseFor(HOME, FOCUS)); },
    // Dentro de casa. next: { likes, gifts, frames }. quiet: a mesma visita com uma coisa nova, sem a entrada de cena. null volta pro planeta, saindo pela porta.
    // hop: a peça que acabou de mudar na decoração.
    home(next, quiet = false, hop = null) {
      if (!next && !indoors) return;
      const was = indoors, state = quiet && hop !== null ? was?.state : null; indoors = null; was?.free(); dirty = true; meeting = null; doing = null;
      if (next) {
        endBirth(); if (wave) { global = target = wave.to; field.uFrom.value = field.uTo.value = global; field.uWave.value = 10; }
        wave = flight = burst = glide = null; plane.visible = trail.visible = false; joy = flag = 0; close = 0; idle = 0;
        indoors = createHome({ ...next, tone: cur.tone, seed: cur.recipe.seed, petals: cur.recipe.petals, look, hat: m => hatFor(season, m), bond, pets, season, birthday: partyOn, soon, still, was: state, guest });
        indoors.resize(size, area); indoors.enter(global, hour, quiet); if (hop) indoors.hop(hop); mood(global);
      } else { spin.copy(poseFor(HOME)); if (!still) { Object.assign(view, VIEWS.porta); close = 1; } }
      layout(); renderer.shadowMap.needsUpdate = true;
    },
    get lamp() { return !!indoors?.lamp; }, hop(key) { indoors?.hop(key); },
    // Troca a roupa de quem mora aqui, com uma voltinha pra mostrar.
    dress(next) { look = next; if (!cur) return; cur.friend.dress(look); indoors?.dress(look); if (meeting === 'espelho') cur.friend.twirl(); },
    // Espelho: a câmera fica de frente pro morador e arrastar gira ele, não o planeta.
    mirror(on) {
      if (on === mirrored || !cur) return;
      mirrored = on; endBirth(); cur.friend.pose(on, cur.place.near(0.0, 0.26));
      if (on) { meeting = 'espelho'; glide = null; inertia = { x: 0, y: 0 }; zoom = 1; lookAt(cur.place.near(0.0, 0.26)); }
      else { dolls.clear(); meeting = null; goTo(poseFor(HOME), 1.1); }
      // O que ficaria entre a câmera e ele sai da frente enquanto o espelho está ligado.
      for (const o of cur.things) { const v = o.info.dir.clone().applyQuaternion(facing); o.visible = !(on && v.z > FACE.z && Math.abs(v.x) < 0.5 && v.y > 0); }
      if (cur.bond?.pet) cur.bond.pet.root.visible = !on; if (cur.pack) cur.pack.root.visible = !on;
    },
    twirl() { cur.friend.twirl(); },
    // Estúdio do postal: a mesma cena desenhada no tamanho do cartão, sempre florida e com ele posando na frente de casa.
    // next: { w, h, area, onSky, onFrame }. null devolve tudo como estava.
    studio(next) {
      if (!cur || !!next === !!booked) return;
      if (next) {
        endBirth(); this.leave(); meeting = wave = flight = burst = glide = null; plane.visible = trail.visible = false; joy = flag = close = 0; zoom = 1; inertia = { x: 0, y: 0 };
        booked = { size, area, hour, fresh: target, onSky, onFrame, friend: cur.friend.root.scale.x };
        ({ onSky, onFrame } = next); global = target = 1;
        cur.friend.root.scale.multiplyScalar(1.4); cur.house.scale.setScalar(1.12);
        if (!next.film) cur.friend.pose('postal', cur.place.near(0.02, 0.31), pose(0));
        // A cápsula é segredo: não sai na foto que vai pra própria pessoa.
        if (cur.capsule) cur.capsule.root.visible = false;
        renderer.setPixelRatio(1); this.resize(next.w, next.h, next.area);
      } else {
        ({ onSky, onFrame, hour } = booked); global = target = booked.fresh; zoom = 1;
        cur.friend.root.scale.setScalar(booked.friend); cur.house.scale.setScalar(1); cur.friend.pose(false); if (cur.capsule) cur.capsule.root.visible = true;
        renderer.setPixelRatio(quality); this.resize(booked.size.w, booked.size.h, booked.area); booked = null;
      }
      field.uFrom.value = field.uTo.value = global; field.uWave.value = 10; dirty = true; spin.copy(poseFor(HOME));
      this.redraw();
    },
    // Postal de uma vez só, sem o estúdio ao vivo. use recebe a tela já desenhada e, na volta, tudo está como antes, até dentro de casa.
    snapshot({ w, h, area: free, hour: at, turn = 0, onSky: sky }, use) {
      const room = indoors, { held } = pose(turn); indoors = null;
      this.studio({ w, h, area: free, onSky: sky, onFrame: () => {} }); this.setHour(at);
      // Com rolê marcado, o planeta vira um tico pra toalha aparecer ao lado do morador.
      if (cur.picnic) rotate(-0.2, -0.1);
      // Tempo de ele chegar no lugar, e depois de entrar na pose.
      for (let i = 0; i < 16; i++) step(0.1);
      this.pose(turn); for (let i = 0; i < 4; i++) step((held + 0.2) / 4);
      onFrame = () => use(canvas); this.redraw(); onFrame = () => {};
      this.studio(null); indoors = room; if (room) this.redraw();
    },
    // Desenha já, fora da vez. Serve pra copiar a tela na mesma hora.
    redraw() { step(1e-4); renderer.shadowMap.needsUpdate = true; paint(); onFrame(); },
    pose(i) { cur.friend.act(pose(i)); },
    // Uma foto maior da cena do estúdio. use recebe a tela já desenhada.
    enlarge(w, h, free, use) { const { size: s, area: a } = { size, area }, was = onFrame; onFrame = () => use(canvas); this.resize(w, h, free); this.redraw(); onFrame = was; this.resize(s.w, s.h, a); this.redraw(); },
    // Fotos das opções do guarda-roupa e da decoração: [{ key, look, head }] ou [{ key, piece: { part, value, casa } }]. Sai uma por quadro, junto do desenho normal, e um pedido novo troca o que faltava do anterior. head: só a cabeça.
    dolls(list, px, done) { dolls.clear(); for (const it of list) dolls.set(it.key, { ...it, px, done: pic => done(it.key, pic) }); },
    leave() { if (indoors) { indoors.leave(); return; } if (meeting === null || mirrored) return; const back = !!alive() || meeting === 'casa' || meeting === 'jardim'; meeting = null; if (back) goTo(poseFor(HOME), 1.1); },
    goHome() { meeting = null; goTo(poseFor(HOME)); },
    drag(dx, dy) { if (indoors) { idle = 0; indoors.drag(dx, dy); return; } if (mirrored) { cur.friend.turn(dx * 0.012); return; } if (dx || dy) meeting = null; glide = null; idle = 0; rotate(dx / scale, dy / scale); inertia = { x: 0, y: 0 }; },
    fling(vx, vy) { if (indoors) { indoors.fling(vx); return; } if (!still && !mirrored) inertia = { x: Math.max(-6, Math.min(6, vx / scale)), y: Math.max(-6, Math.min(6, vy / scale)) }; },
    nudge(dx, dy) { if (indoors) { idle = 0; indoors.nudge(dx); return; } if (mirrored) { cur.friend.turn(dx * 1.5); return; } goTo(spin.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(UP, dx)).premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dy)), 0.25); },
    // Qual objeto está debaixo do dedo? O planeta tapa o que está do outro lado.
    pick(x, y) {
      if (indoors) return indoors.pick(x, y) ?? -1;
      // Lua passando na frente: ela está mais perto do dedo do que tudo.
      for (let i = cur.moons.count; i--;) { const s = this.spot(`lua:${i}`, 0); if (s && Math.hypot(s.x - x, s.y - y) < Math.max(20, 0.13 * scale)) return `lua:${i}`; }
      const at = this.spotFriend(0.12);
      if (at && Math.hypot(at.x - x, at.y - y) < Math.max(26, 0.16 * scale)) return 'morador';
      const mate = cur.guest && this.spot('visita', 0.12);
      if (mate && Math.hypot(mate.x - x, mate.y - y) < Math.max(26, 0.15 * scale)) return 'visita';
      ray.setFromCamera(ndc.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
      // Bichos perto um do outro: vale o que está mais perto do dedo.
      let paw = null, close = Math.max(20, 0.1 * scale);
      for (const key of ['bicho', ...(pets || []).map((_, i) => `bicho:${i}`)]) { const s = petOf(key) && this.spot(key, pets?.[key.slice(6)]?.kind === 'peixe' ? 0.19 : 0.09), d = s ? Math.hypot(s.x - x, s.y - y) : Infinity; if (d < close) { close = d; paw = key; } }
      if (paw) return paw;
      const buried = cur.capsule && this.spot('capsula', 0.04);
      if (buried && Math.hypot(buried.x - x, buried.y - y) < Math.max(20, 0.09 * scale)) return 'capsula';
      const box = this.spot('caixa', 0.13);
      if (box && Math.hypot(box.x - x, box.y - y) < Math.max(20, 0.1 * scale)) return 'caixa';
      const more = { arvore: cur.bond?.tree, balao: cur.bond?.balloon, enfeite: cur.fest?.spots.enfeite?.[0], casa: cur.house, placa: cur.sign?.root, pique: cur.picnic?.root, ...Object.fromEntries(Object.entries(cur.feast?.spots || {}).map(([k, v]) => [k, v[0]])) }, named = Object.entries(more).filter(([, o]) => o);
      for (let i = cur.stars.count; i--;) { const s = this.spot(`estrela:${i}`, 0); if (s && Math.hypot(s.x - x, s.y - y) < Math.max(18, 0.075 * scale)) return `estrela:${i}`; }
      // As flores são miúdas: vale a mais perto do dedo.
      let petal = null, least = Math.max(15, 0.05 * scale);
      for (const key in cur.garden?.spots) { const s = this.spot(key, 0.05), d = s ? Math.hypot(s.x - x, s.y - y) : Infinity; if (d < least) { least = d; petal = key; } }
      if (petal) return petal;
      const hit = ray.intersectObjects([...cur.things, ...named.map(([, o]) => o), cur.root.children[0]], true)[0];
      if (!hit) return -1;
      for (let o = hit.object; o; o = o.parent) { if (o.info) return cur.things.indexOf(o); const own = named.find(([, q]) => q === o); if (own) return own[0]; }
      return -1;
    },
    spotFriend(up = 0.34) {
      if (indoors) return indoors.spotFriend();
      a2.copy(cur.friend.root.position).applyQuaternion(world.quaternion); a1.copy(a2).normalize();
      if (a1.z < 0.05) return null;
      a2.addScaledVector(a1, up).project(camera);
      // house: pra que lado a casa está dele na tela, em raios do planeta.
      const home = cur.house.getWorldPosition(a1).z > 0 ? (a1.project(camera).x - a2.x) / 2 * size.w / scale : null;
      return { x: (a2.x + 1) / 2 * size.w, y: (1 - a2.y) / 2 * size.h, house: home };
    },
    // Onde escrever o nome de um objeto na tela; null se ele está atrás.
    spot(i, up) {
      if (indoors) return indoors.spot(i, up);
      const star = starOf(i), moon = moonOf(i);
      if (star !== null || moon !== null) {
        if (moon !== null) { if (mirrored || close > 0.6) return null; cur.moons.where(moon, a1); } else cur.stars.where(star, a1).applyQuaternion(world.quaternion);
        if (a1.z < 0 && Math.hypot(a1.x, a1.y) < 1.02) return null;
        a1.y += up ?? (moon !== null ? 0.13 : 0.07); a1.project(camera);
        return { x: (a1.x + 1) / 2 * size.w, y: (1 - a1.y) / 2 * size.h };
      }
      const [o, high] = typeof i === 'number' ? [cur.things[i], 0.47] : allSpots()[i] || [];
      if (!o) return null;
      o.getWorldPosition(a1); a2.copy(a1).normalize();
      if (a2.z < (i === 'balao' ? -0.15 : 0.12)) return null;
      a1.addScaledVector(a2, up ?? high).project(camera);
      return { x: (a1.x + 1) / 2 * size.w, y: (1 - a1.y) / 2 * size.h };
    },
  };
};
