// Os objetos dos afazeres do dia: o que ele segura e o que aparece em volta (fogueira, pipa, bolhas, vela). O que combina com cada hora está em rotina.js.
import * as THREE from 'three';
import { smooth } from './receita.js';
import { ball, box, cyl, group, join, part, solid } from './pecas.js';

const TAU = Math.PI * 2, DARK = '#2a1c2e';
// Luz que soma sem mexer no fundo, que é transparente.
const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const lit = parts => new THREE.Mesh(join(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
const halo = (r, color, opacity) => { const m = new THREE.Mesh(ball(r, 18, 14), new THREE.MeshBasicMaterial({ color, opacity, ...GLOW })); m.renderOrder = 3; return m; };
const torus = (r, w, n = 18) => new THREE.TorusGeometry(r, w, 6, n);

export const TOOLS = {
  vassoura: mat => solid(mat, part(cyl(0.0032, 0.0032, 0.13, 8), '#c08650', [0, 0.02, 0]), part(cyl(0.006, 0.012, 0.012, 10), '#e8604c', [0, -0.045, 0]), part(cyl(0.011, 0.023, 0.034, 12), '#f0c465', [0, -0.066, 0], [0, 0, 0], [1, 1, 0.55])),
  escova: mat => solid(mat, part(cyl(0.0024, 0.0024, 0.05, 8), '#7fd0ff', [0.004, 0, 0], [0, 0, Math.PI / 2]), part(box(0.014, 0.007, 0.006, 0.0015), '#ffffff', [-0.018, 0.0035, 0]), ...[[-0.026, 0.004, 0.004, 0.0062], [-0.034, -0.001, 0.003, 0.0048], [-0.02, -0.006, 0.005, 0.0042]].map(([x, y, z, r]) => part(ball(r, 10, 8), '#ffffff', [x, y, z]))),
  argola: mat => solid(mat, part(cyl(0.0024, 0.0024, 0.036, 8), '#ff8fa3', [0, 0.004, 0]), part(torus(0.0105, 0.0024), '#ff8fa3', [0, 0.032, 0])),
  carta: mat => { const pen = solid(mat, part(cyl(0.0022, 0.0022, 0.03, 6), '#ffc24d', [0, 0.017, 0]), part(new THREE.ConeGeometry(0.0022, 0.005, 6), DARK, [0, 0, 0], [Math.PI, 0, 0])); pen.rotation.set(1.0, 0, -0.5); return Object.assign(group(solid(mat, part(box(0.05, 0.038, 0.004, 0.0015), '#b98a5a', [0, 0, -0.002]), part(box(0.043, 0.032, 0.003, 0.001), '#fffaf0', [0, 0, 0.0012]), ...[0.008, 0.001, -0.006].map((y, i) => part(box(i === 2 ? 0.016 : 0.028, 0.0018, 0.001, 0.0004), '#9aa6c9', [i === 2 ? -0.006 : 0, y, 0.0032])), ...[-1, 1].map(s => part(ball(0.0032, 8, 6), '#ff5d6c', [0.0125 + s * 0.0022, -0.0075, 0.003], [0, 0, 0], [1, 1, 0.4])), part(ball(0.0032, 8, 6), '#ff5d6c', [0.0125, -0.0105, 0.003], [0, 0, 0], [0.9, 1, 0.4])), pen), { pen }); },
  espeto: mat => solid(mat, part(cyl(0.0017, 0.0022, 0.068, 6), '#b0713f', [-0.009, 0.002, 0.028], [Math.PI / 2 - 0.05, 0, 0.3]), part(cyl(0.0095, 0.0095, 0.017, 12), '#fffaf2', [-0.019, 0.004, 0.062], [0, 0, Math.PI / 2 - 0.2]), part(cyl(0.0098, 0.0098, 0.005, 12), '#e9b77a', [-0.019, 0.0045, 0.062], [0, 0, Math.PI / 2 - 0.2])),
  lampiao: mat => group(
    solid(mat, part(torus(0.0095, 0.0014), DARK, [0, 0.004, 0]), part(new THREE.ConeGeometry(0.016, 0.01, 10), '#3a2a4a', [0, -0.008, 0]), part(cyl(0.0155, 0.0165, 0.005, 10), '#3a2a4a', [0, -0.041, 0]), ...[0, 1, 2, 3].map(i => part(cyl(0.0011, 0.0011, 0.028, 5), '#3a2a4a', [Math.cos(i * TAU / 4) * 0.0135, -0.026, Math.sin(i * TAU / 4) * 0.0135]))),
    Object.assign(lit([part(cyl(0.0112, 0.0118, 0.026, 12), '#ffd98a', [0, -0.026, 0]), part(ball(0.006, 8, 8), '#fffbe6', [0, -0.026, 0.008], [0, 0, 0], [1, 1.5, 0.7])])),
    Object.assign(halo(0.034, '#ffb65c', 0.3)).translateY(-0.026)),
};

// A poça de luz no chão, com a mesma curva do planeta.
const pool = (r, color) => {
  const rings = 5, seg = 28, pos = [], col = [], idx = [], c = new THREE.Color(color);
  for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) { const d = r * i / rings, a = j / seg * TAU, k = (1 - i / rings) ** 1.5; pos.push(Math.cos(a) * d, 0.009 - d * d * 0.8, Math.sin(a) * d); col.push(c.r * k, c.g * k, c.b * k); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)), new THREE.MeshBasicMaterial({ vertexColors: true, opacity: 0.55, ...GLOW }));
  m.geometry.setIndex(idx); m.renderOrder = 1;
  return m;
};
const flame = (h, ...at) => { const f = lit([part(ball(1, 12, 10), '#ff8a3c', [0, h * 0.5, 0], [0, 0, 0], [h * 0.3, h * 0.55, h * 0.3]), part(ball(1, 10, 8), '#ffd257', [0, h * 0.4, h * 0.13], [0, 0, 0], [h * 0.2, h * 0.38, h * 0.2]), part(ball(1, 8, 6), '#fff6cf', [0, h * 0.3, h * 0.24], [0, 0, 0], [h * 0.1, h * 0.2, h * 0.1])]); f.position.set(...at); return f; };

