// O guarda-roupa do morador: cabelo, barba, óculos, chapéu e roupa. Tudo segue a curva do corpo, pra nada ficar boiando.
import * as THREE from 'three';
import Visual from '../../src/visual.js';
import { ball, box, cyl, part, solid } from './pecas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, H = Math.PI / 2, DARK = '#2a1c2e', CREAM = '#fff6e6';
const { CapsuleGeometry, ConeGeometry, TorusGeometry } = THREE;
export const shade = (c, to, k) => `#${new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString()}`;

// ---------- o corpo e quem anda em cima dele ----------
const curve = new THREE.CatmullRomCurve3([[0.001, 0.01], [0.044, 0.012], [0.066, 0.036], [0.0695, 0.072], [0.064, 0.112], [0.047, 0.146], [0.022, 0.164], [0.001, 0.168]].map(([x, y]) => V(x, y, 0)));
export const bean = () => new THREE.LatheGeometry(curve.getPoints(30).map(p => new THREE.Vector2(Math.max(0.0005, p.x), p.y)), 36);
// Do cocuruto pra baixo: raio, altura e caminho andado.
const line = curve.getPoints(120).reverse().map(p => ({ r: Math.max(0, p.x), y: p.y, s: 0 }));
line.forEach((p, i) => { if (i) p.s = line[i - 1].s + Math.hypot(p.r - line[i - 1].r, p.y - line[i - 1].y); });
const between = (key, v) => { let i = 1; while (i < line.length - 1 && (key === 's' ? line[i].s < v : line[i].y > v)) i++; const a = line[i - 1], b = line[i], k = Math.max(0, Math.min(1, (v - a[key]) / (b[key] - a[key] || 1))); return { r: a.r + (b.r - a.r) * k, y: a.y + (b.y - a.y) * k, s: a.s + (b.s - a.s) * k, n: [b.y - a.y, b.r - a.r] }; };
// Ponto na pele: a é o ângulo (0 é o rosto), out é quanto sai pra fora.
const skin = ({ r, y, n }, a, out) => { const l = Math.hypot(...n) || 1, q = r + -n[0] / l * out, h = y + n[1] / l * out; return [Math.sin(a) * q, h, Math.cos(a) * q]; };
const on = (deg, y, out = 0) => skin(between('y', y), deg * Math.PI / 180, out);
// Tabela [grau, altura] que vale dos dois lados do rosto, numa curva sem degraus.
const table = list => {
  const n = list.length - 1, lean = list.map((_, i) => i === 0 || i === n ? 0 : (list[i + 1][1] - list[i - 1][1]) / (list[i + 1][0] - list[i - 1][0]));
  return a => {
    const d = Math.min(list[n][0], Math.abs(a) * 180 / Math.PI); let i = 1; while (i < n && list[i][0] < d) i++;
    const [d0, y0] = list[i - 1], [d1, y1] = list[i], w = d1 - d0, k = (d - d0) / w, q = k * k, c = q * k;
    return (2 * c - 3 * q + 1) * y0 + (c - 2 * q + k) * w * lean[i - 1] + (3 * q - 2 * c) * y1 + (c - q) * w * lean[i];
  };
};
const mesh = (rows, cols, wrap, at) => {
  const pos = [], index = [], n = wrap ? cols : cols + 1;
  for (let i = 0; i <= rows; i++) for (let j = 0; j < n; j++) pos.push(...at(i / rows, j / cols));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; index.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
};
// Capa que sai do cocuruto e desce até a linha 'low'. Nas pontas ela entra na pele, arredondada.
const cap = (low, thick, cols = 72) => mesh(14, cols, true, (t, u) => { const a = u * TAU - Math.PI, p = between('s', between('y', low(a)).s * Math.min(1, t * 1.04)); return skin(p, a, t > 0.99 ? -0.0015 : thick * Math.sqrt(1 - Math.min(0.96, t ** 7))); });
// Remendo entre duas linhas, só de um pedaço da volta.
const patch = (top, low, reach, thick) => { const R = reach * Math.PI / 180; return mesh(9, 26, false, (t, u) => { const a = (u * 2 - 1) * R, y = top(a) + (low(a) - top(a)) * t, side = Math.sqrt(1 - Math.abs(u * 2 - 1) ** 4); return skin(between('y', y), a, thick * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 4)) * side - 0.001); }); };
// Mancha oval colada na pele: grau e altura do meio, metade da largura (em graus) e da altura, e quanto ela é gordinha.
export const spot = (deg, y, wide, tall, thick) => mesh(7, 40, true, (t, u) => { const w = -u * TAU, r = Math.min(1, t + 0.001); return skin(between('y', y + Math.cos(w) * r * tall), (deg + Math.sin(w) * r * wide) * Math.PI / 180, thick * Math.sqrt(1 - r ** 4) - 0.0006); });
// Faixa de pano dando a volta no corpo.
const ring = (high, low, thick, [shutHigh, shutLow] = [true, true]) => mesh(6, 44, true, (t, u) => { const k = Math.max(0, Math.min(1, (t - 1 / 6) * 1.5)); return skin(between('y', high + (low - high) * k), u * TAU, (t === 0 && shutHigh) || (t === 1 && shutLow) ? -0.0015 : thick); });
const cord = (points, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => V(...p))), 24, r, 6);

