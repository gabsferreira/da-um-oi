// Os cantinhos: cada gosto vira um lugar inteiro no planeta, com chão, móveis, luz e alguma coisa que se mexe.
// Medidas locais: x pros lados, y pra cima, z pra frente. Um cantinho cabe num raio de 0.28.
import * as THREE from 'three';
import { ball, box, cyl, part, prism } from './pecas.js';

const { BoxGeometry, CircleGeometry, ConeGeometry, IcosahedronGeometry, LatheGeometry, SphereGeometry, TorusGeometry } = THREE;
export const SCALE = 1.22;
const R = 1.036 / SCALE, H = Math.PI / 2, TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z), n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
const CREAM = '#fff6e6', WOOD = '#b0713f', BARK = '#8a6242', RED = '#e8604c', GOLD = '#ffc83d', INK = '#2a1c2e', PINK = '#ff8fa3', GREEN = '#2f9a5f', TEAL = '#2f7f96', LILAC = '#8f73e0';
const FESTA = [RED, GOLD, '#37b38a', '#6aa8f0', PINK];

// ---------- pôr no lugar ----------
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Quaternion(), S = V(1, 1, 1);
const move = (parts, m) => parts.flat(Infinity).map(g => g.applyMatrix4(m));
// Num chão plano (palco, mesa).
const at = (x, y, z, yaw, ...parts) => move(parts, M.compose(V(x, y, z), Y.setFromAxisAngle(UP, yaw), S.setScalar(1)));
const curve = (x, z) => { const d = Math.hypot(x, z) || 1e-6, a = d / R; return V(x / d * Math.sin(a) * R, Math.cos(a) * R - R, z / d * Math.sin(a) * R); };
// No chão de verdade, que é redondo.
const put = (x, z, yaw, ...parts) => { const p = curve(x, z); return move(parts, M.compose(p, Q.setFromUnitVectors(UP, p.clone().setY(p.y + R).normalize()).multiply(Y.setFromAxisAngle(UP, yaw)), S.setScalar(1))); };
const big = (k, ...parts) => move(parts, new THREE.Matrix4().makeScale(k, k, k));

// ---------- chão ----------
const tiles = (cols, rows, s, color, y = 0.004) => n(cols * rows, i => { const x = i % cols, z = Math.floor(i / cols); return put((x - (cols - 1) / 2) * s, (z - (rows - 1) / 2) * s, 0, part(new BoxGeometry(s * 1.01, 0.014, s * 1.01), color(x, z), [0, y, 0])); });
const patch = (r, color, wobble = 0.08, y = 0.006) => {
  const rings = 5, seg = 30, pos = [], idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) {
    const a = j / seg * TAU, edge = r * (1 + wobble * (Math.sin(a * 3 + r * 40) * 0.6 + Math.sin(a * 5 + 1) * 0.4)), d = edge * i / rings, p = curve(Math.cos(a) * d, Math.sin(a) * d);
    pos.push(p.x, p.y + (i === rings ? -0.004 : y), p.z);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, color);
};
const deck = (w, d, k, a = WOOD, b = '#c08650') => n(k, i => part(box(w, 0.06, d / k * 0.97, 0.004), i % 2 ? a : b, [0, -0.006, -d / 2 + (i + 0.5) * d / k]));
const DECK = 0.024;

// ---------- móveis e enfeites ----------
const stool = (c = PINK) => [part(cyl(0.04, 0.036, 0.016, 18), c, [0, 0.062, 0]), part(cyl(0.008, 0.013, 0.056, 10), BARK, [0, 0.03, 0])];
const table = (c = CREAM, r = 0.07, h = 0.088) => [part(cyl(r, r, 0.012, 26), c, [0, h, 0]), part(cyl(0.009, 0.009, h, 10), BARK, [0, h / 2, 0]), part(cyl(0.03, 0.034, 0.01, 16), BARK, [0, 0.006, 0])];
const cup = (c = '#ffffff', drink = '#5b351f') => [part(cyl(0.015, 0.011, 0.024, 14), c, [0, 0.012, 0]), part(cyl(0.012, 0.012, 0.002, 12), drink, [0, 0.0235, 0])];
const pot = (c = '#cf7046', leaf = GREEN, k = 1) => [part(cyl(0.028 * k, 0.02 * k, 0.034 * k, 16), c, [0, 0.017 * k, 0]), ...n(5, i => { const a = i * 2.4; return part(ball(0.013 * k, 8, 6), i % 2 ? leaf : '#57b96a', [Math.cos(a) * 0.013 * k, (0.055 + (i % 3) * 0.009) * k, Math.sin(a) * 0.013 * k], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6], [0.75, 2.1, 0.45]); })];
const pole = (h, c = CREAM) => part(cyl(0.0055, 0.0075, h, 8), c, [0, h / 2, 0]);
const chair = c => [part(box(0.085, 0.05, 0.08, 0.018), c, [0, 0.04, 0]), part(box(0.085, 0.085, 0.03, 0.014), c, [0, 0.085, -0.036]), ...[-1, 1].map(s => part(box(0.022, 0.045, 0.075, 0.01), c, [s * 0.046, 0.062, 0.002])), ...[-1, 1].map(s => part(cyl(0.006, 0.006, 0.018, 8), BARK, [s * 0.03, 0.009, 0.025]))];
const cushion = c => part(ball(0.05, 18, 12), c, [0, 0.02, 0], [0, 0, 0], [1, 0.45, 1]);
const speaker = (h = 0.17) => [part(box(0.08, h, 0.07, 0.01), '#3a3046', [0, h / 2, 0]), ...[[0.26, 0.018], [0.66, 0.027]].flatMap(([k, r], i) => { const y = h * (1 - k); return [part(cyl(r, r, 0.006, 20), '#181320', [0, y, 0.035], [H, 0, 0]), part(cyl(r * 0.42, r * 0.42, 0.01, 14), i ? PINK : GOLD, [0, y, 0.036], [H, 0, 0])]; })];
export const rope = (a, b, sag, c = CREAM, r = 0.0018) => part(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(...a), V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2), V(...b)), 12, r, 4), c);
const along = (a, b, sag, k, f) => n(k, i => { const t = (i + 0.5) / k; return f([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], i, Math.atan2(-(b[2] - a[2]), b[0] - a[0])); });
export const flags = (a, b, sag, k = 7, colors = FESTA) => [rope(a, b, sag), ...along(a, b, sag, k, (p, i, yaw) => part(new ConeGeometry(0.015, 0.034, 3), colors[i % colors.length], [p[0], p[1] - 0.017, p[2]], [Math.PI, yaw, 0], [1, 1, 0.25]))];
export const bulbs = (a, b, sag, k = 7) => along(a, b, sag, k, (p, i) => part(ball(0.0085, 8, 6), ['#ffe9a8', '#ffd06b', '#fff3d0'][i % 3], [p[0], p[1] - 0.008, p[2]]));
const lampPost = (h = 0.26) => ({ set: [part(cyl(0.006, 0.01, h, 10), '#5a4a72', [0, h / 2, 0]), part(cyl(0.02, 0.024, 0.012, 14), '#5a4a72', [0, 0.006, 0]), part(new ConeGeometry(0.03, 0.02, 14), '#5a4a72', [0, h + 0.04, 0])], lit: [part(ball(0.02, 12, 10), '#ffe9a8', [0, h + 0.014, 0])] });
const note = c => [part(ball(0.013, 10, 8), c, [0, 0, 0], [0, 0, 0.4], [1.2, 0.85, 0.6]), part(box(0.0045, 0.045, 0.0045, 0.002), c, [0.0125, 0.022, 0]), part(box(0.018, 0.009, 0.0045, 0.002), c, [0.021, 0.042, 0], [0, 0, -0.45])];
const palm = (h = 0.26) => [...n(5, i => part(cyl(0.0105 - i * 0.0009, 0.0125 - i * 0.0009, h / 5 + 0.004, 10), i % 2 ? '#a9764a' : '#b9855a', [Math.sin(i / 5) * 0.045, h / 5 * (i + 0.5), 0], [0, 0, -0.2 - i * 0.03])),
  ...n(7, i => { const a = i / 7 * TAU, c = Math.cos(a), s = Math.sin(a); return part(ball(1, 10, 6), i % 2 ? '#2f9a5f' : '#48b46a', [0.045 + c * 0.055, h + 0.004, s * 0.055], [0, -a, -0.32], [0.068, 0.006, 0.02]); }), part(ball(0.013), '#7a4a2e', [0.055, h - 0.008, 0.013]), part(ball(0.012), '#8f5a38', [0.036, h - 0.01, 0.01])];
const parasol = (h, r, a, b) => [pole(h), ...n(8, i => part(new ConeGeometry(r, r * 0.55, 3, 1, false, i * TAU / 8, TAU / 8), i % 2 ? a : b, [0, h, 0])), part(ball(0.009), b, [0, h + r * 0.29, 0])];
const books = (k, w, seed, h = 0.04) => { const colors = [RED, TEAL, GOLD, LILAC, '#37b38a', PINK, '#f08a3c']; let x = -w / 2; return n(k, i => { const t = w / k, tall = h * (0.8 + ((i * 7 + seed * 3) % 5) * 0.05); x += t; return part(new BoxGeometry(t * 0.86, tall, 0.03), colors[(i * 3 + seed) % 7], [x - t / 2, tall / 2, 0]); }); };
const cat = (c = '#f0a35e') => [part(ball(0.036, 16, 12), c, [0, 0.03, -0.008], [0, 0, 0], [0.92, 0.85, 1.15]), part(ball(0.027, 16, 12), c, [0, 0.068, 0.024]), ...[-1, 1].flatMap(s => [part(new ConeGeometry(0.0105, 0.02, 4), c, [s * 0.016, 0.094, 0.022], [0, 0, -s * 0.2]), part(ball(0.0038, 8, 6), INK, [s * 0.01, 0.071, 0.048], [0, 0, 0], [1, 1.2, 0.6]), part(ball(0.011, 8, 6), CREAM, [s * 0.013, 0.009, 0.032], [0, 0, 0], [1, 0.7, 1.3])]), part(ball(0.0034, 6, 5), PINK, [0, 0.064, 0.051]), part(ball(0.013, 10, 8), CREAM, [0, 0.06, 0.041], [0, 0, 0], [1.1, 0.7, 0.6])];
const dog = (c = '#d99a5b') => [part(ball(0.034, 16, 12), c, [0, 0.036, -0.008], [0.35, 0, 0], [0.88, 1.12, 0.95]), part(ball(0.03, 16, 12), c, [0, 0.086, 0.012]), part(ball(0.0175, 12, 9), CREAM, [0, 0.077, 0.036], [0, 0, 0], [1.05, 0.8, 0.9]), part(ball(0.0062, 8, 6), INK, [0, 0.083, 0.051]),
  ...[-1, 1].flatMap(s => [part(ball(0.0125, 10, 8), '#8f5a38', [s * 0.029, 0.082, 0.008], [0, 0, s * 0.25], [0.55, 1.6, 0.8]), part(ball(0.004, 8, 6), INK, [s * 0.0115, 0.094, 0.0385]), part(ball(0.0115, 8, 6), CREAM, [s * 0.016, 0.008, 0.024], [0, 0, 0], [1, 0.7, 1.4])]), part(new TorusGeometry(0.024, 0.0042, 6, 18), RED, [0, 0.06, 0.004], [H + 0.2, 0, 0])];

// ---------- o que se mexe ----------
const thing = (k, parts, pos = [0, 0, 0]) => { const m = k.mesh(parts); m.position.set(...pos); return m; };
// Fumaça e vapor: bolinhas que sobem e somem.
const smoke = (k, [x, y, z], c = '#ffffff', r = 0.017, rise = 0.12) => {
  const m = new THREE.InstancedMesh(new IcosahedronGeometry(r, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false }), 4), o = new THREE.Object3D();
  m.frustumCulled = false;
  return { o: m, tick: t => { for (let i = 0; i < 4; i++) { const u = (t * 0.32 + i / 4) % 1; o.position.set(x + Math.sin(u * 5 + i) * 0.012, y + u * rise, z); o.scale.setScalar(Math.sin(u * Math.PI) * (0.6 + u * 0.7) + 1e-3); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; } };
};
// Labareda: gota pontuda, amarela no pé e avermelhada na ponta, com línguas menores em volta.
const tongue = (h, r, at, rot) => {
  const g = part(new THREE.LatheGeometry([[0.001, 0], [0.75, 0.07], [1, 0.22], [0.82, 0.42], [0.45, 0.68], [0.14, 0.9], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 12), '#ffffff'), pos = g.attributes.position, col = g.attributes.color, c = new THREE.Color(), mid = new THREE.Color('#ff9a3c'), tip = new THREE.Color('#ff5f45');
  for (let i = 0; i < pos.count; i++) { const u = pos.getY(i) / h; c.set('#fff0a3').lerp(mid, Math.min(1, u * 2.1)); if (u > 0.45) c.lerp(tip, (u - 0.45) * 1.5); c.toArray(col.array, i * 3); }
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
};
export const flame = (k, [x, y, z], s = 1) => {
  const m = k.glow([tongue(0.068, 0.019, [0, 0, 0], [0, 0, 0]), ...n(4, i => { const a = i * TAU / 4 + 0.4; return tongue(0.034 + (i % 2) * 0.012, 0.0105, [Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]); })]);
  m.position.set(x, y, z);
  return { o: m, tick: t => { const a = 1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 14.3) * 0.07; m.scale.set(s * (2 - a), s * a, s * (2 - a)); m.rotation.set(Math.sin(t * 3.1) * 0.06, t * 1.4, Math.sin(t * 4.3) * 0.06); } };
};
const notes = (k, spots) => spots.map(([x, y, z], i) => { const m = k.glow(note(['#fff3d0', '#ffd1dc', '#cfe4ff'][i % 3])); return { o: m, tick: t => { const u = (t * 0.22 + i * 0.37) % 1; m.position.set(x + Math.sin(t * 1.3 + i * 2) * 0.02, y + u * 0.13, z); m.rotation.z = Math.sin(t * 1.7 + i) * 0.25; m.scale.setScalar(Math.sin(u * Math.PI) * 1.05 + 1e-3); } }; });
const still = o => ({ o, tick: () => {} });
// Tela acesa: umas faixas coloridas que trocam de lugar.
const screen = (w, h, [x, y, z], rx, colors, speed = 0.8) => {
  const cells = n(6, i => new THREE.Mesh(new THREE.PlaneGeometry(w / 3 * 0.98, h / 2 * 0.96), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }))), g = new THREE.Group().add(...cells);
  cells.forEach((c, i) => c.position.set((i % 3 - 1) * w / 3, (i < 3 ? 1 : -1) * h / 4, 0));
  g.position.set(x, y, z); g.rotation.x = rx;
  const list = colors.map(c => new THREE.Color(c));
  return { o: g, tick: t => cells.forEach((c, i) => { const u = t * speed + i * 1.7, a = Math.floor(u); c.material.color.copy(list[(a + i) % list.length]).lerp(list[(a + i + 1) % list.length], u - a); }) };
};