// Bolha de sabão: quase transparente no meio, com arco-íris na beirada.
const soap = () => {
  if (soap.map) return soap.map;
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 60);
  for (const [at, color] of [[0, '#ffffff14'], [0.55, '#e6f6ff30'], [0.8, '#d9c8ff80'], [0.92, '#ffd0ecd0'], [1, '#ffffff']]) g.addColorStop(at, color);
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 60, 0, TAU); x.fill();
  x.lineCap = 'round'; x.lineWidth = 7;
  for (const [color, from, to, r] of [['#ffffff', 3.5, 4.35, 43], ['#9fe8ffd0', 0.35, 1.05, 45], ['#fff2a8c0', 1.35, 1.8, 45]]) { x.strokeStyle = color; x.beginPath(); x.arc(64, 64, r, from, to); x.stroke(); }
  soap.map = new THREE.CanvasTexture(c); soap.map.colorSpace = THREE.SRGBColorSpace;
  return soap.map;
};

// Cada cena devolve { root, tick(t, eye) }. A origem é o pé dele, olhando pra frente (+z), nas medidas dele. eye: pra onde fica a câmera.
// Vista de cima, a altura some: o que voa vai também pra trás dele, que na tela é pra cima.
const above = eye => smooth(0.25, 0.85, eye.y);
const SETS = {
  fogueira(mat) {
    const base = solid(mat, ...Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8; return part(ball(0.0105, 8, 6), i % 2 ? '#a99cb4' : '#8f83a0', [Math.cos(a) * 0.036, 0.002, Math.sin(a) * 0.036], [0, a, 0], [1, 0.75, 0.9]); }), ...[0.2, 1.25, 2.3].map((a, i) => part(cyl(0.006, 0.0068, 0.056, 8), ['#8a5a3a', '#7a4d30', '#9a6844'][i], [0, 0.009 + i * 0.003, 0], [Math.PI / 2, 0, a])));
    const fires = [flame(0.052, 0, 0.012, 0), flame(0.034, -0.014, 0.01, 0.006), flame(0.03, 0.015, 0.01, 0.004)], light = pool(0.2, '#ff9d4a'), glow = halo(0.062, '#ff9a4a', 0.2), sparks = new THREE.InstancedMesh(ball(0.0024, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffcf70' }), 7), m = new THREE.Matrix4();
    sparks.frustumCulled = false; glow.position.y = 0.036;
    const root = group(base, ...fires, glow, light, sparks); root.scale.setScalar(1.3); root.position.set(0.026, -0.011, 0.124);
    return { root, tick(t) {
      fires.forEach((f, i) => { const k = 1 + Math.sin(t * (9 + i * 2.3) + i * 2) * 0.13 + Math.sin(t * 17 + i) * 0.05; f.scale.set(2 - k, k, 2 - k); f.rotation.z = Math.sin(t * 5 + i * 1.7) * 0.09; });
      glow.material.opacity = 0.2 + Math.sin(t * 11) * 0.025; light.material.opacity = 0.55 + Math.sin(t * 7.3) * 0.06;
      for (let i = 0; i < 7; i++) { const u = (t * 0.42 + i / 7) % 1; sparks.setMatrixAt(i, m.makeScale(1 - u, 1 - u, 1 - u).setPosition(Math.sin(i * 2.4 + u * 5) * (0.008 + u * 0.018), 0.04 + u * 0.13, Math.cos(i * 1.9 + u * 4) * 0.012)); }
      sparks.instanceMatrix.needsUpdate = true;
    } };
  },
  vela(mat) {
    const cup = solid(mat, part(cyl(0.017, 0.013, 0.008, 14), '#8fb7e8', [0, 0.004, 0]), part(cyl(0.0085, 0.0085, 0.022, 12), '#fffaf0', [0, 0.017, 0])), fire = flame(0.021, 0, 0.026, 0), light = pool(0.13, '#ffb65c'), glow = halo(0.032, '#ffb65c', 0.22); glow.position.y = 0.036;
    const root = group(cup, fire, light, glow); root.scale.setScalar(1.35); root.position.set(0.062, -0.006, 0.112);
    return { root, tick(t) { const k = 1 + Math.sin(t * 7) * 0.08; fire.scale.set(1, k, 1); fire.rotation.z = Math.sin(t * 3.1) * 0.08; glow.material.opacity = 0.22 + Math.sin(t * 9) * 0.02; } };
  },
  pipa(mat, tone) {
    const quad = (color, s, u) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.004, s * 0.036, 0, 0, 0, u * (u > 0 ? 0.036 : 0.05), 0], 3)); g.computeVertexNormals(); return part(g, color); };
    const sail = lit([quad('#ff6f7d', -1, 1), quad('#a793ff', 1, 1), quad('#a793ff', -1, -1), quad('#ff6f7d', 1, -1), ...[-1, 1].map(s => part(ball(0.0034, 8, 6), DARK, [s * 0.0095, 0.004, 0.005], [0, 0, 0], [0.85, 1.2, 0.5])), part(new THREE.TorusGeometry(0.0055, 0.0013, 5, 12, Math.PI), DARK, [0, -0.0015, 0.0055], [0, 0, Math.PI])]);
    sail.material.side = THREE.DoubleSide; sail.scale.setScalar(1.55);
    const bows = [0, 1, 2, 3].map(i => solid(mat, ...[-1, 1].map(s => part(ball(1, 8, 6), ['#8fc6ff', '#ffffff', '#ff8fa3', tone][i], [s * 0.009, 0, 0], [0, 0, s * 0.4], [0.0095, 0.0056, 0.003]))));
    const N = 14, wire = n => { const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); l.frustumCulled = false; return l; }, string = wire(N), tail = wire(5), root = group(sail, ...bows, string, tail);
    return { root, tick(t, eye) {
      const up = above(eye), x = 0.16 + Math.sin(t * 0.9) * 0.03, y = 0.31 + up * 0.07 + Math.sin(t * 1.3 + 1) * 0.022, z = -0.02 - up * 0.2, tip = -Math.atan2(eye.y, Math.max(0.05, eye.z)) * 0.85, lean = -0.2 + Math.cos(t * 0.9) * 0.2, hx = 0.073, hy = 0.131 + Math.sin(t * 2.2) * 0.004, hz = 0.019;
      sail.position.set(x, y, z); sail.rotation.set(tip, Math.sin(t * 1.7) * 0.25, lean); const cy = Math.cos(tip), cz = Math.sin(tip);
      const s = string.geometry.attributes.position;
      for (let i = 0; i < N; i++) { const u = i / (N - 1); s.setXYZ(i, hx + (x - hx) * u, hy + (y - hy) * u - Math.sin(u * Math.PI) * 0.022, hz + (z - hz) * u); }
      s.needsUpdate = true;
      const q = tail.geometry.attributes.position, dx = Math.sin(lean), dy = -Math.cos(lean); let px = x + dx * 0.076, py = dy * 0.076;
      q.setXYZ(0, px, y + py * cy, z + py * cz);
      bows.forEach((b, i) => { const w = Math.sin(t * 4 - i * 0.9) * 0.008 * (i + 1) * 0.6; px += dx * 0.025; py += dy * 0.022 - 0.003; b.position.set(px + w, y + py * cy, z + py * cz); b.rotation.set(tip, 0, lean + Math.cos(t * 4 - i * 0.9) * 0.4); q.setXYZ(i + 1, px + w, y + py * cy, z + py * cz); });
      q.needsUpdate = true;
    } };
  },
  bolhas() {
    const N = 11, all = Array.from({ length: N }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soap(), transparent: true, depthWrite: false })); s.renderOrder = 3; return s; });
    return { root: group(...all), tick(t, eye) {
      const up = above(eye);
      all.forEach((b, i) => {
        // Nasce na argola, cresce, sobe balançando e estoura.
        const u = (t * 0.13 + i / N) % 1, pop = smooth(0.955, 1, u), s = smooth(0, 0.14, u) * (0.036 + (i * 37 % 10) / 10 * 0.03) * (1 + pop * 0.45), side = i % 2 ? 1 : -0.55, wob = Math.sin(t * 5 + i) * 0.05;
        b.position.set(0.02 + side * u * (0.09 + (i % 3) * 0.028) + Math.sin(t * 1.1 + i * 2) * 0.012 * u, 0.103 + u * (0.2 + (i % 4) * 0.022), 0.088 + Math.sin(i * 1.3) * 0.035 * u - up * u * 0.2);
        b.scale.set(Math.max(1e-4, s * (1 + wob)), Math.max(1e-4, s * (1 - wob)), 1); b.material.opacity = 1 - pop; b.material.rotation = i * 1.1;
      });
    } };
  },
};