// ---------- cabelo ----------
// lift: quanto o cabelo levanta o broto. pin: quanto ele levanta laço e flor. under: como fica debaixo de um chapéu.
const low = list => table(list);
const SHORT = low([[0, 0.141], [40, 0.137], [72, 0.117], [110, 0.104], [180, 0.094]]);
const WARM = '#ffcf9a', spread = (k, f) => Array.from({ length: k }, (_, i) => f(i));
const FRINGE = low([[0, 0.1305], [40, 0.1295], [60, 0.102], [84, 0.09], [180, 0.084]]);
const LONG = low([[0, 0.1505], [24, 0.142], [50, 0.122], [66, 0.088], [86, 0.05], [108, 0.032], [180, 0.026]]);
const HAIR = {
  curto: { lift: 0.006, make: c => [part(cap(a => SHORT(a) - 0.0085 * Math.sin(a * 1.7 + 0.35) * Math.max(0, Math.cos(a)) ** 1.5, 0.009), c)] },
  franja: { lift: 0.007, fringe: true, make: c => [part(cap(a => FRINGE(a) + (Math.abs(a) < 0.785 ? 0.0062 * (1 - Math.abs(Math.cos(a * 6)) ** 0.7) : 0), 0.0105, 144), c)] },
  cacheado: { lift: 0.012, pin: 0.016, under: c => [part(cap(SHORT, 0.006), shade(c, DARK, 0.18)), ...spread(26, i => { const a = 52 + (i % 13) / 12 * 256; return part(ball(0.0128 + (i % 3) * 0.001, 9, 7), shade(c, i % 3 ? WARM : DARK, (i % 4) * 0.035), on(a > 180 ? a - 360 : a, i < 13 ? 0.119 : 0.1, 0.0085)); })], make: c => [part(cap(low([[0, 0.144], [40, 0.139], [75, 0.112], [110, 0.092], [180, 0.082]]), 0.007), shade(c, DARK, 0.18)), ...spread(58, i => { const u = (i + 0.5) / 58, a = i * 137.5 % 360 - 180, edge = SHORT(a * Math.PI / 180) - (Math.abs(a) > 70 ? 0.014 : -0.003), y = 0.168 - (0.168 - edge) * u ** 0.85; return part(ball(0.0118 + (i * 7 % 5) * 0.0011, 9, 7), shade(c, i % 3 ? WARM : DARK, (i % 4) * 0.035), on(a, Math.max(y, edge), 0.0075)); })] },
  black: { lift: 0.05, pin: 0.042, make: c => [part(ball(1, 28, 22), c, [0, 0.147, -0.019], [0, 0, 0], [0.081, 0.07, 0.073]), ...spread(96, i => { const y = 1 - (i + 0.5) / 96 * 1.6, a = i * 2.4, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r; return z > 0.45 && y < -0.02 ? null : part(ball(0.0135 + (i % 3) * 0.0012, 8, 6), shade(c, WARM, (i % 4) * 0.03), [x * 0.0765, 0.147 + y * 0.0655, -0.019 + z * 0.0685]); }).filter(Boolean)],
    under: c => [part(cap(SHORT, 0.006), c), ...spread(22, i => { const a = 62 + (i % 11) / 10 * 236; return part(ball(0.0185, 9, 7), shade(c, '#ffffff', (i % 4) * 0.028), on(a > 180 ? a - 360 : a, i < 11 ? 0.122 : 0.103, 0.011)); })] },
  longo: { lift: 0.007, make: c => [part(cap(LONG, 0.013), c)], under: c => [part(cap(a => Math.min(0.142, LONG(a)), 0.0085), c)] },
  coque: { lift: 0.006, make: c => [part(cap(low([[0, 0.1435], [40, 0.139], [75, 0.118], [110, 0.1], [180, 0.09]]), 0.0075), c), part(ball(0.0265, 18, 14), c, [0, 0.176, -0.035]), part(new TorusGeometry(0.0165, 0.0045, 8, 20), '#ff8fa3', [0, 0.159, -0.0245], [0.95, 0, 0])],
    under: c => [part(cap(low([[0, 0.1435], [40, 0.139], [75, 0.118], [110, 0.1], [180, 0.09]]), 0.0065), c), part(ball(0.023, 18, 14), c, [0, 0.11, -0.078])] },
  chiquinhas: { lift: 0.006, make: c => [part(cap(low([[0, 0.1445], [34, 0.1375], [72, 0.116], [110, 0.1], [180, 0.09]]), 0.0075), c), ...[-1, 1].flatMap(s => [part(ball(1, 16, 12), c, [s * 0.084, 0.133, -0.012], [0, 0, s * 0.5], [0.0225, 0.0285, 0.0225]), part(ball(1, 12, 9), shade(c, '#ffffff', 0.08), [s * 0.093, 0.112, -0.011], [0, 0, s * 0.3], [0.0125, 0.017, 0.0125]), part(new TorusGeometry(0.0095, 0.0045, 8, 16), '#ffc83d', [s * 0.065, 0.1425, -0.011], [0, H, s * 0.5])])] },
  trancas: { lift: 0.006, make: c => [part(cap(low([[0, 0.148], [30, 0.139], [66, 0.113], [110, 0.098], [180, 0.09]]), 0.008), c), ...[-1, 1].flatMap(s => [...spread(5, i => part(ball(1, 12, 9), shade(c, i % 2 ? '#ffffff' : DARK, 0.07), on(s * (64 - i * 2.5), 0.109 - i * 0.0155, 0.0115 + i * 0.0008), [0, 0, s * (i % 2 ? 0.5 : -0.5)], [0.0125 - i * 0.0008, 0.0098, 0.0108])), part(new TorusGeometry(0.0062, 0.0036, 7, 14), '#ff5d8c', on(s * 53.5, 0.036, 0.014), [H, 0, 0]), part(ball(0.0072, 10, 8), c, on(s * 53, 0.028, 0.014))])] },
  moicano: { lift: 0.026, pin: 0.003, make: c => [part(cap(SHORT, 0.0024), shade(c, DARK, 0.3)), ...spread(11, i => { const a = -0.98 + i * 0.27, k = i % 2 ? 0.9 : 1; return part(ball(1, 14, 12), shade(c, '#ffffff', (i % 2) * 0.09), [0, 0.12 + Math.cos(a) * 0.056 * k, -Math.sin(a) * 0.063 * k], [-a, 0, 0], [0.0125, 0.0265, 0.0165]); })],
    under: c => [part(cap(SHORT, 0.004), shade(c, DARK, 0.15))] },
};