// ---------- texto ----------
export const signTexture = text => {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 288 }), x = c.getContext('2d');
  x.fillStyle = CREAM; x.fillRect(0, 0, 512, 288);
  x.fillStyle = '#2a1c4a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let px = 84, lines;
  do {
    px -= 4; x.font = `600 ${px}px Fredoka, ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    lines = text.split(/\s+/).reduce((ls, w) => { const last = ls.at(-1); if (last && x.measureText(`${last} ${w}`).width < 440) ls[ls.length - 1] = `${last} ${w}`; else ls.push(w); return ls; }, []);
  } while (px > 24 && (lines.length * px * 1.1 > 240 || lines.some(l => x.measureText(l).width > 450)));
  lines.forEach((l, i) => x.fillText(l, 256, 144 + (i - (lines.length - 1) / 2) * px * 1.1, 470));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};

// ---------- os cantinhos ----------
// k.mesh(partes) faz uma peça que se mexe; k.glow(partes), uma que brilha.
// Cada um devolve: set (parado), lit (aceso de noite), live (se mexe), pool (luz no chão), spot (onde o morador fica), lift (altura do banco ou palco), walls (o que ele contorna).
const NOOKS = {
  caneca: k => ({
    set: [tiles(5, 5, 0.088, (x, z) => (x + z) % 2 ? CREAM : '#e9a48c'),
      at(0, 0, -0.1, 0, part(box(0.31, 0.11, 0.1, 0.012), WOOD, [0, 0.055, 0]), part(box(0.33, 0.014, 0.115, 0.006), CREAM, [0, 0.115, 0]), ...n(5, i => part(box(0.046, 0.07, 0.006, 0.004), '#c9864f', [-0.118 + i * 0.059, 0.055, 0.05])),
        ...[-1, 1].map(s => part(cyl(0.007, 0.007, 0.3, 10), CREAM, [s * 0.15, 0.15, -0.03])), ...n(8, i => part(box(0.0435, 0.012, 0.15, 0.004), i % 2 ? RED : CREAM, [-0.152 + i * 0.0435, 0.285, 0.02], [0.32, 0, 0])), ...n(8, i => part(cyl(0.0217, 0.0217, 0.012, 14), i % 2 ? RED : CREAM, [-0.152 + i * 0.0435, 0.262, 0.092], [H, 0, 0])),
        part(box(0.075, 0.07, 0.06, 0.01), '#d8dce6', [0.075, 0.157, -0.005]), part(box(0.08, 0.014, 0.065, 0.004), RED, [0.075, 0.197, -0.005]), part(cyl(0.005, 0.005, 0.022, 8), '#6d6680', [0.075, 0.14, 0.03]), at(0.075, 0.122, 0.034, 0, cup()), at(-0.01, 0.122, 0.02, 0, cup(PINK)), part(cyl(0.028, 0.034, 0.004, 18), '#ffffff', [-0.09, 0.125, 0]), ...n(3, i => part(new TorusGeometry(0.011, 0.0055, 7, 12), '#d99a5b', [-0.1 + i * 0.013, 0.134 + i * 0.004, (i % 2) * 0.012], [H, 0, 0]))),
      at(0, 0.3, -0.1, 0.25, big(0.62, part(new LatheGeometry([[0, 0.015], [0.07, 0.015], [0.085, 0.04], [0.09, 0.15], [0.096, 0.155], [0.1, 0.15], [0.098, 0.145]].map(([x, y]) => new THREE.Vector2(x, y)), 30), RED), part(cyl(0.089, 0.089, 0.004, 26), '#5b351f', [0, 0.142, 0]), part(new TorusGeometry(0.04, 0.012, 9, 18), RED, [0.105, 0.09, 0]))),
      put(0.15, 0.1, 0, table(), at(-0.02, 0.094, 0.015, 0, cup(GOLD)), part(ball(0.012), RED, [0.03, 0.11, -0.01]), part(cyl(0.012, 0.009, 0.014, 12), '#ffffff', [0.03, 0.1, -0.01])), put(0.205, 0.015, 0, stool(TEAL)), put(-0.13, 0.12, 0, stool())],
    lit: bulbs([-0.15, 0.255, -0.02], [0.15, 0.255, -0.02], 0.018, 7), pool: [0, 0.02, 0.26],
    live: [smoke(k, [0, 0.4, -0.1])], spot: [-0.13, 0.12], lift: 0.068, walls: [[0, -0.1, 0.17], [0.16, 0.09, 0.08]],
  }),
  disco: k => {
    const record = thing(k, [part(cyl(0.1, 0.1, 0.008, 36), '#1c1a20'), part(cyl(0.075, 0.075, 0.0095, 36), '#34303a'), part(cyl(0.07, 0.07, 0.0105, 36), '#1c1a20'), part(cyl(0.036, 0.036, 0.012, 24), '#ff7a59'), part(box(0.03, 0.002, 0.008, 0.001), '#ffffff', [0.016, 0.007, 0])], [-0.025, 0.098 + DECK, -0.07]);
    return {
      set: [deck(0.46, 0.4, 7), at(0, DECK, -0.07, 0, part(box(0.31, 0.075, 0.25, 0.016), '#a8683c', [0, 0.045, 0]), part(box(0.29, 0.012, 0.23, 0.005), '#f3dcb8', [0, 0.084, 0]), part(cyl(0.02, 0.02, 0.03, 16), '#e9e4da', [0.118, 0.1, -0.075]), part(box(0.012, 0.01, 0.13, 0.004), '#ffffff', [0.092, 0.118, -0.02], [0, 0.42, 0]), part(cyl(0.011, 0.011, 0.016, 12), GOLD, [0.118, 0.097, 0.07])),
        ...[-1, 1].map(s => at(s * 0.2, DECK, -0.08, -s * 0.25, speaker())), at(0.16, DECK, 0.13, 0, cushion(LILAC)), ...[-1, 1].map(s => at(s * 0.215, 0, -0.17, 0, pole(0.36))), rope([-0.215, 0.36, -0.17], [0.215, 0.36, -0.17], 0.03), at(-0.17, DECK, 0.14, 0.4, ...n(5, i => part(box(0.05, 0.05, 0.006, 0.002), FESTA[i], [0, 0.027, -0.014 + i * 0.008], [-0.12, 0, 0])))],
      lit: bulbs([-0.215, 0.36, -0.17], [0.215, 0.36, -0.17], 0.03, 9), pool: [0, 0.02, 0.26],
      live: [{ o: record, tick: (t, f) => { record.rotation.y = -t * 2.4 * f; } }, ...notes(k, [[-0.12, 0.22, -0.02], [0.1, 0.2, 0.02], [0.02, 0.26, -0.08]])], spot: [-0.02, 0.135], lift: DECK, walls: [[0, -0.08, 0.17]],
    };
  },
  pandeiro: k => ({
    set: [patch(0.25, '#e8c48f'), at(0, 0.135, -0.06, 0, move([part(new TorusGeometry(0.115, 0.019, 10, 36), '#c0392f'), part(cyl(0.112, 0.112, 0.012, 32), '#fdf3df', [0, 0, 0.004], [H, 0, 0]), part(cyl(0.05, 0.05, 0.014, 28), '#f0dcb4', [0, 0, 0.005], [H, 0, 0]), ...n(6, i => { const a = i * Math.PI / 3 + 0.5; return part(cyl(0.022, 0.022, 0.012, 14), GOLD, [Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0], [H, 0, a]); })], new THREE.Matrix4().makeRotationX(-0.28))),
      put(0.17, -0.02, 0, part(cyl(0.05, 0.05, 0.12, 24), '#e9edf5', [0, 0.065, 0]), part(cyl(0.052, 0.052, 0.012, 24), RED, [0, 0.122, 0]), part(cyl(0.052, 0.052, 0.012, 24), RED, [0, 0.01, 0]), part(cyl(0.047, 0.047, 0.004, 24), '#fffaf0', [0, 0.129, 0]), ...n(6, i => part(box(0.004, 0.1, 0.004, 0.001), GOLD, [Math.cos(i * 1.047) * 0.051, 0.065, Math.sin(i * 1.047) * 0.051]))),
      put(-0.17, 0.0, 0.3, table(GOLD, 0.055, 0.075), at(0.01, 0.081, 0, 0, part(cyl(0.012, 0.01, 0.032, 12), '#ffd76b', [0, 0.016, 0]), part(cyl(0.0125, 0.0125, 0.008, 12), '#ffffff', [0, 0.034, 0]))), put(0.14, 0.14, 0, stool(GOLD)), put(-0.14, 0.13, 0, stool(TEAL)),
      ...[[-0.23, -0.12], [0.23, -0.12]].map(([x, z]) => put(x, z, 0, pole(0.36))), flags([-0.225, 0.33, -0.12], [0.225, 0.33, -0.12], 0.035, 10)],
    lit: bulbs([-0.225, 0.345, -0.12], [0.225, 0.345, -0.12], 0.02, 6), pool: [0, 0, 0.26], live: notes(k, [[0.13, 0.2, 0.02], [-0.1, 0.22, 0]]), spot: [0.02, 0.13], walls: [[0, -0.06, 0.12], [0.17, -0.02, 0.07], [-0.17, 0, 0.07]],
  }),
  vaso: k => {
    const pot2 = thing(k, [part(new LatheGeometry([[0, 0], [0.034, 0], [0.056, 0.035], [0.058, 0.064], [0.034, 0.1], [0.03, 0.115], [0.042, 0.13], [0.033, 0.128], [0.02, 0.108]].map(([x, y]) => new THREE.Vector2(x, y)), 26), '#cf7046'), part(new TorusGeometry(0.0575, 0.0045, 7, 26), CREAM, [0, 0.055, 0], [H, 0, 0])], [0.02, 0.094, 0.0]);
    return {
      set: [patch(0.26, '#e9c9a3'), at(0.02, 0, 0, 0, part(cyl(0.075, 0.075, 0.014, 26), '#d8cbb4', [0, 0.086, 0]), part(cyl(0.02, 0.028, 0.08, 14), BARK, [0, 0.04, 0]), part(cyl(0.05, 0.055, 0.016, 22), BARK, [0, 0.012, 0])),
        put(0.17, -0.11, -0.35, part(new SphereGeometry(0.09, 22, 12, 0, TAU, 0, H), '#d98a5f', [0, 0.05, 0]), part(cyl(0.09, 0.096, 0.055, 22), '#c0683f', [0, 0.026, 0]), part(cyl(0.02, 0.022, 0.09, 12), '#c0683f', [0.02, 0.16, -0.03]), part(cyl(0.032, 0.032, 0.02, 18), INK, [0, 0.055, 0.082], [H, 0, 0])),
        put(-0.16, -0.12, 0.35, ...[0.05, 0.12, 0.19].map(y => part(box(0.17, 0.01, 0.05, 0.003), WOOD, [0, y, 0])), ...[-1, 1].map(s => part(box(0.01, 0.23, 0.05, 0.003), BARK, [s * 0.082, 0.115, 0])),
          ...n(8, i => { const y = [0.055, 0.125, 0.195][Math.floor(i / 3)], c = [TEAL, '#cf7046', GOLD, PINK, CREAM, '#7fb8a6', RED, LILAC][i]; return [part(ball(0.016, 12, 9), c, [-0.05 + (i % 3) * 0.05, y + 0.015, 0], [0, 0, 0], [1, 1.05, 1]), part(cyl(0.011, 0.007, 0.012, 10), c, [-0.05 + (i % 3) * 0.05, y + 0.034, 0])]; })),
        put(0.16, 0.1, 0, part(box(0.06, 0.036, 0.05, 0.01), '#b9674a', [0, 0.018, 0])), put(-0.19, 0.06, 0, part(cyl(0.03, 0.024, 0.045, 16), '#9fb6c9', [0, 0.023, 0]), part(cyl(0.004, 0.004, 0.06, 6), BARK, [0.012, 0.06, 0], [0, 0, -0.3])), put(-0.08, 0.14, 0, stool('#cf7046'))],
      lit: put(0.17, -0.11, -0.35, part(cyl(0.024, 0.024, 0.022, 16), '#ffb35c', [0, 0.055, 0.0825], [H, 0, 0])), pool: [0.12, 0.0, 0.2], live: [{ o: pot2, tick: (t, f) => { pot2.rotation.y = t * 3 * f; pot2.scale.set(1 + Math.sin(t * 1.3) * 0.05, 1 - Math.sin(t * 1.3) * 0.05, 1 + Math.sin(t * 1.3) * 0.05); } }, smoke(k, [0.18, 0.2, -0.13], '#fff3ea', 0.015, 0.1)],
      spot: [-0.08, 0.14], lift: 0.068, walls: [[0.02, 0, 0.09], [0.17, -0.11, 0.1], [-0.16, -0.12, 0.1]],
    };
  },
  dados: k => {
    const pip = (x, y, z) => part(ball(0.0115, 8, 6), INK, [x, y, z]);
    const die = (color, dots, pos, rot) => { const m = k.mesh([part(box(0.12, 0.12, 0.12, 0.022), color), ...dots]); m.position.set(...pos); m.rotation.set(...rot); return m; };
    const a = die('#ffffff', [...[[0, 0], [-0.03, 0.03], [0.03, -0.03]].map(([x, y]) => pip(x, y, 0.058)), ...[[-0.028, -0.028], [0.028, 0.028], [-0.028, 0.028], [0.028, -0.028]].map(([x, z]) => pip(x, 0.058, z)), pip(0.058, 0.02, -0.02), pip(0.058, -0.02, 0.02)], [-0.07, 0.07, -0.08], [0, 0.4, 0]);
    const pawn = (c, s = 1) => big(s, part(cyl(0.032, 0.036, 0.016, 18), c, [0, 0.01, 0]), part(cyl(0.012, 0.026, 0.055, 16), c, [0, 0.04, 0]), part(ball(0.022), c, [0, 0.08, 0]));
    return {
      set: [tiles(6, 6, 0.076, (x, z) => (x + z) % 2 ? '#ffffff' : LILAC), put(0.115, -0.115, 0, pawn(RED, 1.35)), put(0.19, 0.04, 0, pawn(GOLD)), put(-0.19, 0.04, 0, pawn(TEAL)), put(0.04, 0.19, 0, pawn('#37b38a', 0.8)),
        put(-0.19, -0.17, 0.3, ...n(4, i => part(box(0.075, 0.003, 0.105, 0.001), i % 2 ? '#ffffff' : RED, [0, 0.012 + i * 0.004, 0], [0, i * 0.13, 0]))), put(0.115, 0.15, 0.5, part(box(0.07, 0.004, 0.1, 0.001), '#ffffff', [0, 0.015, 0]), part(ball(0.014, 8, 6), RED, [0, 0.018, 0], [0, 0, 0], [1, 0.2, 1]))],
      lit: [], pool: null, live: [{ o: a, tick: t => { const u = (t * 0.16) % 1, j = Math.max(0, Math.sin(Math.min(1, u * 4) * Math.PI)); a.position.y = 0.07 + j * 0.1; a.rotation.set(u < 0.25 ? u * 8 * Math.PI : 0, 0.4, 0); } }], spot: [-0.03, 0.09], walls: [[-0.07, -0.08, 0.1], [0.115, -0.115, 0.06]],
    };
  },
  barraca: k => ({
    set: [patch(0.24, '#cfae74'), at(-0.03, 0, -0.1, 0.2, part(prism(0.28, 0.2, 0.24), '#f08a3c', [0, 0.004, 0]), part(prism(0.12, 0.125, 0.008), '#5a2f1c', [0, 0.006, 0.13]), part(cyl(0.007, 0.007, 0.05, 8), CREAM, [0, 0.222, 0.125]), part(box(0.05, 0.028, 0.006, 0.002), TEAL, [0.026, 0.236, 0.125])),
      put(0.12, 0.09, 0, ...n(7, i => part(ball(0.014, 8, 6), i % 2 ? '#c9bfd0' : '#b0a5ba', [Math.cos(i * 0.9) * 0.042, 0.006, Math.sin(i * 0.9) * 0.042], [0, 0, 0], [1, 0.8, 1])), ...n(3, i => part(cyl(0.008, 0.008, 0.07, 8), BARK, [0, 0.016, 0], [H, 0, i * 1.05]))),
      put(0.19, 0.14, 0.7, part(cyl(0.02, 0.02, 0.1, 12), BARK, [0, 0.02, 0], [0, 0, H])), put(-0.02, 0.17, 0.2, part(cyl(0.024, 0.024, 0.12, 12), BARK, [0, 0.022, 0], [0, 0, H]), ...[-1, 1].map(s => part(cyl(0.02, 0.02, 0.003, 12), '#d9b88a', [s * 0.0605, 0.022, 0], [0, 0, H]))),
      ...[[0.2, -0.14, 1], [0.24, -0.05, 0.75], [-0.23, -0.05, 0.85]].map(([x, z, s]) => put(x, z, 0, big(s, part(cyl(0.012, 0.016, 0.06, 8), BARK, [0, 0.03, 0]), ...[[0.062, 0.09, 0.09], [0.048, 0.08, 0.135], [0.032, 0.07, 0.178]].map(([r, h, y]) => part(new ConeGeometry(r, h, 12), '#2a8f66', [0, y, 0]))))),
      put(-0.2, 0.11, 0.3, pole(0.14, BARK), part(box(0.085, 0.032, 0.01, 0.003), '#c9864f', [0.012, 0.13, 0.004]), part(new ConeGeometry(0.0225, 0.028, 4), '#c9864f', [0.066, 0.13, 0.004], [0, 0, -H], [1, 1, 0.3]))],
    lit: [], pool: [0.12, 0.09, 0.22, '#ff9a4a'], live: [flame(k, [0.12, 0.022, 0.09], 1.5), smoke(k, [0.12, 0.09, 0.09], '#efe6f2', 0.014, 0.16)], spot: [-0.02, 0.17], lift: 0.05, walls: [[-0.03, -0.1, 0.15], [0.12, 0.09, 0.07], [0.2, -0.14, 0.06]],
  }),
  claquete: k => ({
    set: [patch(0.25, '#c9a2d8'), at(0, 0, -0.13, 0, part(box(0.4, 0.25, 0.022, 0.01), '#3a2f52', [0, 0.215, 0]), ...[-1, 1].map(s => part(box(0.018, 0.1, 0.018, 0.004), '#3a2f52', [s * 0.15, 0.045, 0])), part(box(0.42, 0.012, 0.03, 0.004), GOLD, [0, 0.345, 0])),
      put(0.13, 0.05, 0.12, chair(RED)), put(-0.13, 0.05, -0.12, chair(RED)), put(0.215, 0.12, 0, part(cyl(0.034, 0.024, 0.06, 16), '#ffffff', [0, 0.03, 0]), ...n(4, i => part(box(0.01, 0.056, 0.004, 0.001), RED, [Math.cos(i * H) * 0.0285, 0.031, Math.sin(i * H) * 0.0285], [0, -i * H + H, 0])), ...n(7, i => part(ball(0.0125, 8, 6), i % 2 ? '#fff3c9' : '#ffe39a', [Math.cos(i * 0.9) * 0.018, 0.065 + (i === 6 ? 0.012 : 0), Math.sin(i * 0.9) * 0.018]))),
      put(-0.2, 0.15, 0.5, big(0.5, part(box(0.26, 0.15, 0.018, 0.008), INK, [0, 0.085, 0]), part(box(0.26, 0.034, 0.019, 0.004), INK, [0, 0.176, 0]), ...n(4, i => part(box(0.034, 0.036, 0.021, 0.002), '#ffffff', [-0.09 + i * 0.062, 0.176, 0.001])), part(box(0.26, 0.034, 0.019, 0.004), INK, [0.012, 0.236, 0], [0, 0, 0.3]), ...n(4, i => part(box(0.034, 0.036, 0.021, 0.002), '#ffffff', [-0.078 + i * 0.06, 0.209 + i * 0.0185, 0.001], [0, 0, 0.3])), part(box(0.24, 0.02, 0.09, 0.006), BARK, [0, 0.01, 0])))],
    lit: [], pool: [0, 0.0, 0.24, '#8fa8ff'], live: [screen(0.375, 0.225, [0, 0.215, -0.1175], 0, ['#6aa8f0', '#ff8fa3', '#ffd76b', '#8f73e0', '#4fd1b5'], 0.35)], spot: [0, 0.09], walls: [[0, -0.13, 0.12], [0.13, 0.05, 0.05], [-0.13, 0.05, 0.05]],
  }),
  chegada: () => ({
    set: [tiles(5, 7, 0.07, x => x % 2 ? '#e2765a' : '#d9634a'), ...n(4, j => n(7, i => put(-0.105 + j * 0.07, (i - 3) * 0.07, 0, part(new BoxGeometry(0.006, 0.015, 0.072), '#ffffff', [0, 0.0055, 0])))),
      put(0, -0.06, 0, ...[-1, 1].map(s => part(cyl(0.012, 0.014, 0.3, 12), '#ffffff', [s * 0.185, 0.145, 0])), ...[-1, 1].map(s => part(ball(0.018), GOLD, [s * 0.185, 0.3, 0])), ...n(24, i => part(new BoxGeometry(0.0292, 0.0292, 0.012), (i + Math.floor(i / 12)) % 2 ? INK : '#ffffff', [-0.161 + (i % 12) * 0.0292, 0.235 + Math.floor(i / 12) * 0.0292, 0]))),
      put(0.225, 0.1, -0.5, part(box(0.05, 0.075, 0.05, 0.004), GOLD, [0, 0.037, 0]), part(box(0.05, 0.05, 0.05, 0.004), '#dfe5ee', [-0.05, 0.025, 0]), part(box(0.05, 0.035, 0.05, 0.004), '#cf8a55', [0.05, 0.017, 0]), part(cyl(0.015, 0.008, 0.022, 12), GOLD, [0, 0.096, 0]), part(cyl(0.01, 0.012, 0.008, 12), GOLD, [0, 0.079, 0])),
      ...[[-0.215, 0.16], [-0.215, 0.03], [-0.215, -0.16]].map(([x, z]) => put(x, z, 0, part(new ConeGeometry(0.018, 0.045, 14), '#ff8a3c', [0, 0.026, 0]), part(box(0.042, 0.006, 0.042, 0.002), '#ff8a3c', [0, 0.003, 0]), part(cyl(0.0095, 0.0125, 0.009, 14), '#ffffff', [0, 0.028, 0])))],
    lit: [], pool: null, live: [], spot: [0, 0.1], walls: [[0.185, -0.06, 0.03], [-0.185, -0.06, 0.03], [0.225, 0.1, 0.06]],
  }),
  planta: k => {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 28, 1, false, -H, Math.PI).rotateX(H).rotateZ(0), new THREE.MeshStandardMaterial({ color: '#d8f5ff', transparent: true, opacity: 0.24, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    glass.geometry.dispose(); glass.geometry = new THREE.CylinderGeometry(0.145, 0.145, 0.2, 28, 1, true, 0, Math.PI).rotateZ(H).rotateY(H); glass.position.set(0, 0.06, -0.08);
    const rib = z => part(new TorusGeometry(0.146, 0.006, 8, 26, Math.PI), '#ffffff', [0, 0.06, z]);
    return {
      set: [patch(0.25, '#b98a5f'), rib(-0.18), rib(-0.08), rib(0.02), ...[-1, 1].flatMap(s => [part(box(0.012, 0.06, 0.206, 0.003), '#ffffff', [s * 0.146, 0.03, -0.08]), part(box(0.007, 0.007, 0.2, 0.002), '#ffffff', [s * 0.1, 0.166, -0.08])]), part(box(0.008, 0.008, 0.2, 0.002), '#ffffff', [0, 0.206, -0.08]),
        at(0, 0, -0.08, 0, part(cyl(0.06, 0.045, 0.07, 22), '#cf7046', [0, 0.035, 0]), part(cyl(0.066, 0.066, 0.018, 22), '#b85c36', [0, 0.07, 0]), ...n(9, i => { const a = i * 2.4, o = 0.02 + (i % 3) * 0.013; return part(ball(0.021, 10, 8), i % 2 ? GREEN : '#57b96a', [Math.cos(a) * o, 0.122 + (i % 4) * 0.014, Math.sin(a) * o], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55], [0.75, 2.3, 0.35]); })),
        at(-0.095, 0, -0.06, 0, pot(TEAL)), at(0.095, 0, -0.06, 0, pot(PINK)), at(-0.09, 0, -0.14, 0, pot(GOLD)), at(0.09, 0, -0.14, 0, pot(CREAM)),
        put(-0.17, 0.12, 0.35, part(box(0.12, 0.035, 0.08, 0.006), BARK, [0, 0.017, 0]), part(box(0.108, 0.008, 0.068, 0.003), '#5a3a28', [0, 0.034, 0]), ...n(6, i => part(ball(0.011, 8, 6), i % 2 ? '#7ccf6a' : GREEN, [-0.036 + (i % 3) * 0.036, 0.047, i < 3 ? -0.015 : 0.017], [0, 0, 0], [1.1, 0.9, 1.1]))),
        put(0.19, 0.1, 0.4, part(cyl(0.024, 0.028, 0.044, 16), '#7fb8e6', [0, 0.022, 0]), part(cyl(0.005, 0.007, 0.055, 8), '#7fb8e6', [-0.038, 0.034, 0], [0, 0, 0.9]), part(new TorusGeometry(0.018, 0.004, 6, 14), '#5a9bd0', [0.026, 0.026, 0])), put(0.215, -0.04, 0, pot(LILAC, GREEN, 1.3)), put(0.07, 0.2, 0, pot('#cf7046', GREEN, 0.9))],
      lit: bulbs([0, 0.198, -0.17], [0, 0.198, 0.01], 0, 4), pool: [0, -0.02, 0.22], live: [still(glass)], spot: [0.0, 0.115], walls: [[0, -0.08, 0.17], [-0.17, 0.12, 0.07]],
    };
  },
  livro: k => {
    const lamp = lampPost(0.2);
    return {
      set: [patch(0.24, '#7f6bc9', 0), patch(0.2, '#a08fe0', 0, 0.009), patch(0.15, '#e9d9ff', 0, 0.012),
        at(-0.01, 0, -0.14, 0, part(box(0.3, 0.29, 0.05, 0.008), WOOD, [0, 0.145, -0.006]), ...[0.018, 0.108, 0.198].map((y, i) => [part(box(0.27, 0.074, 0.05, 0.003), '#5f3a24', [0, y + 0.037, 0.002]), at(-0.02 + i * 0.012, y + 0.002, 0.014, 0, books(9 - i, 0.2, i + 1, 0.062))]), at(0.108, 0.2, 0.016, 0, big(0.6, pot(PINK)))),
        put(0.15, 0.06, -0.3, chair('#37a58c')), put(-0.19, 0.03, 0, lamp.set), put(-0.14, 0.12, 0.5, ...n(4, i => part(box(0.07 - i * 0.004, 0.014, 0.052, 0.003), FESTA[i], [0, 0.012 + i * 0.0145, 0], [0, i * 0.35, 0]))), put(0.2, 0.15, 0.2, table(CREAM, 0.036, 0.05), at(0, 0.056, 0, 0, cup(RED)))],
      lit: put(-0.19, 0.03, 0, lamp.lit), pool: [-0.12, 0.05, 0.22], live: [], spot: [0.02, 0.1], walls: [[0, -0.14, 0.15], [0.15, 0.06, 0.06]],
    };
  },
  bola: k => {
    const dirs = new IcosahedronGeometry(1, 0).attributes.position, seen = new Set(), dots = [];
    for (let i = 0; i < dirs.count; i++) { const v = V(0, 0, 0).fromBufferAttribute(dirs, i), key = v.toArray().map(q => q.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key); const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), v)); dots.push(part(new CircleGeometry(0.0235, 5), INK, v.multiplyScalar(0.0695).toArray(), [q.x, q.y, q.z])); }
    const b = thing(k, [part(ball(0.069, 26, 18), '#ffffff'), ...dots], [0.12, 0.07, 0.1]);
    const w = 0.2, h = 0.17, d = 0.1, net = [];
    for (let i = 0; i <= 8; i++) { const x = -w + i * w / 4; net.push([x, h, 0, x, 0, -d], [x, h, 0, x, h, -0.02]); }
    for (let i = 1; i <= 5; i++) { const y = h * (1 - i / 6), z = -d * i / 6; net.push([-w, y, z, w, y, z], [-w, y, z, -w, y, 0], [w, y, z, w, y, 0]); }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(net.flat(), 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }));
    lines.position.set(0, 0, -0.13);
    return {
      set: [tiles(7, 7, 0.068, (x, z) => z % 2 ? '#4fb45c' : '#63c56b'), ...n(7, i => put((i - 3) * 0.068, 0.05, 0, part(new BoxGeometry(0.07, 0.015, 0.007), '#ffffff', [0, 0.0055, 0]))), ...n(20, i => { const a = i / 20 * TAU; return put(Math.cos(a) * 0.075, 0.05 + Math.sin(a) * 0.075, -a + H, part(new BoxGeometry(0.025, 0.015, 0.007), '#ffffff', [0, 0.0055, 0])); }),
        at(0, 0, -0.13, 0, ...[-1, 1].map(s => part(cyl(0.008, 0.008, 0.18, 12), '#ffffff', [s * 0.2, 0.082, 0])), part(cyl(0.008, 0.008, 0.416, 12), '#ffffff', [0, 0.172, 0], [0, 0, H])),
        ...[[-0.225, 0.2, RED], [0.225, 0.2, GOLD]].map(([x, z, c]) => put(x, z, 0, pole(0.13), part(box(0.045, 0.03, 0.004, 0.001), c, [0.024, 0.112, 0])))],
      lit: [], pool: null, live: [still(lines), { o: b, tick: t => { b.position.y = 0.07 + Math.abs(Math.sin(t * 2.6)) * 0.075; b.rotation.set(t * 1.6, t, 0); } }], spot: [-0.06, 0.09], walls: [[0, -0.16, 0.12], [0.12, 0.1, 0.07]],
    };
  },
  praia: k => ({
    set: [patch(0.275, '#f7dda4', 0.1, 0.009), put(-0.1, -0.05, 0, move(parasol(0.27, 0.15, RED, CREAM), new THREE.Matrix4().makeRotationZ(0.12))), put(0.02, -0.02, -0.15, ...n(6, i => part(box(0.11, 0.008, 0.0335, 0.002), i % 2 ? '#ffffff' : TEAL, [0, 0.012, -0.084 + i * 0.0335]))),
      put(0.17, -0.12, -0.3, part(ball(1, 22, 14), GOLD, [0, 0.13, 0], [0.12, 0, 0], [0.042, 0.15, 0.009]), part(ball(1, 22, 14), '#ff8a5c', [0, 0.13, 0.0025], [0.12, 0, 0], [0.013, 0.146, 0.009])), put(0.235, -0.02, 0.4, palm(0.24)),
      put(0.16, 0.13, 0.2, part(cyl(0.028, 0.021, 0.042, 16), RED, [0, 0.021, 0]), part(cyl(0.024, 0.024, 0.004, 16), '#f7dda4', [0, 0.041, 0]), part(new TorusGeometry(0.026, 0.0025, 6, 14, Math.PI), '#ffffff', [0, 0.042, 0]), part(box(0.007, 0.05, 0.004, 0.002), TEAL, [0.012, 0.06, 0], [0, 0, -0.35])), put(-0.2, 0.09, 0, part(new ConeGeometry(0.036, 0.04, 14), '#e9c98a', [0, 0.02, 0]), part(new ConeGeometry(0.022, 0.034, 14), '#e9c98a', [0.03, 0.017, 0.022]), pole(0.07), part(box(0.022, 0.014, 0.003, 0.001), RED, [0.012, 0.064, 0])),
      put(0.06, 0.2, 0.6, ...n(5, i => part(ball(0.011, 8, 6), '#ff9f6b', [Math.cos(i * TAU / 5) * 0.012, 0.008, Math.sin(i * TAU / 5) * 0.012], [0, -i * TAU / 5, 0], [1.6, 0.5, 0.75])))],
    lit: [], pool: null, live: [(() => { const b = thing(k, n(6, i => part(new SphereGeometry(0.042, 6, 14, i * TAU / 6, TAU / 6), i % 2 ? '#ffffff' : [RED, GOLD, TEAL][i / 2])), [-0.07, 0.045, 0.19]); return { o: b, tick: t => { b.position.x = -0.07 + Math.sin(t * 0.7) * 0.035; b.rotation.z = -Math.sin(t * 0.7) * 0.8; } }; })()], spot: [0.015, 0.06], walls: [[-0.1, -0.05, 0.04], [0.17, -0.12, 0.05], [0.235, -0.02, 0.05]],
  }),
  comida: k => ({
    set: [tiles(6, 5, 0.068, (x, z) => (x + z) % 2 ? '#ffffff' : (x % 2 ? RED : '#f3a99b')), put(-0.13, -0.05, 0.4, part(box(0.12, 0.06, 0.08, 0.014), '#c9864f', [0, 0.042, 0]), part(box(0.126, 0.014, 0.086, 0.006), '#a8683c', [0, 0.074, 0]), part(new TorusGeometry(0.05, 0.006, 8, 20, Math.PI), '#a8683c', [0, 0.075, 0])),
      put(0.045, 0.03, 0, part(cyl(0.078, 0.078, 0.008, 28), WOOD, [0, 0.014, 0]), part(cyl(0.07, 0.07, 0.01, 28), '#e0a050', [0, 0.022, 0]), part(cyl(0.061, 0.061, 0.011, 28), '#ffd76b', [0, 0.0235, 0]), ...n(7, i => part(cyl(0.0125, 0.0125, 0.013, 14), RED, [Math.cos(i * 2.4) * (0.014 + i * 0.0055), 0.0245, Math.sin(i * 2.4) * (0.014 + i * 0.0055)])), ...n(4, i => part(ball(0.007, 7, 5), GREEN, [Math.cos(i * 1.7 + 1) * 0.034, 0.03, Math.sin(i * 1.7 + 1) * 0.034], [0, i, 0], [1.4, 0.4, 0.8]))),
      put(0.165, 0.09, 0.5, part(cyl(0.042, 0.042, 0.02, 24, ), '#4fae5a', [0, 0.03, 0], [H, 0, 0], [1, 1, 1]), part(cyl(0.036, 0.036, 0.022, 24), '#ff6b6b', [0, 0.032, 0], [H, 0, 0])), put(0.15, -0.02, 0, cup(GOLD, '#ff9f43')), put(-0.15, 0.13, 0, part(cyl(0.02, 0.024, 0.05, 16), '#ffe9a8', [0, 0.03, 0]), part(cyl(0.015, 0.015, 0.012, 14), RED, [0, 0.06, 0])),
      put(0.14, -0.16, 0, part(new SphereGeometry(0.066, 22, 10, 0, TAU, H, H), '#3a3046', [0, 0.125, 0]), part(cyl(0.067, 0.067, 0.006, 24), '#8d86a8', [0, 0.126, 0]), ...n(3, i => part(cyl(0.005, 0.005, 0.1, 8), '#5a4a72', [Math.cos(i * 2.09) * 0.045, 0.045, Math.sin(i * 2.09) * 0.045], [Math.sin(i * 2.09) * -0.25, 0, Math.cos(i * 2.09) * 0.25])), ...n(3, i => part(new THREE.CapsuleGeometry(0.008, 0.034, 4, 8), '#c0533a', [-0.022 + i * 0.022, 0.135, 0.0], [H, 0, 0])))],
    lit: [], pool: [0.1, -0.1, 0.18, '#ff9a4a'], live: [smoke(k, [0.13, 0.12, -0.155], '#fff3ea', 0.018, 0.14)], spot: [-0.05, 0.11], walls: [[0.14, -0.16, 0.08], [-0.13, -0.05, 0.07]],
  }),
  doce: k => ({
    set: [patch(0.25, '#ffc9d6', 0.03), put(0, -0.1, 0, part(new ConeGeometry(0.075, 0.2, 22), '#e8a95c', [0, 0.1, 0], [Math.PI, 0, 0]), ...n(4, i => part(new TorusGeometry(0.02 + i * 0.0165, 0.0032, 6, 22), '#c98842', [0, 0.055 + i * 0.044, 0], [H, 0, 0])), part(ball(0.078, 22, 16), '#ffb3c4', [0, 0.225, 0], [0, 0, 0], [1, 0.9, 1]), part(ball(0.062, 20, 14), '#fff3dc', [0.004, 0.297, 0], [0, 0, 0], [1, 0.92, 1]), part(ball(0.046, 18, 12), '#8a5638', [0, 0.355, 0]), part(ball(0.016), RED, [0.004, 0.408, 0]),
        ...n(12, i => part(new THREE.CapsuleGeometry(0.003, 0.009, 3, 6), FESTA[i % 5], [Math.cos(i * 2.4) * 0.073, 0.24 + (i % 3) * 0.012, Math.sin(i * 2.4) * 0.073], [i, i * 2, 0])), part(cyl(0.05, 0.06, 0.04, 20), CREAM, [0, 0.02, 0])),
      ...[[0.15, 0.03, '#ff8fa3', '#ffe39a'], [-0.16, 0.01, '#8a5638', '#ffb3c4'], [0.19, 0.12, LILAC, '#ffffff']].map(([x, z, a, b]) => put(x, z, 0, part(cyl(0.036, 0.026, 0.04, 16), a, [0, 0.02, 0]), part(ball(0.038, 16, 10), b, [0, 0.043, 0], [0, 0, 0], [1, 0.62, 1]), part(ball(0.023, 14, 9), b, [0, 0.065, 0], [0, 0, 0], [1, 0.75, 1]), part(ball(0.0095), RED, [0, 0.085, 0]))),
      ...[[-0.2, 0.12, RED], [-0.215, -0.1, TEAL], [0.2, -0.1, GOLD]].map(([x, z, c]) => put(x, z, 0.2, pole(0.13), part(cyl(0.034, 0.034, 0.012, 22), c, [0, 0.15, 0], [H, 0, 0]), part(new TorusGeometry(0.017, 0.005, 7, 18), '#ffffff', [0, 0.15, 0.005])))],
    lit: [], pool: [0, -0.03, 0.2, '#ffb3c4'], live: [], spot: [0, 0.1], walls: [[0, -0.1, 0.1], [0.15, 0.03, 0.05], [-0.16, 0.01, 0.05]],
  }),
  gato: k => {
    const c = thing(k, cat(), [0.1, 0.205, -0.085]), tail = thing(k, [part(new THREE.CapsuleGeometry(0.0075, 0.05, 5, 10).translate(0, 0.03, 0), '#f0a35e')], [0.1, 0.215, -0.127]), y = thing(k, [part(ball(0.036, 18, 14), LILAC), ...n(4, i => part(new TorusGeometry(0.0355, 0.0032, 6, 22), '#b9a2ff', [0, 0, 0], [i * 0.8, i * 0.7, 0]))], [-0.06, 0.04, 0.19]);
    return {
      set: [patch(0.24, '#ffe0b8', 0), patch(0.17, '#ffc8a0', 0, 0.009), at(0.1, 0, -0.09, 0, part(cyl(0.02, 0.02, 0.2, 14), '#d9b88a', [0, 0.1, 0]), part(cyl(0.075, 0.075, 0.014, 24), TEAL, [0, 0.2, 0]), part(box(0.15, 0.016, 0.12, 0.005), TEAL, [0, 0.01, 0])),
        at(-0.09, 0, -0.12, 0.15, part(cyl(0.018, 0.018, 0.12, 14), '#d9b88a', [0, 0.06, 0]), part(box(0.12, 0.095, 0.11, 0.02), TEAL, [0, 0.165, 0]), part(cyl(0.032, 0.032, 0.01, 20), INK, [0, 0.165, 0.053], [H, 0, 0]), ...[-1, 1].map(s => part(new ConeGeometry(0.024, 0.04, 4), TEAL, [s * 0.036, 0.232, 0])), part(box(0.12, 0.014, 0.1, 0.005), TEAL, [0, 0.008, 0])),
        put(-0.18, 0.07, 0, part(cyl(0.032, 0.038, 0.018, 18), PINK, [0, 0.01, 0]), ...n(5, i => part(ball(0.008, 6, 5), '#a8683c', [Math.cos(i * 1.26) * 0.014, 0.021, Math.sin(i * 1.26) * 0.014]))), put(0.19, 0.08, 0.3, cushion(PINK), at(0, 0.03, 0, 0.8, big(0.78, cat('#6d6680')))), put(-0.2, -0.02, 0, part(ball(0.018, 12, 8), '#9fb6c9', [0, 0.012, 0], [0, 0, 0], [1.5, 0.7, 0.8]), part(new ConeGeometry(0.012, 0.018, 3), '#9fb6c9', [-0.032, 0.012, 0], [0, 0, -H]))],
      lit: [], pool: null, live: [still(c), { o: tail, tick: t => { tail.rotation.set(-0.4, 0, Math.sin(t * 1.9) * 0.6); } }, { o: y, tick: t => { const u = Math.sin(t * 0.6); y.position.x = -0.02 + u * 0.07; y.rotation.z = -u * 2; } }], spot: [0.02, 0.085], walls: [[0.1, -0.09, 0.09], [-0.09, -0.12, 0.08], [0.19, 0.08, 0.06]],
    };
  },
  cachorro: k => {
    const tail = thing(k, [part(new THREE.CapsuleGeometry(0.007, 0.03, 5, 10).translate(0, 0.02, 0), '#d99a5b')], [0.095, 0.045, 0.02]);
    return {
      set: [patch(0.25, '#a9d98a', 0.05), at(-0.07, 0, -0.11, 0.2, part(box(0.18, 0.13, 0.15, 0.01), '#f0c98a', [0, 0.065, 0]), part(prism(0.18, 0.08, 0.145), '#f0c98a', [0, 0.128, 0]), ...[-1, 1].map(s => part(box(0.145, 0.018, 0.18, 0.006), RED, [s * 0.052, 0.172, 0], [0, 0, -s * 0.72])), part(cyl(0.04, 0.04, 0.012, 22), '#5a2f1c', [0, 0.072, 0.072], [H, 0, 0]), part(box(0.08, 0.07, 0.012, 0.002), '#5a2f1c', [0, 0.036, 0.0722]), part(ball(0.012, 8, 6), CREAM, [-0.012, 0.142, 0.077]), part(ball(0.012, 8, 6), CREAM, [0.012, 0.142, 0.077]), part(box(0.03, 0.01, 0.012, 0.003), CREAM, [0, 0.142, 0.077])),
        at(0.1, 0, 0.055, 0.25, dog()), put(-0.19, 0.06, 0, part(cyl(0.032, 0.038, 0.02, 18), TEAL, [0, 0.011, 0]), ...n(5, i => part(ball(0.008, 6, 5), '#a8683c', [Math.cos(i * 1.26) * 0.014, 0.023, Math.sin(i * 1.26) * 0.014]))), put(0.02, 0.2, 0.5, part(cyl(0.007, 0.007, 0.05, 10), CREAM, [0, 0.012, 0], [0, 0, H]), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(ball(0.0105, 10, 8), CREAM, [s * 0.026, 0.012, q * 0.008])))),
        ...[[0.21, -0.1], [0.16, -0.17], [0.24, -0.015]].map(([x, z], i) => put(x, z, -0.7 + i * 0.3, ...n(3, j => part(box(0.018, 0.075 - (j % 2) * 0.01, 0.008, 0.004), '#ffffff', [-0.028 + j * 0.028, 0.037, 0])), part(box(0.09, 0.01, 0.006, 0.002), '#ffffff', [0, 0.042, -0.006]))), put(0.2, 0.15, 0, part(ball(0.02, 14, 10), '#c9e85c', [0, 0.02, 0]))],
      lit: [], pool: null, live: [{ o: tail, tick: (t, f) => { tail.rotation.set(-0.7, 0, Math.sin(t * (4 + f * 9)) * 0.55); } }], spot: [-0.045, 0.105], walls: [[-0.07, -0.11, 0.12], [0.1, 0.05, 0.05], [0.21, -0.1, 0.05]],
    };
  },
  arte: () => ({
    set: [patch(0.25, '#fff1dc', 0.05), ...[['#8fd0c0', -0.12, 0.1, 0.05], [PINK, 0.05, 0.17, 0.042], [GOLD, 0.17, 0.06, 0.05], ['#9cc0ff', -0.18, -0.02, 0.036]].map(([c, x, z, r]) => put(x, z, 0, part(ball(r, 16, 8), c, [0, 0, 0], [0, 0, 0], [1, 0.22, 0.85]))),
      at(0.02, 0, -0.09, 0, part(box(0.27, 0.2, 0.014, 0.004), '#ffffff', [0, 0.215, 0.006], [-0.1, 0, 0]), ...[-1, 1].map(s => part(box(0.014, 0.34, 0.014, 0.004), WOOD, [s * 0.075, 0.16, -0.006], [-0.1, 0, s * 0.14])), part(box(0.014, 0.33, 0.014, 0.004), WOOD, [0, 0.145, -0.075], [0.3, 0, 0]), part(box(0.24, 0.016, 0.034, 0.004), WOOD, [0, 0.108, 0.02]),
        at(0, 0, 0.014, 0, part(ball(1, 16, 8), '#8fc7f5', [0, 0.25, 0.002], [-0.1, 0, 0], [0.118, 0.055, 0.004]), part(ball(1, 16, 8), '#57b96a', [-0.03, 0.17, 0.011], [-0.1, 0, 0], [0.09, 0.034, 0.004]), part(ball(1, 16, 8), GREEN, [0.05, 0.16, 0.013], [-0.1, 0, 0], [0.075, 0.025, 0.004]), part(cyl(0.022, 0.022, 0.006, 18), GOLD, [0.06, 0.262, 0.003], [H - 0.1, 0, 0]), part(cyl(0.02, 0.02, 0.006, 5), RED, [-0.045, 0.196, 0.0125], [H - 0.1, 0, 0]))),
      put(0.185, -0.08, 0, ...[[RED, 0, 0], [TEAL, 0.045, 0.045], [GOLD, -0.012, 0.075]].map(([c, x, z]) => [part(cyl(0.026, 0.023, 0.04, 16), '#d8dce6', [x, 0.02, z]), part(cyl(0.023, 0.023, 0.004, 16), c, [x, 0.041, z])])),
      put(-0.18, -0.13, 0, part(cyl(0.034, 0.028, 0.07, 16), LILAC, [0, 0.035, 0]), ...n(4, i => { const a = i * 1.6; return at(Math.cos(a) * 0.014, 0.05, Math.sin(a) * 0.014, 0, move([part(cyl(0.0055, 0.0055, 0.1, 8), FESTA[i], [0, 0.05, 0]), part(new ConeGeometry(0.0055, 0.016, 8), '#f3dcb8', [0, 0.108, 0])], new THREE.Matrix4().makeRotationZ(-Math.cos(a) * 0.22))); })), put(-0.1, 0.1, 0, stool(RED))],
    lit: [], pool: null, live: [], spot: [-0.1, 0.1], lift: 0.068, walls: [[0.02, -0.1, 0.14], [0.19, -0.05, 0.08], [-0.18, -0.13, 0.05]],
  }),
  foto: k => {
    const flash = k.glow([part(new IcosahedronGeometry(0.05, 0), '#ffffff')]); flash.position.set(-0.048, 0.335, -0.03);
    return {
      set: [patch(0.24, '#cfd9ff', 0.03), at(0, 0, -0.07, 0, ...n(3, i => part(cyl(0.007, 0.007, 0.21, 8), INK, [Math.cos(i * 2.09 + 0.5) * 0.05, 0.095, Math.sin(i * 2.09 + 0.5) * 0.05], [Math.sin(i * 2.09 + 0.5) * -0.5, 0, Math.cos(i * 2.09 + 0.5) * 0.5])), part(box(0.22, 0.13, 0.085, 0.022), RED, [0, 0.255, 0]), part(box(0.222, 0.045, 0.087, 0.01), CREAM, [0, 0.235, 0]), part(cyl(0.05, 0.05, 0.05, 28), '#4a4158', [0.02, 0.25, 0.06], [H, 0, 0]), part(cyl(0.04, 0.04, 0.054, 28), INK, [0.02, 0.25, 0.06], [H, 0, 0]), part(ball(0.03, 18, 12), '#6aa8f0', [0.02, 0.25, 0.082], [0, 0, 0], [1, 1, 0.35]), part(ball(0.008), '#ffffff', [0.032, 0.262, 0.091]), part(box(0.045, 0.026, 0.05, 0.006), INK, [-0.05, 0.33, 0]), part(cyl(0.012, 0.012, 0.014, 14), GOLD, [0.075, 0.326, 0])),
        ...[[-0.23, 0.02], [0.23, 0.02]].map(([x, z]) => put(x, z, 0, pole(0.19))), rope([-0.225, 0.155, 0.02], [0.225, 0.155, 0.02], 0.035), ...along([-0.225, 0.155, 0.02], [0.225, 0.155, 0.02], 0.035, 7, (p, i) => i > 1 && i < 5 ? [] : at(p[0], p[1] - 0.026, p[2] + 0.002, 0, part(box(0.042, 0.05, 0.003, 0.001), '#ffffff'), part(box(0.034, 0.032, 0.004, 0.001), ['#ffb98d', '#8fd0c0', 0, 0, 0, '#9cc0ff', '#ff8fa3'][i] || PINK, [0, 0.005, 0.001]))),
        put(0.17, 0.13, 0.3, part(box(0.05, 0.004, 0.06, 0.001), '#ffffff', [0, 0.012, 0]), part(box(0.04, 0.005, 0.038, 0.001), '#ffd76b', [0, 0.013, -0.005]))],
      lit: [], pool: null, live: [{ o: flash, tick: t => { const u = (t * 0.2) % 1; flash.scale.setScalar(u < 0.03 ? Math.sin(u / 0.03 * Math.PI) * 1.2 + 1e-3 : 1e-3); } }], spot: [-0.02, 0.12], walls: [[0, -0.07, 0.1]],
    };
  },
  videogame: k => ({
    set: [tiles(5, 5, 0.088, (x, z) => (x + z) % 2 ? '#3f3273' : '#52429a'), at(-0.06, 0, -0.11, 0.12, part(box(0.17, 0.3, 0.12, 0.014), LILAC, [0, 0.15, -0.01]), part(box(0.145, 0.11, 0.02, 0.006), INK, [0, 0.215, 0.05], [-0.16, 0, 0]), part(box(0.172, 0.05, 0.075, 0.012), GOLD, [0, 0.135, 0.06], [0.25, 0, 0]), part(cyl(0.004, 0.004, 0.03, 8), INK, [-0.045, 0.172, 0.068]), part(ball(0.0115), RED, [-0.045, 0.19, 0.068]), ...n(3, i => part(cyl(0.009, 0.009, 0.01, 12), [RED, '#37b38a', '#6aa8f0'][i], [0.012 + i * 0.024, 0.162, 0.07], [0.25, 0, 0])), part(box(0.172, 0.042, 0.03, 0.008), PINK, [0, 0.297, 0.052])),
      at(0.135, 0, -0.1, -0.2, part(box(0.15, 0.09, 0.045, 0.018), CREAM, [0, 0.062, 0], [-0.45, 0, 0]), ...[-1, 1].map(s => part(ball(0.033, 14, 10), CREAM, [s * 0.066, 0.042, 0.016], [0, 0, 0], [0.8, 1.2, 0.8])), part(box(0.032, 0.0105, 0.01, 0.002), INK, [-0.04, 0.078, 0.02], [-0.45, 0, 0]), part(box(0.0105, 0.032, 0.01, 0.002), INK, [-0.04, 0.078, 0.02], [-0.45, 0, 0]), ...n(4, i => part(cyl(0.0068, 0.0068, 0.01, 12), FESTA[i], [0.042 + Math.cos(i * H) * 0.0145, 0.078 + Math.sin(i * H) * 0.013, 0.021 - Math.sin(i * H) * 0.006], [H - 0.45, 0, 0]))),
      put(0.13, 0.1, 0, part(ball(0.07, 20, 14), RED, [0, 0.036, 0], [0, 0, 0], [1, 0.66, 1]), part(ball(0.045, 16, 12), RED, [0, 0.076, -0.03])), put(-0.19, 0.08, 0, ...n(3, i => part(box(0.04, 0.012, 0.05, 0.003), FESTA[i + 1], [0, 0.017 + i * 0.013, 0], [0, i * 0.3, 0])))],
    lit: [], pool: [-0.05, 0.02, 0.22, '#a98bff'], live: [(() => { const s = screen(0.125, 0.085, [-0.056, 0.2175, -0.046], -0.16, ['#1f1a4a', '#4fd1b5', '#ff5d8f', '#1f1a4a', '#ffd76b'], 1.6); s.o.rotation.y = 0.12; return s; })(), (() => { const h = k.glow([...[[1, 3], [2, 4], [3, 3], [1, 2], [2, 3], [3, 2], [2, 2], [2, 1], [0, 3], [4, 3], [0, 4 - 0], [4, 4], [1, 4], [3, 4], [2, 3], [0, 2.99], [1, 1.99]].map(([x, y]) => part(new BoxGeometry(0.0105, 0.0105, 0.0105), '#ff5d6c', [(x - 2) * 0.0105, (y - 2) * 0.0105, 0]))]); h.position.set(0.135, 0.2, -0.1); return { o: h, tick: t => { h.position.y = 0.2 + Math.sin(t * 2) * 0.012; h.rotation.y = Math.sin(t) * 0.6; } }; })()], spot: [-0.02, 0.09], walls: [[-0.06, -0.12, 0.12], [0.135, -0.1, 0.08], [0.13, 0.1, 0.07]],
  }),
  computador: k => {
    const ant = k.glow([part(ball(0.009, 10, 8), '#ff5d6c')]); ant.position.set(0.17, 0.172, 0.06);
    return {
      set: [patch(0.24, '#bfe6e0', 0.02), at(-0.03, 0, -0.1, 0, part(box(0.31, 0.014, 0.13, 0.005), CREAM, [0, 0.105, 0]), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(cyl(0.006, 0.006, 0.105, 8), WOOD, [s * 0.14, 0.05, q * 0.05]))), part(box(0.17, 0.115, 0.014, 0.008), INK, [-0.02, 0.19, -0.025]), part(box(0.016, 0.03, 0.014, 0.003), '#8d86a8', [-0.02, 0.126, -0.028]), part(cyl(0.032, 0.032, 0.005, 18), '#8d86a8', [-0.02, 0.115, -0.025]), part(box(0.11, 0.007, 0.036, 0.003), '#dfe5ee', [-0.03, 0.116, 0.035]), ...n(8, i => part(box(0.01, 0.004, 0.01, 0.001), i % 3 ? '#ffffff' : PINK, [-0.072 + (i % 8) * 0.012, 0.121, 0.035])), at(0.105, 0.112, 0.02, 0, cup(GOLD)), at(0.115, 0.112, -0.035, 0, big(0.7, pot(TEAL))), part(ball(0.009, 10, 8), '#ffffff', [0.05, 0.117, 0.035], [0, 0, 0], [0.8, 0.5, 1.2])),
        put(-0.05, 0.09, 0, stool(TEAL)), at(0.17, -0.008, 0.06, -0.35, part(box(0.07, 0.06, 0.055, 0.014), '#e9edf5', [0, 0.05, 0]), part(box(0.08, 0.056, 0.06, 0.016), '#ffffff', [0, 0.116, 0]), part(box(0.064, 0.034, 0.006, 0.006), INK, [0, 0.116, 0.029]), ...[-1, 1].flatMap(s => [part(cyl(0.007, 0.007, 0.003, 12), '#7ff0d5', [s * 0.014, 0.119, 0.0325], [H, 0, 0]), part(cyl(0.014, 0.014, 0.02, 14), '#5a4a72', [s * 0.03, 0.014, 0.004], [0, 0, H]), part(ball(0.0115), '#c3cbe0', [s * 0.046, 0.052, 0.01])]), part(cyl(0.0025, 0.0025, 0.026, 6), '#8d86a8', [0, 0.156, 0]), part(ball(0.007, 8, 6), PINK, [0, 0.053, 0.029]))],
      lit: [], pool: [-0.03, 0.0, 0.2, '#9fd8ff'], live: [screen(0.152, 0.098, [-0.05, 0.19, -0.1165], 0, ['#1d2a5a', '#26407a', '#4fd1b5', '#1d2a5a', '#8f73e0'], 0.5), { o: ant, tick: t => ant.scale.setScalar(0.75 + Math.max(0, Math.sin(t * 4)) * 0.6) }], spot: [-0.05, 0.09], lift: 0.068, walls: [[-0.03, -0.1, 0.15], [0.17, 0.06, 0.06]],
    };
  },
  viagem: k => {
    const fly = thing(k, [part(new THREE.CapsuleGeometry(0.02, 0.085, 6, 14), '#ffffff', [0, 0, 0], [H, 0, 0]), part(ball(1, 14, 8), RED, [0, 0, 0.004], [0, 0, 0], [0.085, 0.005, 0.02]), part(ball(1, 10, 6), RED, [0, 0.004, -0.052], [0, 0, 0], [0.034, 0.004, 0.011]), part(ball(1, 10, 6), RED, [0, 0.022, -0.055], [0, 0, 0], [0.004, 0.024, 0.012]), part(ball(0.011), '#6aa8f0', [0, 0.012, 0.045])]);
    return {
      set: [patch(0.25, '#d9d3ea', 0.02), ...n(4, i => put(-0.13 + i * 0.085, 0.16, 0, part(new BoxGeometry(0.045, 0.014, 0.012), '#ffffff', [0, 0.006, 0]))),
        at(0.05, 0, -0.07, -0.25, part(box(0.2, 0.15, 0.075, 0.02), '#f0a03c', [0, 0.09, 0]), ...[-1, 1].map(s => part(box(0.018, 0.154, 0.08, 0.004), '#a8683c', [s * 0.062, 0.09, 0])), part(new TorusGeometry(0.03, 0.007, 8, 18, Math.PI), '#a8683c', [0, 0.163, 0]), part(cyl(0.022, 0.022, 0.004, 18), RED, [0.012, 0.105, 0.0385], [H, 0, 0]), part(box(0.042, 0.026, 0.004, 0.002), TEAL, [-0.022, 0.06, 0.0385], [0, 0, 0.2]), part(cyl(0.013, 0.013, 0.004, 5), '#ffffff', [0.032, 0.062, 0.0385], [H, 0, 0])),
        at(-0.05, 0, -0.12, 0.2, part(box(0.11, 0.09, 0.06, 0.016), TEAL, [0, 0.055, 0]), part(new TorusGeometry(0.018, 0.005, 7, 14, Math.PI), BARK, [0, 0.099, 0])),
        put(-0.18, 0.0, 0.15, pole(0.27, BARK), ...[[0.245, 1, GOLD], [0.2, -1, PINK], [0.155, 1, '#8fd0c0']].map(([y, s, c]) => [part(box(0.085, 0.032, 0.01, 0.003), c, [s * 0.022, y, 0.006]), part(new ConeGeometry(0.0225, 0.028, 4), c, [s * 0.077, y, 0.006], [0, 0, -s * H], [1, 1, 0.3])])),
        put(0.2, 0.09, 0, part(cyl(0.028, 0.032, 0.012, 18), WOOD, [0, 0.006, 0]), part(cyl(0.005, 0.005, 0.03, 8), WOOD, [0, 0.022, 0]), part(ball(0.042, 20, 14), '#4aa3d6', [0, 0.078, 0]), ...n(5, i => part(ball(0.02, 10, 7), '#63c56b', [Math.cos(i * 1.4) * 0.029, 0.078 + Math.sin(i * 2.3) * 0.02, Math.sin(i * 1.4) * 0.029], [0, -i * 1.4, 0], [0.75, 1, 0.9])), part(new TorusGeometry(0.047, 0.003, 6, 24), GOLD, [0, 0.078, 0], [0, 0, 0.4]))],
      lit: [], pool: null, live: [{ o: fly, tick: t => { const a = t * 0.75; fly.position.set(Math.cos(a) * 0.2, 0.36 + Math.sin(a * 2) * 0.02, -0.04 + Math.sin(a) * 0.14); fly.rotation.set(0, -a, 0.32); } }], spot: [-0.05, 0.1], walls: [[0.05, -0.08, 0.12], [-0.05, -0.12, 0.08], [0.2, 0.09, 0.05]],
    };
  },
  estrelas: k => {
    const stars = [[-0.13, 0.3, 0.02], [0.02, 0.4, -0.1], [0.19, 0.27, 0.05]].map(([x, y, z], i) => { const m = k.glow([...n(5, j => part(new ConeGeometry(0.0115, 0.028, 4), '#ffe39a', [Math.sin(j * TAU / 5) * 0.018, Math.cos(j * TAU / 5) * 0.018, 0], [0, 0, -j * TAU / 5], [1, 1, 0.5])), part(ball(0.0145, 10, 8), '#ffe39a', [0, 0, 0], [0, 0, 0], [1, 1, 0.5])]); m.position.set(x, y, z); return { o: m, tick: t => { m.position.y = y + Math.sin(t * 1.1 + i * 2) * 0.014; m.rotation.y = Math.sin(t * 0.9 + i) * 0.6; m.scale.setScalar(0.9 + Math.sin(t * 2.3 + i * 2) * 0.16); } }; });
    return {
      set: [patch(0.25, '#5a4a9a', 0.02), patch(0.2, '#6d5cb4', 0.02, 0.009), at(-0.09, 0, -0.1, 0.25, part(cyl(0.1, 0.105, 0.085, 28), CREAM, [0, 0.042, 0]), part(new SphereGeometry(0.1, 28, 14, 0, TAU, 0, H), '#8fa8ff', [0, 0.085, 0]), part(new SphereGeometry(0.1015, 10, 14, 1.25, 0.65, 0.05, H - 0.1), INK, [0, 0.085, 0]), part(cyl(0.102, 0.102, 0.01, 28), GOLD, [0, 0.086, 0]), part(box(0.036, 0.056, 0.012, 0.005), WOOD, [0, 0.03, 0.102])),
        at(0.12, 0, -0.02, 0, ...n(3, i => part(cyl(0.006, 0.006, 0.17, 8), BARK, [Math.cos(i * 2.09 + 0.5) * 0.037, 0.075, Math.sin(i * 2.09 + 0.5) * 0.037], [Math.sin(i * 2.09 + 0.5) * -0.45, 0, Math.cos(i * 2.09 + 0.5) * 0.45])), move([part(cyl(0.025, 0.021, 0.13, 20), RED, [0, 0.03, 0]), part(cyl(0.029, 0.029, 0.02, 20), GOLD, [0, 0.098, 0]), part(cyl(0.024, 0.024, 0.004, 20), '#bfe3ff', [0, 0.1085, 0]), part(cyl(0.0155, 0.0155, 0.05, 16), GOLD, [0, -0.055, 0]), part(cyl(0.018, 0.018, 0.012, 16), INK, [0, -0.084, 0])], new THREE.Matrix4().makeTranslation(0, 0.165, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.5, 0.2, -0.75))))),
        put(0.04, 0.2, 0, part(ball(0.018, 10, 8), '#8d86b8', [0, 0.006, 0], [0, 0, 0], [1.3, 0.7, 1])), put(-0.2, 0.07, 0, part(ball(0.026, 12, 9), '#8d86b8', [0, 0.008, 0], [0, 0, 0], [1.2, 0.8, 1]))],
      lit: put(0.215, 0.11, 0, part(new TorusGeometry(0.028, 0.0105, 10, 22, Math.PI * 1.15), '#fff0cf', [0, 0.06, 0], [0, 0, 1.9])), pool: [0.03, 0.04, 0.22, '#9fa8ff'], live: stars, spot: [0.02, 0.11], walls: [[-0.09, -0.1, 0.12], [0.12, -0.02, 0.06]],
    };
  },
  costura: k => ({
    set: [patch(0.24, '#ffd9c4', 0), patch(0.17, '#ffb9a8', 0, 0.009), at(-0.08, 0, -0.1, 0.15, ...[-1, 1].map(s => [part(cyl(0.006, 0.006, 0.25, 10), WOOD, [s * 0.11, 0.125, 0]), part(box(0.014, 0.012, 0.09, 0.004), WOOD, [s * 0.11, 0.006, 0])]), part(cyl(0.006, 0.006, 0.24, 10), WOOD, [0, 0.245, 0], [0, 0, H]),
        ...n(4, i => { const x = -0.078 + i * 0.052, c = [RED, GOLD, '#8fd0c0', LILAC][i]; return [part(box(0.012, 0.09, 0.066, 0.005), c, [x, 0.17, 0]), part(box(0.011, 0.034, 0.03, 0.005), c, [x, 0.195, 0.042], [0.35, 0, 0]), part(new TorusGeometry(0.012, 0.002, 5, 12, Math.PI * 1.3), '#8d86a8', [x, 0.233, 0], [0, H, 0])]; })),
      at(0.13, 0, -0.08, -0.2, part(ball(0.075, 24, 18), '#ff8fa3', [0, 0.07, 0]), ...n(6, i => part(new TorusGeometry(0.0745, 0.0045, 6, 34), i % 2 ? '#ffb3c4' : '#ff7a94', [0, 0.07, 0], [i * 0.55, i * 0.5, 0])), ...[-1, 1].map(s => [part(cyl(0.0055, 0.0055, 0.21, 10), '#c08650', [s * 0.012, 0.14, 0.004], [0.25, 0, s * 0.62]), part(ball(0.0115), GOLD, [s * -0.049, 0.226, 0.03])])),
      put(0.19, 0.08, 0, part(cyl(0.042, 0.034, 0.04, 18), '#d9a35f', [0, 0.02, 0]), ...[[TEAL, -0.015, 0], [GOLD, 0.017, 0.008], [LILAC, 0, -0.018]].map(([c, x, z]) => part(ball(0.02, 12, 9), c, [x, 0.046, z]))), put(-0.18, 0.08, 0.2, ...n(3, i => part(box(0.075, 0.016, 0.06, 0.007), FESTA[i + 1], [0, 0.012 + i * 0.017, 0], [0, i * 0.12, 0]))), put(0, 0.12, 0, cushion('#8fd0c0'))],
    lit: [], pool: null, live: [], spot: [0, 0.12], lift: 0.036, walls: [[-0.08, -0.1, 0.13], [0.13, -0.08, 0.09]],
  }),
  violao: k => ({
    set: [deck(0.46, 0.4, 7, '#7a4fa8', '#8a5cc0'), at(0.05, DECK, -0.1, -0.12, move([part(ball(1, 22, 16), '#e09a4a', [0, 0.06, 0], [0, 0, 0], [0.064, 0.058, 0.021]), part(ball(1, 22, 16), '#e09a4a', [0, 0.126, 0], [0, 0, 0], [0.048, 0.044, 0.021]), part(cyl(0.021, 0.021, 0.004, 22), INK, [0, 0.098, 0.02], [H, 0, 0]), part(box(0.038, 0.01, 0.008, 0.003), '#5a2f1c', [0, 0.048, 0.021]), part(box(0.017, 0.15, 0.012, 0.003), '#6b4634', [0, 0.215, 0.011]), part(box(0.028, 0.042, 0.012, 0.004), '#5a2f1c', [0, 0.305, 0.008]), ...n(3, i => part(box(0.001, 0.21, 0.001, 0.0004), '#fff6e6', [-0.005 + i * 0.005, 0.155, 0.0245]))], new THREE.Matrix4().makeRotationX(-0.16)), ...[-1, 1].map(s => part(cyl(0.005, 0.005, 0.11, 8), INK, [s * 0.05, 0.05, -0.03], [0.35, 0, s * 0.3]))),
      at(0.18, DECK, -0.05, -0.3, part(box(0.1, 0.085, 0.06, 0.01), '#3a3046', [0, 0.045, 0]), part(box(0.085, 0.056, 0.006, 0.003), '#c9a97a', [0, 0.038, 0.029]), ...n(4, i => part(cyl(0.005, 0.005, 0.006, 10), GOLD, [-0.03 + i * 0.02, 0.077, 0.031], [H, 0, 0]))),
      at(-0.13, DECK, -0.02, 0, part(cyl(0.03, 0.034, 0.008, 18), INK, [0, 0.004, 0]), part(cyl(0.004, 0.004, 0.24, 8), '#8d86a8', [0, 0.12, 0]), part(cyl(0.009, 0.007, 0.034, 12), INK, [0, 0.252, 0.012], [0.9, 0, 0]), part(ball(0.0155, 12, 10), '#c3cbe0', [0, 0.262, 0.026])),
      ...[-1, 1].map(s => at(s * 0.215, 0, -0.18, 0, pole(0.36, '#5a4a72'))), part(cyl(0.006, 0.006, 0.44, 8), '#5a4a72', [0, 0.36, -0.18], [0, 0, H]), ...n(3, i => part(cyl(0.012, 0.022, 0.034, 14), INK, [-0.13 + i * 0.13, 0.34, -0.17], [-0.5, 0, 0]))],
    lit: n(3, i => part(cyl(0.019, 0.019, 0.004, 14), ['#ffb3c4', '#ffe9a8', '#bfe0ff'][i], [-0.13 + i * 0.13, 0.3265, -0.161], [-0.5, 0, 0])), pool: [0, 0.02, 0.26, '#ffc2d0'], live: notes(k, [[0.12, 0.24, -0.05], [-0.04, 0.27, -0.08], [0.2, 0.16, 0.02]]), spot: [-0.02, 0.09], lift: DECK, walls: [[0.05, -0.1, 0.09], [0.18, -0.05, 0.07], [-0.13, -0.02, 0.03]],
  }),
  bike: k => {
    const wheel = x => { const m = thing(k, [part(new TorusGeometry(0.062, 0.0085, 10, 32), INK), part(new TorusGeometry(0.053, 0.003, 6, 28), '#dfe5ee'), ...n(4, i => part(box(0.106, 0.0022, 0.0022, 0.0008), '#dfe5ee', [0, 0, 0], [0, 0, i * Math.PI / 4])), part(cyl(0.009, 0.009, 0.014, 12), '#8d86a8', [0, 0, 0], [H, 0, 0])], [x, 0.072, -0.06]); return m; };
    const a = wheel(-0.092), b = wheel(0.092), c = '#37b3a0', tube = (x1, y1, x2, y2, r = 0.0065) => { const d = Math.hypot(x2 - x1, y2 - y1); return part(cyl(r, r, d, 10), c, [(x1 + x2) / 2, (y1 + y2) / 2, -0.06], [0, 0, Math.atan2(y2 - y1, x2 - x1) - H]); };
    return {
      set: [tiles(6, 6, 0.076, (x, z) => z === 0 || z === 5 ? '#8fcf7a' : '#e8836a'), ...n(3, i => put(-0.15 + i * 0.15, 0.076, 0, part(new BoxGeometry(0.075, 0.015, 0.009), '#ffffff', [0, 0.0055, 0]))),
        tube(-0.092, 0.072, -0.012, 0.072), tube(-0.092, 0.072, -0.035, 0.155), tube(-0.012, 0.072, -0.042, 0.172), tube(-0.012, 0.072, 0.064, 0.158), tube(-0.037, 0.155, 0.062, 0.158), tube(0.092, 0.072, 0.058, 0.185), part(box(0.055, 0.012, 0.024, 0.006), BARK, [-0.045, 0.178, -0.06]), part(cyl(0.0045, 0.0045, 0.085, 8), INK, [0.056, 0.19, -0.06], [H, 0, 0]), ...[-1, 1].map(s => part(cyl(0.007, 0.007, 0.024, 10), RED, [0.052, 0.19, -0.06 + s * 0.045], [H, 0, 0])), part(cyl(0.017, 0.017, 0.006, 16), GOLD, [-0.012, 0.072, -0.05], [H, 0, 0]), part(box(0.05, 0.035, 0.05, 0.008), '#d9a35f', [0.1, 0.165, -0.06]), ...n(3, i => part(ball(0.011, 8, 6), [PINK, GOLD, '#ffffff'][i], [0.088 + i * 0.012, 0.188, -0.066 + (i % 2) * 0.014])),
        put(0.18, 0.09, 0, part(new SphereGeometry(0.038, 18, 10, 0, TAU, 0, H), RED, [0, 0.012, 0], [0, 0, 0], [1, 0.85, 1.25]), ...n(3, i => part(box(0.006, 0.008, 0.06, 0.002), '#ffffff', [-0.016 + i * 0.016, 0.044 - Math.abs(i - 1) * 0.003, 0]))), put(-0.2, -0.16, 0, pole(0.2, '#8d86a8'), part(cyl(0.036, 0.036, 0.006, 22), '#4a7fd6', [0, 0.2, 0.004], [H, 0, 0]), part(new TorusGeometry(0.01, 0.0022, 6, 14), '#ffffff', [-0.012, 0.194, 0.0085]), part(new TorusGeometry(0.01, 0.0022, 6, 14), '#ffffff', [0.012, 0.194, 0.0085]), part(box(0.018, 0.0025, 0.002, 0.0008), '#ffffff', [0, 0.206, 0.0085], [0, 0, 0.3]))],
      lit: [], pool: null, live: [a, b].map(m => ({ o: m, tick: (t, f) => { m.rotation.z = -t * 1.6 * f; } })), spot: [-0.04, 0.09], walls: [[0, -0.06, 0.08], [0.09, -0.06, 0.08], [-0.09, -0.06, 0.08]],
    };
  },
  treino: k => ({
    set: [tiles(5, 5, 0.088, (x, z) => (x + z) % 2 ? '#5d6680' : '#6d7894'), at(0, 0, -0.11, 0, ...[-1, 1].flatMap(s => [part(box(0.016, 0.17, 0.016, 0.004), GOLD, [s * 0.09, 0.085, 0]), part(box(0.016, 0.014, 0.11, 0.004), GOLD, [s * 0.09, 0.01, 0]), ...[[0.058, 0.018, RED], [0.046, 0.014, '#ffffff'], [0.034, 0.012, TEAL]].map(([r, w, c], i) => part(cyl(r, r, w, 26), c, [s * (0.128 + i * 0.018), 0.175, 0.01], [0, 0, H]))]), part(cyl(0.006, 0.006, 0.38, 10), '#dfe5ee', [0, 0.175, 0.01], [0, 0, H])),
      put(-0.02, 0.08, 0.1, part(box(0.2, 0.01, 0.085, 0.004), LILAC, [0, 0.016, 0]), part(cyl(0.013, 0.013, 0.085, 14), '#7a5cd6', [0.104, 0.022, 0], [H, 0, 0])), put(0.175, 0.03, 0, part(ball(0.056, 22, 16), '#ff8fa3', [0, 0.062, 0])),
      put(-0.18, 0.05, 0.6, part(cyl(0.007, 0.007, 0.06, 10), '#dfe5ee', [0, 0.024, 0], [0, 0, H]), ...[-1, 1].map(s => part(cyl(0.024, 0.024, 0.024, 6), INK, [s * 0.035, 0.024, 0], [0, 0, H]))), put(0.16, 0.15, 0, part(ball(0.026, 14, 10), TEAL, [0, 0.026, 0]), part(new TorusGeometry(0.016, 0.005, 7, 16), TEAL, [0, 0.052, 0])), put(-0.17, 0.16, 0, part(cyl(0.013, 0.013, 0.05, 12), '#6fd0f0', [0, 0.03, 0]), part(cyl(0.008, 0.01, 0.014, 10), '#ffffff', [0, 0.06, 0]))],
    lit: [], pool: null, live: [], spot: [-0.03, 0.08], walls: [[0, -0.11, 0.13], [0.175, 0.03, 0.06]],
  }),
  boteco: () => ({
    set: [tiles(6, 6, 0.074, (x, z) => (x * 2 + z) % 4 === 0 ? INK : (x + z) % 2 ? '#f3e4cb' : '#ffffff'), put(0.06, 0, 0, part(box(0.15, 0.012, 0.15, 0.004), GOLD, [0, 0.092, 0]), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(cyl(0.005, 0.005, 0.09, 8), GOLD, [s * 0.062, 0.045, q * 0.062]))),
        part(cyl(0.013, 0.013, 0.055, 14), '#8a5a2a', [-0.03, 0.126, -0.03]), part(cyl(0.006, 0.011, 0.026, 12), '#8a5a2a', [-0.03, 0.165, -0.03]), part(cyl(0.0135, 0.0135, 0.022, 14), GOLD, [-0.03, 0.124, -0.03]), ...[[0.03, 0.03], [-0.035, 0.04]].map(([x, z]) => [part(cyl(0.0125, 0.0095, 0.032, 14), '#ffc24d', [x, 0.114, z]), part(cyl(0.013, 0.0125, 0.01, 14), '#ffffff', [x, 0.134, z])]), part(cyl(0.028, 0.02, 0.01, 18), '#ffffff', [0.038, 0.103, -0.026]), ...n(5, i => part(ball(0.0085, 7, 5), '#d99a4a', [0.038 + Math.cos(i * 1.26) * 0.011, 0.112, -0.026 + Math.sin(i * 1.26) * 0.011]))),
      put(0.19, 0.04, -1.2, chair(GOLD)), put(-0.095, 0.05, 0.9, stool(GOLD)), at(-0.05, 0, -0.15, 0, part(box(0.3, 0.12, 0.07, 0.01), '#0d8a64', [0, 0.06, 0]), part(box(0.32, 0.014, 0.085, 0.005), WOOD, [0, 0.125, 0]), part(box(0.29, 0.1, 0.012, 0.003), WOOD, [0, 0.23, -0.03]), ...n(8, i => [part(cyl(0.0095, 0.0095, 0.034, 10), ['#4fae5a', '#8a5a2a', RED, '#6fd0f0'][i % 4], [-0.12 + i * 0.034, 0.215, -0.014]), part(cyl(0.004, 0.007, 0.016, 8), ['#4fae5a', '#8a5a2a', RED, '#6fd0f0'][i % 4], [-0.12 + i * 0.034, 0.24, -0.014])]), ...[-1, 1].map(s => part(cyl(0.006, 0.006, 0.2, 8), WOOD, [s * 0.14, 0.2, -0.03])), part(cyl(0.024, 0.024, 0.05, 18), '#dfe5ee', [0.1, 0.156, 0.005]), part(ball(0.009), RED, [0.1, 0.178, 0.028])),
      ...[-1, 1].map(s => put(s * 0.225, -0.16, 0, pole(0.36))), flags([-0.22, 0.33, -0.16], [0.22, 0.33, -0.16], 0.03, 9)],
    lit: bulbs([-0.22, 0.345, -0.158], [0.22, 0.345, -0.158], 0.02, 7), pool: [0, 0.0, 0.26], live: [], spot: [-0.1, 0.055], lift: 0.068, walls: [[0.06, 0, 0.1], [-0.05, -0.15, 0.13], [0.19, 0.04, 0.05]],
  }),
  danca: k => {
    const mirror = thing(k, [part(new IcosahedronGeometry(0.062, 2), '#cfd6ea'), ...n(26, i => { const y = 1 - (i + 0.5) / 13, q = Math.sqrt(1 - y * y), a = i * 2.4; return part(box(0.018, 0.018, 0.006, 0.001), ['#ffffff', '#ffd1dc', '#bfe0ff', '#fff0b8'][i % 4], [Math.cos(a) * q * 0.06, y * 0.06, Math.sin(a) * q * 0.06], [-Math.asin(y), H - a, 0, 'YXZ']); })], [0, 0.3, -0.05]);
    const floor = n(16, i => { const c = curve((i % 4 - 1.5) * 0.094, (Math.floor(i / 4) - 1.5) * 0.094), m = new THREE.Mesh(new BoxGeometry(0.09, 0.02, 0.09), new THREE.MeshBasicMaterial()); m.position.set(c.x, 0.008, c.z); return m; }), colors = ['#ff5d8f', '#ffd76b', '#4fd1b5', '#6aa8f0', '#a98bff'].map(c => new THREE.Color(c));
    const g = new THREE.Group().add(...floor);
    return {
      set: [part(box(0.42, 0.05, 0.42, 0.012), '#3a2f5a', [0, -0.012, 0]), ...[-1, 1].map(s => part(cyl(0.008, 0.01, 0.42, 10), '#5a4a72', [s * 0.2, 0.2, -0.16])), part(cyl(0.007, 0.007, 0.4, 10), '#5a4a72', [0, 0.41, -0.16], [0, 0, H]), part(cyl(0.005, 0.005, 0.12, 8), '#5a4a72', [0, 0.41, -0.105], [H, 0, 0]), part(cyl(0.0015, 0.0015, 0.06, 5), '#ffffff', [0, 0.385, -0.05]), ...[-1, 1].map(s => at(s * 0.205, 0.01, -0.07, -s * 0.5, speaker(0.13)))],
      lit: [], pool: [0, 0.02, 0.28, '#d99bff'], live: [{ o: g, tick: t => floor.forEach((m, i) => { const u = t * 0.9 + i * 1.37, a = Math.floor(u); m.material.color.copy(colors[(a + i * 3) % 5]).lerp(colors[(a + i * 3 + 1) % 5], Math.min(1, (u - a) * 4)); }) }, { o: mirror, tick: t => { mirror.rotation.y = t * 0.9; } }, ...notes(k, [[-0.12, 0.2, 0.02], [0.13, 0.22, 0]])], spot: [0, 0.06], lift: 0.018, walls: [[0.2, -0.07, 0.05], [-0.2, -0.07, 0.05]],
    };
  },
  pesca: k => {
    const fish = thing(k, [part(ball(1, 14, 10), '#ff9f43', [0, 0, 0], [0, 0, 0], [0.026, 0.015, 0.009]), part(new ConeGeometry(0.013, 0.02, 4), '#ff9f43', [-0.033, 0, 0], [0, 0, -H], [1, 1, 0.4]), part(ball(0.003, 6, 5), INK, [0.015, 0.004, 0.0085])]);
    return {
      set: [patch(0.265, '#ecd3a0', 0.06, 0.004), patch(0.215, '#3fa6c9', 0.08, 0.01), patch(0.14, '#2c86b5', 0.1, 0.013), ...n(6, i => part(box(0.1, 0.012, 0.028, 0.003), i % 2 ? WOOD : '#c08650', [-0.09, 0.05, 0.2 - i * 0.031])), ...[[-0.135, 0.19], [-0.045, 0.19], [-0.135, 0.05], [-0.045, 0.05]].map(([x, z]) => part(cyl(0.008, 0.008, 0.09, 8), BARK, [x, 0.03, z])),
        ...[[0.12, 0.09], [0.16, 0.03], [0.02, -0.13]].map(([x, z], i) => put(x, z, i, part(cyl(0.028, 0.028, 0.004, 18), '#4fae5a', [0, 0.015, 0]), ...(i === 1 ? [] : n(5, j => part(ball(0.009, 8, 6), '#ffb3c4', [Math.cos(j * 1.26) * 0.009, 0.023, Math.sin(j * 1.26) * 0.009], [0, -j * 1.26, 0.6], [1.3, 0.5, 0.8]))))), ...n(5, i => put(-0.2 + (i % 2) * 0.02, -0.12 + i * 0.022, 0, part(cyl(0.003, 0.004, 0.12 + (i % 3) * 0.02, 6), GREEN, [0, 0.06, 0]), part(new THREE.CapsuleGeometry(0.007, 0.02, 4, 8), '#8a5638', [0, 0.125 + (i % 3) * 0.02, 0]))),
        at(-0.1, 0.056, 0.07, 0, part(cyl(0.0035, 0.0055, 0.24, 8), WOOD, [0.06, 0.09, -0.03], [-0.5, 0, -0.75])), part(cyl(0.001, 0.001, 0.2, 4), '#ffffff', [0.056, 0.12, -0.015]), part(ball(0.0095, 10, 8), RED, [0.056, 0.02, -0.015]), at(-0.125, 0.056, 0.17, 0, part(cyl(0.02, 0.016, 0.03, 14), '#8fa8c9', [0, 0.015, 0]))],
      lit: [], pool: null, live: [{ o: fish, tick: t => { const u = (t * 0.24) % 1, j = Math.min(1, u * 3.2); fish.visible = u < 0.31; fish.position.set(0.06 + j * 0.1, Math.sin(j * Math.PI) * 0.13 + 0.005, -0.06); fish.rotation.z = (0.5 - j) * 2.4; } }], spot: [-0.085, 0.13], lift: 0.05, walls: [[0.05, -0.05, 0.15]],
    };
  },
  carro: k => {
    const lights = [RED, GOLD, '#37d38a'].map((c, i) => { const m = k.glow([part(ball(0.0125, 12, 8), c)]); m.position.set(-0.187, 0.232 - i * 0.032, -0.103); return m; }), g = new THREE.Group().add(...lights);
    return {
      set: [tiles(6, 6, 0.076, (x, z) => z === 0 || z === 5 ? '#a9d98a' : '#5d5672'), ...n(3, i => put(-0.152 + i * 0.152, 0.09, 0, part(new BoxGeometry(0.076, 0.015, 0.01), '#ffffff', [0, 0.0055, 0]))),
        at(0.03, 0.004, -0.04, 0.12, part(box(0.26, 0.062, 0.13, 0.026), RED, [0, 0.058, 0]), part(ball(1, 24, 16), RED, [-0.008, 0.088, 0], [0, 0, 0], [0.086, 0.066, 0.058]), part(ball(1, 24, 16), '#bfe6ff', [-0.008, 0.092, 0], [0, 0, 0], [0.076, 0.052, 0.0605]), part(box(0.012, 0.05, 0.12, 0.004), RED, [-0.008, 0.115, 0]), ...[-1, 1].flatMap(s => [-1, 1].map(q => [part(cyl(0.032, 0.032, 0.026, 22), INK, [s * 0.075, 0.032, q * 0.056], [H, 0, 0]), part(cyl(0.016, 0.016, 0.028, 16), '#dfe5ee', [s * 0.075, 0.032, q * 0.056], [H, 0, 0])])), ...[-1, 1].map(q => part(ball(0.013, 12, 8), '#fff3c9', [0.126, 0.066, q * 0.04], [0, 0, 0], [0.5, 1, 1])), part(box(0.012, 0.014, 0.12, 0.005), '#dfe5ee', [0.13, 0.036, 0]), part(box(0.1, 0.008, 0.08, 0.003), BARK, [-0.008, 0.156, 0]), part(box(0.05, 0.026, 0.045, 0.006), GOLD, [-0.02, 0.172, 0])),
        put(-0.2, -0.12, 0, pole(0.17, '#5a4a72'), part(box(0.042, 0.105, 0.03, 0.008), INK, [0, 0.215, 0])), put(0.2, 0.17, 0, part(new ConeGeometry(0.02, 0.05, 14), '#ff8a3c', [0, 0.028, 0]), part(cyl(0.0105, 0.0135, 0.01, 14), '#ffffff', [0, 0.03, 0]), part(box(0.046, 0.006, 0.046, 0.002), '#ff8a3c', [0, 0.003, 0])), put(-0.17, 0.15, 0, ...n(3, i => part(new TorusGeometry(0.026, 0.012, 9, 20), INK, [0, 0.012 + i * 0.022, 0], [H, 0, 0])))],
      lit: [], pool: [0.18, -0.02, 0.14], live: [{ o: g, tick: t => lights.forEach((m, i) => m.scale.setScalar(Math.floor(t * 0.4) % 3 === 2 - i ? 1.1 : 0.62)) }], spot: [-0.04, 0.12], walls: [[0.1, -0.04, 0.09], [-0.03, -0.04, 0.1], [-0.2, -0.12, 0.03]],
    };
  },
  soneca: k => ({
    set: [patch(0.25, '#cdeab0', 0.07), put(-0.19, -0.06, 0.4, palm(0.27)), put(0.17, -0.06, 2.6, palm(0.26)), part(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-0.165, 0.15, -0.055), V(0, 0.0, -0.05), V(0.145, 0.15, -0.055)), 18, 0.003, 5), CREAM), ...n(11, i => { const t = 0.12 + i / 10 * 0.76, x = (1 - t) ** 2 * -0.165 + t * t * 0.145, y = 0.15 * ((1 - t) ** 2 + t * t), w = Math.sin((t - 0.02) / 0.96 * Math.PI); return part(box(0.028, 0.008, 0.055 + w * 0.06, 0.003), i % 2 ? '#ffb98d' : '#ff8fa3', [x, y, -0.05], [0, 0, (t - 0.5) * 1.1]); }), part(ball(0.03, 14, 10), '#ffffff', [-0.068, 0.108, -0.05], [0, 0, -0.35], [1.1, 0.55, 1.3]),
      put(0.16, 0.12, 0.2, table(WOOD, 0.045, 0.05), at(0, 0.056, 0, 0, part(cyl(0.013, 0.01, 0.036, 14), '#ff9f43', [0, 0.018, 0]), part(cyl(0.0018, 0.0018, 0.05, 6), RED, [0.004, 0.044, 0], [0, 0, -0.25]))), put(-0.16, 0.13, 0.4, ...[-1, 1].map(s => part(ball(0.017, 12, 8), '#8fb8ff', [s * 0.018, 0.009, 0], [0, 0, 0], [0.8, 0.55, 1.5])))],
    lit: [], pool: null, live: [], spot: [0, 0.1], walls: [[0, -0.05, 0.15]],
  }),
  teatro: () => ({
    set: [deck(0.44, 0.34, 6), at(0, DECK, -0.12, 0, part(box(0.44, 0.03, 0.05, 0.008), GOLD, [0, 0.32, 0.01]), part(box(0.43, 0.32, 0.012, 0.004), '#7a2338', [0, 0.16, -0.03]), ...[-1, 1].flatMap(s => [part(box(0.02, 0.32, 0.03, 0.006), GOLD, [s * 0.21, 0.16, 0.01]), ...n(4, i => part(new THREE.CapsuleGeometry(0.0175, 0.23 - i * 0.012, 5, 12), i % 2 ? '#d9364f' : '#c02a44', [s * (0.186 - i * 0.027), 0.165 + i * 0.008, -0.004], [0, 0, s * i * 0.05]))]), ...n(9, i => part(ball(0.026, 12, 9), i % 2 ? '#d9364f' : '#c02a44', [-0.176 + i * 0.044, 0.295, 0.006], [0, 0, 0], [1, 0.95, 0.6]))),
      ...[[-0.052, GOLD, 1], [0.055, '#8fb8ff', -1]].map(([x, c, joy]) => at(x, 0.2 + DECK, -0.12, 0, part(ball(1, 20, 14), c, [0, 0, 0], [0, 0, -joy * 0.14], [0.042, 0.05, 0.02]), ...[-1, 1].map(s => part(new TorusGeometry(0.0085, 0.003, 6, 12, Math.PI), INK, [s * 0.016 , 0.008, 0.018], [0, s * 0.3, 0])), part(new TorusGeometry(0.0155, 0.0038, 6, 16, Math.PI), INK, [0, joy > 0 ? -0.012 : -0.028, 0.0185], [0.1, 0, joy > 0 ? Math.PI : 0]))),
      ...[-0.15, -0.05, 0.05, 0.15].map(x => at(x, DECK, 0.155, 0, part(cyl(0.015, 0.012, 0.02, 12), '#5a4a72', [0, 0.008, 0], [0.5, 0, 0]))), put(0.13, 0.225, Math.PI, stool(RED)), put(-0.13, 0.225, Math.PI, stool(RED))],
    lit: [-0.15, -0.05, 0.05, 0.15].map(x => at(x, DECK, 0.155, 0, part(ball(0.0105, 10, 8), '#ffe9a8', [0, 0.019, -0.006]))), pool: [0, 0.03, 0.26], live: [], spot: [0, 0.05], lift: DECK, walls: [[0, -0.13, 0.12]],
  }),
  presente: () => ({
    set: [at(0, 0, -0.03, 0.2, big(1.05, part(box(0.17, 0.13, 0.17, 0.012), '#ffb3bf', [0, 0.066, 0]), part(box(0.186, 0.04, 0.186, 0.012), '#ff9fb0', [0, 0.142, 0]), part(box(0.034, 0.166, 0.19, 0.004), '#a3272f', [0, 0.083, 0]), part(box(0.19, 0.166, 0.034, 0.004), '#a3272f', [0, 0.083, 0]), ...[-1, 1].map(s => part(new TorusGeometry(0.03, 0.011, 8, 18), '#a3272f', [s * 0.031, 0.187, 0], [0, 0.35 * s, 0], [1, 0.8, 1])), part(ball(0.015), '#a3272f', [0, 0.175, 0]))),
      put(0.15, 0.05, -0.3, part(box(0.085, 0.07, 0.085, 0.008), '#8fd0c0', [0, 0.036, 0]), part(box(0.016, 0.074, 0.088, 0.002), GOLD, [0, 0.037, 0]), part(box(0.088, 0.074, 0.016, 0.002), GOLD, [0, 0.037, 0]), part(ball(0.013), GOLD, [0, 0.08, 0])), put(-0.15, 0.03, 0.4, part(cyl(0.045, 0.045, 0.06, 22), LILAC, [0, 0.03, 0]), part(cyl(0.048, 0.048, 0.016, 22), '#b9a2ff', [0, 0.06, 0]), part(box(0.014, 0.012, 0.096, 0.002), '#ffffff', [0, 0.065, 0]), part(ball(0.012), '#ffffff', [0, 0.076, 0]))],
    lit: [], pool: null, live: [], spot: [-0.03, 0.15], walls: [[0, -0.03, 0.12], [0.15, 0.05, 0.06], [-0.15, 0.03, 0.06]], small: true,
  }),
  placa: (k, text) => {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.163), new THREE.MeshStandardMaterial({ map: signTexture(text), roughness: 0.8 })), lamp = lampPost(0.24);
    face.position.set(0, 0.2, -0.0655);
    return {
      set: [patch(0.24, '#ecd9bd', 0.02), ...n(12, i => put(Math.cos(i * TAU / 12) * 0.225, Math.sin(i * TAU / 12) * 0.225, 0, part(ball(0.017, 9, 7), i % 2 ? '#ffffff' : '#ffd1dc', [0, 0.008, 0], [0, 0, 0], [1, 0.75, 1]))), at(0, 0, -0.08, 0, part(box(0.024, 0.2, 0.02, 0.005), BARK, [0, 0.09, -0.008]), part(box(0.31, 0.183, 0.022, 0.01), WOOD, [0, 0.2, 0]), part(box(0.34, 0.016, 0.05, 0.005), '#c0533a', [0, 0.3, 0.004])),
        put(0.185, -0.03, 0, lamp.set), put(-0.15, 0.09, 0.45, part(box(0.13, 0.012, 0.045, 0.004), WOOD, [0, 0.05, 0]), part(box(0.13, 0.036, 0.01, 0.004), WOOD, [0, 0.085, -0.022]), ...[-1, 1].map(s => part(box(0.01, 0.05, 0.04, 0.003), BARK, [s * 0.05, 0.025, 0]))), put(0.15, 0.13, 0, pot(PINK, GREEN, 1.15)), put(-0.19, -0.06, 0, pot(TEAL, GREEN, 1.25))],
      lit: put(0.185, -0.03, 0, lamp.lit), pool: [0.12, 0.0, 0.2], live: [still(face)], spot: [0.02, 0.09], walls: [[0, -0.08, 0.13], [-0.15, 0.09, 0.07]],
    };
  },
};

// Luz de lampião derramada no chão, só de noite.
export const puddle = ([x, z, r, c = '#ffb65c']) => {
  const rings = 6, seg = 26, pos = [], col = [], idx = [], base = new THREE.Color(c);
  for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, d = r * i / rings, p = curve(x + Math.cos(a) * d, z + Math.sin(a) * d), k = (1 - i / rings) ** 1.6 * 0.55; pos.push(p.x, p.y + 0.017, p.z); col.push(base.r * k, base.g * k, base.b * k); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
};

// A luz da casa cai no quintal.
export const glowPool = (mat, at) => { const m = new THREE.Mesh(puddle(at), mat); m.scale.setScalar(SCALE); m.renderOrder = 1; return m; };

// mats: { nook, lit, pool }. Devolve um grupo com tick(t, frescor), spot, lift e walls.
export const createNook = (mats, kind, text, join) => {
  const mesh = (parts, m = mats.nook) => { const o = new THREE.Mesh(join(parts.flat(Infinity)), m); o.castShadow = o.receiveShadow = m === mats.nook; return o; };
  const k = { mesh: p => mesh(p), glow: p => mesh(p, mats.lit) }, d = (NOOKS[kind] || NOOKS.placa)(k, text), g = new THREE.Group();
  g.add(mesh(d.set)); if (d.lit.length) g.add(mesh([d.lit], mats.lit)); if (d.pool) { const p = new THREE.Mesh(puddle(d.pool), mats.pool); p.renderOrder = 1; g.add(p); }
  for (const l of d.live) { g.add(l.o); l.tick(1.1, 1); }
  return Object.assign(g, { spot: d.spot, lift: (d.lift || 0) * SCALE, walls: d.walls, small: !!d.small, tick: (t, f) => { for (const l of d.live) l.tick(t, f); } });
};
export const KINDS = Object.keys(NOOKS);