// O palco dos afazeres: monta cada cena na primeira vez que ela é usada e a encolhe quando acaba.
export const createStage = ({ mat, tone, still, size }) => {
  const root = new THREE.Group(), made = {}, base = new THREE.Matrix4(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), seen = new THREE.Vector3();
  let on = null, grown = 0;
  root.visible = false;
  return {
    root,
    // dir: onde ele está. ahead: pra onde olha. up: a altura do chão ali.
    open(name, dir, ahead, up) {
      if (!SETS[name]) return;
      made[name] ||= SETS[name](mat, tone); on = name; grown = still ? 1 : 0;
      root.add(made[name].root); for (const n in made) made[n].root.visible = n === name;
      root.position.copy(dir).multiplyScalar(1 + up - 0.003);
      z.copy(ahead).addScaledVector(dir, -ahead.dot(dir)).normalize(); x.crossVectors(dir, z).normalize();
      y.copy(dir); root.quaternion.setFromRotationMatrix(base.makeBasis(x, y, z));
    },
    close() { on = null; if (still) grown = 0; },
    update(dt, t, eye) {
      grown = Math.max(0, Math.min(1, grown + (on ? dt / 0.55 : -dt / 0.3)));
      root.visible = grown > 0.001;
      if (!root.visible) return;
      const k = smooth(0, 1, grown); root.scale.setScalar(size * Math.max(0.001, on ? k * (1 + Math.sin(k * Math.PI) * 0.12) : k));
      seen.set(eye.dot(x), eye.dot(y), eye.dot(z));
      for (const name in made) if (made[name].root.visible) made[name].tick(still ? 1.4 : t, seen);
    },
    // O chão claro embaixo do lampião, pra quem anda com ele.
    pool: () => pool(0.17, '#ffb65c'),
  };
};