// ---------- barba ----------
const stache = (c, k = 1) => [-1, 1].map(s => part(ball(1, 14, 10), c, [s * 0.0098, 0.1028, 0.0668], [0, s * 0.18, s * -0.22], [0.0118 * k, 0.0046 * k, 0.0046]));
const BEARD = {
  bigode: c => stache(c, 1.12), cavanhaque: c => [part(ball(1, 14, 10), c, [0, 0.0775, 0.067], [0.1, 0, 0], [0.0105, 0.0115, 0.0065])],
  cheia: c => [part(patch(low([[0, 0.0868], [16, 0.0862], [36, 0.0905], [62, 0.1065]]), low([[0, 0.0565], [28, 0.06], [48, 0.0725], [62, 0.0915]]), 62, 0.0092), c), ...stache(c, 0.98)],
  barbao: c => [part(patch(low([[0, 0.0868], [16, 0.0862], [36, 0.0915], [66, 0.109]]), low([[0, 0.034], [20, 0.039], [42, 0.057], [66, 0.092]]), 66, 0.0165), c), ...stache(c, 1.22)],
};

// ---------- rosto ----------
const FACE = {
  oculos: () => [...[-1, 1].map(s => part(new TorusGeometry(0.0155, 0.0024, 6, 22), '#7a4a2e', [s * 0.0235, 0.112, 0.0635], [0, s * 0.3, 0])), part(box(0.014, 0.003, 0.003, 0.001), '#7a4a2e', [0, 0.114, 0.068])],
  quadrados: () => [...[-1, 1].map(s => part(new TorusGeometry(0.0208, 0.0034, 6, 4).rotateZ(Math.PI / 4), DARK, [s * 0.0243, 0.112, 0.0635], [0, s * 0.3, 0], [1.04, 0.9, 1])), part(box(0.012, 0.0036, 0.0036, 0.001), DARK, [0, 0.116, 0.0685])],
  escuros: () => [...[-1, 1].map(s => part(ball(1, 16, 10), DARK, [s * 0.0245, 0.1125, 0.0605], [0, s * 0.36, 0], [0.0195, 0.0155, 0.006])), part(box(0.016, 0.005, 0.004, 0.0015), DARK, [0, 0.116, 0.068]), ...[-1, 1].map(s => part(ball(0.0035, 6, 5), '#ffffff', [s * 0.0245 + 0.006, 0.118, 0.0655]))],
  cilios: () => [-1, 1].flatMap(s => [[0.0315, 0.1225, 0.75], [0.0345, 0.1185, 1.12]].map(([x, y, z]) => part(new CapsuleGeometry(0.0014, 0.0062, 3, 6), DARK, [s * x, y, 0.0555], [0, s * 0.4, -s * z]))),
  sardas: (skinTone) => [[-31, 0.0985], [-38, 0.103], [-24, 0.1015], [31, 0.0985], [38, 0.103], [24, 0.1015]].map(([d, y]) => part(ball(0.0021, 7, 5), shade(skinTone, '#8a3f2a', 0.55), on(d, y, 0.0012))),
};

// ---------- cabeça ----------
// covers: esconde o cabelo de cima. lift: altura a mais do broto. Fone e enfeites ficam por cima do cabelo.
const brim = (c, z = 0.0585) => part(ball(1, 22, 10), c, [0, 0.1375, z], [0.14, 0, 0], [0.038, 0.0042, 0.034]);
const HEAD = {
  bone: { covers: true, lift: 0.01, make: () => [part(cap(low([[0, 0.1385], [90, 0.134], [180, 0.128]]), 0.0135), '#e8604c'), brim('#c94a3a'), part(spot(0, 0.1505, 47, 0.0118, 0.0158), '#fff6e6'), part(ball(1, 14, 10), '#ffc83d', on(0, 0.151, 0.0148), [-0.75, 0, 0], [0.0085, 0.0085, 0.003])] },
  gorro: { covers: true, lift: 0.014, fringe: true, make: () => [part(cap(low([[0, 0.1365], [90, 0.126], [180, 0.118]]), 0.0165), '#6a8fe0'), ...spread(26, i => { const d = i * 360 / 26 - 180, y = 0.1405 - (1 - Math.cos(d * Math.PI / 180)) * 0.009; return part(ball(1, 8, 6), i % 2 ? '#8fb0f2' : '#7a9cea', on(d, y, 0.0145), [0, d * Math.PI / 180, 0], [0.0078, 0.0115, 0.0062]); })] },
  palha: { covers: true, lift: 0.024, make: () => [part(cyl(0.082, 0.085, 0.006, 32), '#e5bf6b', [0, 0.1465, -0.004], [-0.1, 0, 0]), part(new THREE.SphereGeometry(0.0485, 24, 12, 0, TAU, 0, H), '#eccb7d', [0, 0.1465, -0.004], [-0.1, 0, 0], [1, 0.86, 1]), part(cyl(0.0495, 0.0505, 0.0125, 26), '#8f73e0', [0, 0.154, -0.0045], [-0.1, 0, 0])] },
  laco: { lift: 0.002, make: k => [...[-1, 1].map(s => part(new ConeGeometry(0.0165, 0.029, 14), '#ff5d8c', [s * 0.0165, 0, 0], [0, 0, s * H], [1, 1, 0.55])), part(ball(0.0085, 12, 9), '#e23b6e')].map(g => g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.62).setPosition(0.0385 + k * 0.4, 0.1535 + k, 0.0225 + k * 0.2))) },
  flor: { lift: 0.002, make: k => [...spread(6, i => { const a = i * TAU / 6; return part(ball(1, 12, 8), i % 2 ? '#ffffff' : '#ffe3ec', [Math.cos(a) * 0.0135, Math.sin(a) * 0.0135, 0], [0, 0, a], [0.0112, 0.0082, 0.0042]); }), part(ball(1, 12, 9), '#ffc83d', [0, 0, 0.002], [0, 0, 0], [0.0078, 0.0078, 0.0058])].map(g => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.5, 0.75, 0)).setPosition(0.0445 + k * 0.4, 0.1445 + k * 0.8, 0.035 + k * 0.2))) },
  lenco: { hides: true, lift: 0.008, make: () => [part(cap(low([[0, 0.1405], [30, 0.137], [47, 0.121], [57, 0.079], [76, 0.066], [180, 0.05]]), 0.0125), '#8f73e0'), part(ring(0.0845, 0.0665, 0.0098), '#a48bee'), part(ball(1, 14, 10), '#a48bee', on(38, 0.0735, 0.0135), [0, 0.6, 0.5], [0.0135, 0.0095, 0.0085]), part(box(0.0235, 0.041, 0.0075, 0.0035), '#8f73e0', on(41, 0.052, 0.0115), [0, 0.7, 0.18])] },
  fone: { over: true, lift: 0, make: () => FONE() },
};
const FONE = () => [part(new TorusGeometry(0.066, 0.0065, 8, 24, Math.PI), CREAM, [0, 0.11, 0]), ...[-1, 1].flatMap(s => [part(cyl(0.021, 0.021, 0.018, 18), '#ff7a8a', [s * 0.067, 0.11, 0], [0, 0, H]), part(cyl(0.013, 0.013, 0.021, 14), CREAM, [s * 0.069, 0.11, 0], [0, 0, H])])];

// ---------- roupa ----------
const sleeve = (...bits) => bits.map(([y, h, r, c]) => part(new CapsuleGeometry(r, h, 5, 12).translate(0, y, 0), c));
const ROUPA = {
  fone: { make: FONE, over: true },
  faixa: { make: () => [part(new TorusGeometry(0.0555, 0.0075, 8, 28), '#ff7a8a', [0, 0.137, 0], [H, 0, 0], [1, 1, 1.4]), part(box(0.012, 0.034, 0.006, 0.002), '#ff7a8a', [0.02, 0.122, -0.058], [0.4, 0, 0.3])], over: true },
  avental: { make: () => [part(ring(0.0405, 0.0365, 0.0066), '#e0708a'), part(patch(low([[0, 0.0745], [24, 0.074], [27, 0.052], [46, 0.041]]), low([[0, 0.0215], [46, 0.0245]]), 46, 0.0068), '#ff9db3'), part(patch(low([[0, 0.0475], [19, 0.047]]), low([[0, 0.0315], [14, 0.032], [19, 0.036]]), 19, 0.0092), '#fff6e6'), ...[-1, 1].map(s => part(cord([on(s * 21, 0.0715, 0.0068), on(s * 50, 0.077, 0.0035), on(s * 95, 0.084, 0.003), on(s * 180, 0.083, 0.0035)], 0.0034), '#e0708a'))] },
  gravata: { make: () => [part(ball(0.007), '#a3272f', [0, 0.07, 0.069]), ...[-1, 1].map(s => part(new ConeGeometry(0.0125, 0.022, 4), '#d9364f', [s * 0.013, 0.07, 0.067], [0, 0, s * H]))] },
  cachecol: { make: () => [part(new TorusGeometry(0.0655, 0.0105, 8, 28), '#ff9f6b', [0, 0.066, 0], [H, 0, 0]), part(box(0.022, 0.042, 0.01, 0.004), '#f58f58', on(24, 0.045, 0.0085), [0.14, 0.4, 0.1])] },
  listrada: { make: () => spread(6, i => part(ring(0.078 - i * 0.0085, 0.078 - (i + 1) * 0.0085, 0.0062, [!i, i === 5]), i % 2 ? '#5b7fd6' : CREAM)), arm: () => sleeve([-0.012, 0.016, 0.0163, CREAM], [-0.018, 0.0015, 0.0168, '#5b7fd6']) },
  jardineira: { make: () => [part(ring(0.056, 0.0165, 0.0046), '#5b7fc7'), part(patch(low([[0, 0.076], [30, 0.0755]]), low([[0, 0.048], [30, 0.048]]), 30, 0.0075), '#5b7fc7'), part(box(0.021, 0.013, 0.004, 0.002), '#4a6bb0', on(0, 0.0605, 0.0088)), ...[-1, 1].flatMap(s => [part(cord([on(s * 23, 0.072, 0.006), on(s * 45, 0.086, 0.0035), on(s * 80, 0.0965, 0.003), on(s * 130, 0.081, 0.004), on(s * 165, 0.052, 0.005)], 0.0042), '#4a6bb0'), part(ball(0.0042, 9, 7), '#ffc83d', on(s * 22, 0.0715, 0.0105))])] },
  canarinho: { make: () => [part(ring(0.0785, 0.031, 0.006), '#ffd23f'), part(ring(0.0815, 0.0755, 0.0075), '#2f9e5b'), part(ring(0.0335, 0.0165, 0.0072), '#3f6fd1'), part(box(0.0052, 0.021, 0.003, 0.001), '#2f9e5b', on(-8.5, 0.055, 0.0068), [0, -0.15, 0]), part(box(0.006, 0.0044, 0.003, 0.001), '#2f9e5b', on(-11.5, 0.0625, 0.0068), [0, -0.2, 0.7]), part(new TorusGeometry(0.0078, 0.0024, 6, 22), '#2f9e5b', on(6.5, 0.055, 0.0068), [0, 0.12, 0], [0.86, 1.04, 1])], arm: () => sleeve([-0.011, 0.014, 0.0163, '#ffd23f'], [-0.0195, 0.001, 0.0168, '#2f9e5b']) },
  saia: { make: () => [part(ring(0.0795, 0.056, 0.0052), CREAM), part(new THREE.LatheGeometry([[0.069, 0.0665], [0.0768, 0.0635], [0.0815, 0.05], [0.0885, 0.031], [0.0872, 0.028], [0.08, 0.0305], [0.0685, 0.05]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 40), '#ff7aa2'), ...spread(16, i => { const row = i % 2, a = i * TAU / 16, r = row ? 0.0865 : 0.0805; return part(ball(1, 8, 6), '#fff6e6', [Math.sin(a) * r, row ? 0.0375 : 0.054, Math.cos(a) * r], [0, a, 0], [0.0042, 0.0042, 0.002]); })], arm: () => sleeve([-0.008, 0.006, 0.0168, CREAM]) },
};

// Monta tudo que ele veste. hair e head ficam separados: o chapéu da época troca de lugar com o dele.
export const outfit = ({ mat, look, dye, kind, tone }) => {
  const { cabelo, rosto, barba, cabeca, roupa } = look || {}, sets = { body: [], hair: [], bare: [], head: [] };
  const head = HEAD[cabeca], hair = HAIR[cabelo], big = hair && hair.lift > 0.01;
  let arm = () => [], wear = roupa === 'nada' ? null : roupa || Visual.wear(kind);
  if (FACE[wear]) { if (!rosto) sets.body.push(...FACE[wear](tone)); wear = null; }
  // Duas coisas na cabeça não cabem: a escolhida ganha do gosto.
  if (ROUPA[wear]?.over && (head?.covers || head?.hides || head?.over)) wear = null;
  const over = parts => hair ? parts.map(g => g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, -0.11 * (big ? 0.14 : 0.09), 0).multiply(new THREE.Matrix4().makeScale(big ? 1.14 : 1.09, big ? 1.14 : 1.09, big ? 1.14 : 1.09)))) : parts;
  if (ROUPA[wear]) { sets.body.push(...(ROUPA[wear].over ? over(ROUPA[wear].make()) : ROUPA[wear].make())); if (ROUPA[wear].arm) arm = ROUPA[wear].arm; }
  if (FACE[rosto]) sets.body.push(...FACE[rosto](tone));
  if (BEARD[barba]) sets.body.push(...BEARD[barba](shade(dye, DARK, 0.08)));
  if (hair) { sets.hair = hair.make(dye); if (head?.covers) sets.bare = (hair.under || hair.make)(dye); }
  if (head) sets.head = head.over ? over(head.make()) : head.make(hair && !head.covers ? hair.pin ?? hair.lift * 0.7 : 0);
  const put = parts => parts.length ? solid(mat, ...parts) : null;
  const pieces = { body: put(sets.body), hair: put(sets.hair), bare: put(sets.bare), head: put(sets.head) }, fringe = !!(hair?.fringe || head?.fringe);
  // festive: a época emprestou um chapéu. Aí o dele descansa e o cabelo aparece inteiro.
  const dress = festive => {
    const own = !!pieces.head && !(festive && (head.covers || head.hides));
    if (pieces.head) pieces.head.visible = own;
    const loose = !(own && (head.covers || head.hides));
    if (pieces.hair) pieces.hair.visible = loose;
    if (pieces.bare) pieces.bare.visible = !loose;
    return { lift: Math.max(own ? head.lift : 0, hair && loose ? hair.lift : 0) };
  };
  return { pieces: Object.values(pieces).filter(Boolean), arm, fringe, dress };
};
