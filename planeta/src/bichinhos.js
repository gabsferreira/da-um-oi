// Os bichinhos: o que chega com a amizade e os de verdade, que o amigo já tem em casa.
// PETS desenha o corpo; MOVES desenha o que mexe sozinho (rabo, asas, nadadeira). Todos olham pra +z, com a base em y = 0.
import * as THREE from 'three';
import { clamp01, mix } from './receita.js';
import { ball, cyl, group, join, part, solid } from './pecas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, DARK = '#2a1c2e', CREAM = '#fff6e6';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
const tint = (c, k, to = '#ffffff') => '#' + new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString();

const both = f => [-1, 1].flatMap(f);
const eyes = (x, y, z, r = 0.0052) => both(s => [part(ball(r, 10, 8), DARK, [s * x, y, z], [0, 0, 0], [0.9, 1.2, 0.6]), part(ball(r * 0.36, 6, 5), '#ffffff', [s * x + r * 0.3, y + r * 0.5, z + r * 0.5])]);
const blush = (x, y, z) => both(s => [part(ball(0.006, 8, 6), '#ff9fb0', [s * x, y, z], [0, s * 0.6, 0], [1, 0.6, 0.4])]);
const paws = (c, x = 0.018, z = 0.02) => both(s => [part(ball(0.011, 10, 8), c, [s * x, 0.007, z], [0, 0, 0], [1, 0.65, 1.3])]);
export const PETS = {
  coelho: (c = '#fff1e4') => { return [part(ball(0.034, 18, 13), c, [0, 0.032, -0.008], [0, 0, 0], [0.95, 0.95, 1.1]), part(ball(0.029, 18, 13), c, [0, 0.074, 0.012]), ...both(s => [part(ball(1, 12, 9), c, [s * 0.013, 0.118, 0.002], [-0.12, 0, s * -0.16], [0.0085, 0.031, 0.006]), part(ball(1, 10, 8), '#ffb3c4', [s * 0.0132, 0.118, 0.0065], [-0.12, 0, s * -0.16], [0.005, 0.023, 0.003])]), part(ball(0.0145, 10, 8), '#ffffff', [0, 0.034, -0.046]), ...eyes(0.0125, 0.078, 0.038), part(ball(0.0035, 8, 6), '#ff8fa3', [0, 0.071, 0.0405]), ...blush(0.0205, 0.069, 0.033), ...paws(c)]; },
  pintinho: () => { const c = '#ffdc5e'; return [part(ball(0.036, 18, 13), c, [0, 0.038, -0.002], [0, 0, 0], [1, 0.95, 1.05]), part(ball(0.027, 18, 13), c, [0, 0.076, 0.012]), part(new THREE.ConeGeometry(0.0085, 0.016, 10), '#ff9a3c', [0, 0.073, 0.044], [Math.PI / 2, 0, 0], [1.2, 1, 0.8]), ...both(s => [part(ball(1, 10, 8), '#ffcf3f', [s * 0.034, 0.04, -0.004], [0, 0, s * 0.3], [0.009, 0.018, 0.02]), part(ball(0.009, 8, 6), '#ff9a3c', [s * 0.013, 0.004, 0.012], [0, 0, 0], [1, 0.4, 1.5])]), ...list(3, i => part(ball(0.0055, 8, 6), '#ffcf3f', [(i - 1) * 0.006, 0.104 + (i % 2) * 0.004, 0.008], [0, 0, (1 - i) * 0.5], [0.6, 1.7, 0.6])), ...eyes(0.0125, 0.081, 0.034), ...blush(0.0195, 0.072, 0.03)]; },
  raposa: () => { const c = '#f08a45'; return [part(ball(0.032, 18, 13), c, [0, 0.034, -0.008], [0, 0, 0], [0.92, 1, 1.1]), part(ball(0.022, 14, 10), CREAM, [0, 0.032, 0.012]), part(ball(0.03, 18, 13), c, [0, 0.076, 0.01], [0, 0, 0], [1.08, 0.92, 0.95]), part(ball(0.016, 12, 9), CREAM, [0, 0.067, 0.031], [0, 0, 0], [1.25, 0.75, 0.85]), part(ball(0.0045, 8, 6), DARK, [0, 0.072, 0.045]), ...both(s => [part(new THREE.ConeGeometry(0.013, 0.027, 4), c, [s * 0.0195, 0.106, 0.004], [0, 0.6, -s * 0.25]), part(new THREE.ConeGeometry(0.007, 0.016, 4), DARK, [s * 0.021, 0.116, 0.004], [0, 0.6, -s * 0.25])]), part(ball(1, 14, 10), c, [0.012, 0.036, -0.055], [-0.7, 0.2, 0], [0.018, 0.018, 0.036]), part(ball(0.013, 10, 8), CREAM, [0.018, 0.058, -0.08]), ...eyes(0.0135, 0.08, 0.0365), ...blush(0.0235, 0.071, 0.031), ...paws('#7a3d24')]; },
  tartaruga: (shell = '#3f8f6a') => { const c = '#9bcf78', spot = tint(shell, 0.28); return [part(new THREE.SphereGeometry(0.046, 20, 10, 0, TAU, 0, Math.PI / 2), shell, [0, 0.016, -0.006], [0, 0, 0], [1, 0.92, 1.12]), part(new THREE.TorusGeometry(0.044, 0.007, 8, 24), '#e7d9a0', [0, 0.018, -0.006], [Math.PI / 2, 0, 0], [1, 1.12, 1]), ...list(6, i => { const a = i * TAU / 6; return part(ball(0.0105, 8, 6), spot, [Math.cos(a) * 0.026, 0.047, Math.sin(a) * 0.029 - 0.006], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6], [1, 0.35, 1]); }), part(ball(0.0125, 8, 6), spot, [0, 0.0575, -0.006], [0, 0, 0], [1, 0.3, 1]), part(ball(0.0225, 16, 12), c, [0, 0.043, 0.052]), ...both(s => [part(ball(0.0125, 10, 8), c, [s * 0.034, 0.009, 0.026], [0, 0, 0], [1, 0.7, 1.2]), part(ball(0.0115, 10, 8), c, [s * 0.032, 0.008, -0.036], [0, 0, 0], [1, 0.7, 1.2])]), ...eyes(0.0105, 0.048, 0.0705), ...blush(0.0165, 0.04, 0.0675)]; },
  urso: () => { const c = '#a8704a'; return [part(ball(0.036, 18, 13), c, [0, 0.036, -0.006], [0, 0, 0], [0.98, 1, 0.95]), part(ball(0.022, 14, 10), '#e6c39a', [0, 0.034, 0.0145]), part(ball(0.032, 18, 13), c, [0, 0.084, 0.006]), ...both(s => [part(ball(0.0125, 12, 9), c, [s * 0.0235, 0.109, 0.002], [0, 0, 0], [1, 1, 0.6]), part(ball(0.0075, 8, 6), '#e6c39a', [s * 0.0235, 0.109, 0.0068], [0, 0, 0], [1, 1, 0.5]), part(ball(0.0115, 10, 8), c, [s * 0.034, 0.046, 0.008], [0, 0, s * 0.5], [0.8, 1.5, 0.9])]), part(ball(0.014, 12, 9), '#e6c39a', [0, 0.076, 0.032], [0, 0, 0], [1.1, 0.8, 0.8]), part(ball(0.0045, 8, 6), DARK, [0, 0.081, 0.043]), ...eyes(0.0135, 0.09, 0.0345), ...blush(0.0235, 0.08, 0.0295), ...paws(c)]; },
  sapo: () => { const c = '#6cc06b'; return [part(ball(0.038, 18, 13), c, [0, 0.03, -0.002], [0, 0, 0], [1.08, 0.86, 1]), part(ball(0.027, 14, 10), '#dff0b8', [0, 0.025, 0.0165], [0, 0, 0], [1.05, 0.85, 0.85]), part(ball(0.031, 18, 13), c, [0, 0.06, 0.01], [0, 0, 0], [1.2, 0.78, 0.95]), ...both(s => [part(ball(0.0125, 12, 9), c, [s * 0.0205, 0.084, 0.012]), part(ball(0.0092, 10, 8), '#ffffff', [s * 0.021, 0.086, 0.0185]), part(ball(0.0055, 10, 8), DARK, [s * 0.0205, 0.0865, 0.0252]), part(ball(0.0145, 10, 8), c, [s * 0.036, 0.013, -0.006], [0, 0, 0], [0.9, 0.9, 1.4]), part(ball(0.0095, 8, 6), c, [s * 0.024, 0.005, 0.03], [0, 0, 0], [1.2, 0.5, 1.4])]), part(new THREE.TorusGeometry(0.013, 0.0018, 6, 16, Math.PI), DARK, [0, 0.0625, 0.0385], [0.1, 0, Math.PI]), ...blush(0.0275, 0.058, 0.034)]; },
  // ---------- os de verdade ----------
  cachorro: (c = '#dda15e') => { const pale = tint(c, 0.62), ear = tint(c, 0.32, '#5a3526'); return [part(ball(0.034, 18, 13), c, [0, 0.036, -0.014], [0.12, 0, 0], [0.9, 0.95, 1.25]), part(ball(0.021, 14, 10), pale, [0, 0.034, 0.012], [0, 0, 0], [1, 1.1, 0.85]), part(ball(0.031, 18, 13), c, [0, 0.082, 0.016], [0, 0, 0], [1.05, 0.96, 0.95]),
    part(ball(0.0165, 14, 10), pale, [0, 0.071, 0.041], [0, 0, 0], [1.12, 0.82, 1]), part(ball(0.0062, 10, 8), DARK, [0, 0.0785, 0.0555], [0, 0, 0], [1.25, 0.9, 0.8]), part(ball(0.006, 8, 6), '#ff8fa3', [0, 0.0595, 0.05], [0.5, 0, 0], [0.95, 0.5, 1.3]),
    ...both(s => [part(ball(1, 12, 9), ear, [s * 0.0325, 0.08, 0.008], [0.1, 0, s * 0.28], [0.0085, 0.024, 0.015])]), part(new THREE.TorusGeometry(0.0215, 0.0038, 8, 22), '#e8505b', [0, 0.056, 0.006], [Math.PI / 2 - 0.25, 0, 0]), part(ball(0.0048, 8, 6), '#ffd54f', [0, 0.05, 0.0285]),
    ...eyes(0.0135, 0.088, 0.0425, 0.0056), ...blush(0.0235, 0.076, 0.036), ...paws(pale, 0.017, 0.022), ...both(s => [part(ball(0.0125, 10, 8), c, [s * 0.021, 0.009, -0.034], [0, 0, 0], [1, 0.75, 1.3])])]; },
  gato: (c = '#f5924b') => { const pale = tint(c, 0.7), dark = tint(c, 0.3, '#4a2b33'); return [part(ball(0.031, 18, 13), c, [0, 0.035, -0.01], [0, 0, 0], [0.9, 1.04, 1.15]), part(ball(0.0185, 14, 10), pale, [0, 0.034, 0.0135], [0, 0, 0], [1, 1.15, 0.8]), part(ball(0.0305, 18, 13), c, [0, 0.081, 0.01], [0, 0, 0], [1.12, 0.92, 0.95]),
    ...both(s => [part(new THREE.ConeGeometry(0.0135, 0.025, 4), c, [s * 0.0195, 0.111, 0.004], [0, 0.6, -s * 0.22]), part(new THREE.ConeGeometry(0.0075, 0.016, 4), '#ffb3c4', [s * 0.0195, 0.109, 0.0088], [0, 0.6, -s * 0.22]), part(ball(0.0085, 10, 8), pale, [s * 0.0062, 0.0715, 0.0365], [0, 0, 0], [1, 0.8, 0.8]), ...[0.005, -0.003].map((y, i) => part(cyl(0.0007, 0.0007, 0.024, 4), '#ffffff', [s * 0.028, 0.073 + y, 0.034], [0, s * -0.5, Math.PI / 2 + s * (i ? -0.12 : 0.14)])), part(ball(0.0115, 10, 8), c, [s * 0.02, 0.008, -0.028], [0, 0, 0], [1, 0.7, 1.4])]),
    part(ball(0.0038, 8, 6), '#ff8fa3', [0, 0.0765, 0.043], [0, 0, 0], [1.2, 0.8, 0.8]), ...list(3, i => part(ball(1, 8, 6), dark, [(i - 1) * 0.0085, 0.1035 - Math.abs(i - 1) * 0.002, 0.0265], [0.9, 0, 0], [0.0021, 0.0025, 0.0078])), ...list(3, i => part(ball(1, 10, 8), dark, [0, 0.0665 - i * 0.0035, -0.012 - i * 0.0115], [0.2, 0, 0], [0.019 - i * 0.0015, 0.004, 0.0032])),
    ...eyes(0.0135, 0.086, 0.0345, 0.0056), ...blush(0.0235, 0.075, 0.0295), ...paws(pale, 0.0155, 0.019)]; },
  passarinho: (c = '#7fb2f2') => { const pale = tint(c, 0.72); return [part(ball(0.031, 18, 13), c, [0, 0.04, -0.002], [0.2, 0, 0], [0.95, 1, 1.12]), part(ball(0.0225, 14, 10), pale, [0, 0.036, 0.0145], [0, 0, 0], [1, 1.05, 0.8]), part(ball(0.0265, 18, 13), c, [0, 0.077, 0.012]), part(new THREE.ConeGeometry(0.006, 0.015, 10), '#ffb03c', [0, 0.0745, 0.042], [Math.PI / 2 + 0.15, 0, 0], [1.1, 1, 0.8]),
    ...list(3, i => part(ball(0.0052, 8, 6), tint(c, 0.35), [(i - 1) * 0.0055, 0.105 + (i % 2) * 0.004, 0.006], [-0.4, 0, (1 - i) * 0.5], [0.6, 1.9, 0.6])), ...list(3, i => part(ball(1, 10, 8), i === 1 ? c : tint(c, 0.22, '#2c3466'), [(i - 1) * 0.009, 0.034, -0.044], [0.35, (i - 1) * -0.3, 0], [0.007, 0.0035, 0.022])), ...both(s => [part(cyl(0.0016, 0.0016, 0.014, 5), '#ff9a3c', [s * 0.01, 0.008, 0.004]), part(ball(0.0062, 8, 6), '#ff9a3c', [s * 0.01, 0.0025, 0.008], [0, 0, 0], [0.9, 0.4, 1.5])]),
    ...eyes(0.012, 0.081, 0.0335), ...blush(0.0185, 0.072, 0.0295)]; },
  hamster: (c = '#dda15e') => { const pale = tint(c, 0.78); return [part(ball(0.036, 18, 13), c, [0, 0.036, -0.006], [0, 0, 0], [1, 0.96, 1.06]), part(ball(0.0275, 16, 12), pale, [0, 0.03, 0.0125], [0, 0, 0], [1, 1, 0.9]), part(ball(0.0285, 18, 13), c, [0, 0.068, 0.012], [0, 0, 0], [1.16, 0.92, 0.95]),
    ...both(s => [part(ball(0.0135, 12, 9), pale, [s * 0.0175, 0.0595, 0.0265], [0, 0, 0], [1.1, 0.9, 0.95]), part(ball(0.0098, 12, 9), c, [s * 0.0235, 0.0925, 0.004], [0, 0, 0], [1, 1, 0.55]), part(ball(0.0062, 8, 6), '#ffb3c4', [s * 0.0238, 0.0925, 0.0082], [0, 0, 0], [1, 1, 0.5]), part(ball(0.0066, 8, 6), '#ffc4b4', [s * 0.009, 0.041, 0.0385], [0, 0, 0], [0.9, 0.8, 1])]),
    part(ball(0.0032, 8, 6), '#ff8fa3', [0, 0.0665, 0.0405]), part(ball(0.0095, 10, 8), '#ffe9a8', [0, 0.0445, 0.042], [0, 0, 0], [0.62, 1, 0.5]), part(ball(0.0075, 8, 6), pale, [0, 0.024, -0.043]), ...eyes(0.0128, 0.0745, 0.0355, 0.0054), ...blush(0.0235, 0.0635, 0.0345), ...paws('#ffc4b4', 0.0155, 0.022)]; },
  peixe: (c = '#f5924b') => { const pale = tint(c, 0.7); return [part(ball(0.026, 18, 13), c, [0, 0.07, 0.004], [0, 0, 0], [0.72, 0.92, 1.12]), part(ball(0.0195, 14, 10), pale, [0, 0.064, 0.011], [0, 0, 0], [0.78, 0.82, 1]), part(ball(1, 10, 8), tint(c, 0.28), [0, 0.094, -0.002], [-0.35, 0, 0], [0.003, 0.0105, 0.0135]), ...list(2, i => part(new THREE.TorusGeometry(0.0205 - i * 0.004, 0.0022, 6, 20), '#fff8ee', [0, 0.07, 0.006 - i * 0.017], [0, 0, 0], [0.86, 1.05, 1])),
    ...eyes(0.0125, 0.0755, 0.0262, 0.0048), ...blush(0.0155, 0.066, 0.0255), part(ball(0.0026, 8, 6), '#ff8fa3', [0, 0.0655, 0.0335])]; },
};
// O que mexe: peças, de onde sai e como balança. go: andando ou feliz (0 a 1). nap: dormindo.
const plume = (c, points, r0, r1) => { const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), n = 7; return list(n, i => part(ball(mix(r0, r1, i / (n - 1)), 9, 7), typeof c === 'function' ? c(i / (n - 1)) : c, curve.getPoint(i / (n - 1)).toArray())); };
const MOVES = {
  cachorro: c => [{ at: [0, 0.05, -0.05], parts: plume(k => (k > 0.75 ? tint(c, 0.62) : c), [[0, 0, 0], [0, 0.018, -0.016], [0, 0.04, -0.017]], 0.0085, 0.006), swing: (o, t, go, nap) => { o.rotation.z = nap ? 0.5 : Math.sin(t * mix(7, 19, go)) * mix(0.42, 0.75, go); } }],
  gato: c => [{ at: [0, 0.03, -0.042], parts: plume(k => (k > 0.8 ? tint(c, 0.7) : c), [[0, 0, 0], [0, 0.012, -0.026], [0, 0.045, -0.03], [0.004, 0.072, -0.018]], 0.0065, 0.0058), swing: (o, t, go, nap) => { o.rotation.z = nap ? 0.9 : Math.sin(t * 1.7) * 0.38; o.rotation.x = nap ? 0.5 : Math.sin(t * 1.1) * 0.12; } }],
  passarinho: c => [-1, 1].map(s => ({ at: [s * 0.027, 0.052, -0.002], parts: [part(ball(1, 12, 9), tint(c, 0.22, '#2c3466'), [s * 0.004, -0.013, -0.006], [0.35, 0, s * 0.18], [0.0065, 0.018, 0.0195])], swing: (o, t, go) => { o.rotation.z = s * (go > 0.3 ? 1.15 + Math.sin(t * 34) * 0.85 : Math.max(0, Math.sin(t * 0.9)) ** 24 * 0.9); } })),
  peixe: c => [{ at: [0, 0.07, -0.022], parts: [part(ball(1, 10, 8), tint(c, 0.28), [0, 0.008, -0.014], [-0.55, 0, 0], [0.0035, 0.0125, 0.0185]), part(ball(1, 10, 8), tint(c, 0.28), [0, -0.008, -0.014], [0.55, 0, 0], [0.0035, 0.0125, 0.0185])], swing: (o, t, go) => { o.rotation.y = Math.sin(t * mix(3.4, 9, go)) * 0.6; } },
    ...[-1, 1].map(s => ({ at: [s * 0.0175, 0.064, 0.008], parts: [part(ball(1, 8, 6), tint(c, 0.28), [s * 0.007, -0.002, -0.005], [0, s * 0.6, s * 0.3], [0.0085, 0.0055, 0.0025])], swing: (o, t, go) => { o.rotation.y = s * Math.sin(t * mix(3, 8, go) + 1) * 0.5; } }))],
};
// Bolha onde o peixe passeia pelo ar. Vive na água, mas não perde um passeio.
const bubble = () => { const g = group(new THREE.Mesh(ball(0.058, 26, 18), new THREE.MeshBasicMaterial({ color: '#cdefff', transparent: true, opacity: 0.26, depthWrite: false })), new THREE.Mesh(join([part(ball(1, 12, 8), '#ffffff', [-0.024, 0.032, 0.036], [0.6, -0.5, 0.7], [0.0115, 0.0048, 0.0025]), part(ball(0.0034, 8, 6), '#ffffff', [-0.0085, 0.043, 0.0385])]), new THREE.MeshBasicMaterial({ vertexColors: true }))); g.position.y = 0.07; g.children[0].renderOrder = 2; return g; };

// Um bicho montado: corpo e o que balança. O rabo mexe dentro dele, então serve no quintal e dentro de casa.
export const petBody = (kind, cor, mat) => {
  const g = group(solid(mat, ...PETS[kind](cor || undefined))), bits = (MOVES[kind]?.(cor) || []).map(({ at, parts, swing }) => { const o = solid(mat, ...parts); o.position.set(...at); g.add(o); return [o, swing]; });
  if (kind === 'peixe') { const b = bubble(); g.add(b); g.glass = b; }
  g.sway = (t, go = 0, nap = false, still = false) => { for (const [o, swing] of bits) swing(o, still ? 0.12 : t, still ? 0 : go, nap); if (g.glass) { const k = still ? 0 : Math.sin(t * 1.9) * 0.02; g.glass.scale.set(1 + k, 1 - k, 1 + k); } };
  return g;
};

// O jeito de cada um: pace é a pressa, hop o pulinho ao andar, far até onde gosta de ir, fly a altura.
const WAYS = { cachorro: { pace: 1.7, hop: 0.02, far: 0.46, fly: 0 }, gato: { pace: 1, hop: 0.007, far: 0.42, fly: 0 }, passarinho: { pace: 1.7, hop: 0, far: 0.5, fly: 0.15 }, hamster: { pace: 1.15, hop: 0.008, far: 0.3, fly: 0 }, tartaruga: { pace: 0.5, hop: 0.006, far: 0.3, fly: 0 }, peixe: { pace: 0.75, hop: 0, far: 0.4, fly: 0.085 }, coelho: { pace: 1.25, hop: 0.034, far: 0.42, fly: 0 } };
// Onde cada um fica do lado do amigo: [lado, frente, distância].
const SEATS = [[-0.94, 0.34, 0.17], [0.8, -0.62, 0.2], [-0.72, -0.72, 0.215]];

// real: { cor, seat, side } pros de verdade, que também saem pra explorar sozinhos. Sem ele, é o bichinho da amizade.
export const createPet = ({ kind, mat, height, blocks, still, rnd, real = null }) => {
  const body = real ? petBody(kind, real.cor, mat) : solid(mat, ...PETS[kind]()), heart = new THREE.Mesh(heartShape(), new THREE.MeshBasicMaterial({ color: '#ff6f8f' })), root = group(body, heart);
  heart.visible = false; root.scale.setScalar(1.45);
  const dir = V(0, 1, 0), ahead = V(0, 0, 1), to = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), basis = new THREE.Matrix4(), way = (real && WAYS[kind]) || { pace: 1, hop: 0.026, far: 0, fly: 0 };
  let moving = false, phase = rnd() * 6, joy = 0, y = 0, set = false, idle = 0, lift = 0, trip = null, wait = 5 + rnd() * 9;
  const side = rnd() < 0.5 ? 1 : -1;
  const flat = v => v.addScaledVector(dir, -v.dot(dir)).normalize();
  const angle = v => Math.acos(Math.max(-1, Math.min(1, dir.dot(v))));
  const apart = (at, min) => { const d = angle(at); if (d < min) { a.copy(dir).sub(at); if (a.lengthSq() < 1e-9) a.set(1, 0, 0); flat(a); dir.addScaledVector(a, min - d).normalize(); } };
  const free = () => { for (const [at, r] of blocks) apart(at, r * 0.86); };
  return {
    root, dir, side,
    pet() { joy = 2.4; trip = null; },
    update(dt, t, { friend, eye, low, asleep, mates = [], pick = false }) {
      // Anda do lado do morador; quando ele está triste, fica coladinho.
      a.crossVectors(friend.dir, friend.ahead).normalize();
      const [across, front, gap] = real ? SEATS[real.seat] : [0.94, 0.34, 0.165], d = low ? (real ? 0.125 + real.seat * 0.02 : 0.125) : asleep ? 0.13 + (real ? real.seat * 0.025 : 0) : gap;
      to.copy(friend.dir).multiplyScalar(Math.cos(d)).addScaledVector(a, (real ? real.side() * across : side * across) * Math.sin(d)).addScaledVector(friend.ahead, Math.sin(d) * front).normalize();
      // De vez em quando sai pra explorar e volta contando a novidade.
      if (real && !still) {
        if (low || asleep || joy || pick) trip = null;
        else if (trip) { if (angle(trip.to) < 0.05) trip.left -= dt; trip.max -= dt; if (trip.left <= 0 || trip.max <= 0) { trip = null; wait = 7 + rnd() * 11; } else to.copy(trip.to); }
        else if ((wait -= dt) <= 0) {
          const turn = rnd() * TAU, r = way.far * (0.55 + rnd() * 0.45), it = V(0, 0, 0).copy(friend.ahead).multiplyScalar(Math.cos(turn)).addScaledVector(a, Math.sin(turn));
          const at = V(0, 0, 0).copy(friend.dir).multiplyScalar(Math.cos(r)).addScaledVector(it, Math.sin(r)).normalize();
          if (blocks.some(([q, min]) => Math.acos(Math.min(1, at.dot(q))) < min)) wait = 0.4; else trip = { to: at, left: 2.5 + rnd() * 4, max: 14 };
        }
      }
      const left = still ? 0 : angle(to);
      if (!set || (still && !pick && !joy)) { dir.copy(to); free(); set = true; ahead.copy(eye); }
      else if (left > (joy || pick ? 0.24 : moving ? 0.03 : 0.1)) {
        moving = true; flat(b.copy(to)); ahead.lerp(b, Math.min(1, dt * 8)); flat(ahead);
        dir.addScaledVector(ahead, Math.min(left, (0.13 + left * 1.5) * way.pace * dt)).normalize(); free(); phase += dt * (real ? 6 + way.pace * 5 : 10);
      } else { if (moving) idle = 0; moving = false; idle += dt; ahead.lerp(flat(a.copy(eye)), Math.min(1, dt * 4)); }
      for (const at of mates) apart(at, 0.105);
      flat(ahead); joy = Math.max(0, joy - dt);
      const nap = asleep && !joy && !moving, sniff = !!trip && !moving && !still;
      const up = still ? 0 : joy ? Math.abs(Math.sin(t * 8)) * 0.045 : moving ? Math.abs(Math.sin(phase)) * way.hop : !way.fly && idle % 7 < 0.5 ? Math.sin(idle % 7 / 0.5 * Math.PI) * 0.016 : 0;
      y += (up - y) * Math.min(1, dt * 18);
      lift += ((kind === 'peixe' ? way.fly * (nap ? 0.45 : low ? 0.6 : 1) : moving ? way.fly : joy ? way.fly * 0.45 : 0) - lift) * (still || !real ? 1 : Math.min(1, dt * 3.2));
      if (!still && kind === 'peixe') y += Math.sin(t * 1.5) * 0.0011;
      const h = height(dir), breath = still ? 0 : Math.sin(t * (nap ? 1.3 : 2.6)) * 0.018;
      body.position.y = y + lift + (h < 0.004 && lift < 0.03 ? -0.012 : 0);
      body.scale.set(1 - y * 2 + (nap ? 0.07 : 0), (nap ? 0.8 : low ? 0.93 : 1) + y * 3 + breath, 1 - y * 2 + (nap ? 0.07 : 0));
      // Fuçando: cabeça pra baixo, um passinho de cada vez.
      body.rotation.set(low && !joy ? 0.16 : sniff && !way.fly ? 0.2 + Math.sin(t * 5) * 0.08 : 0, sniff ? Math.sin(t * 1.3) * 0.5 : 0, joy ? Math.sin(t * 8) * 0.16 : 0);
      if (real) body.sway(t + real.seat * 1.7, joy ? 1 : moving || lift > 0.05 ? 0.8 : low ? 0 : 0.25, nap, still);
      root.position.copy(dir).multiplyScalar(1 + Math.max(0, h) - 0.002);
      a.crossVectors(dir, ahead).normalize(); root.quaternion.setFromRotationMatrix(basis.makeBasis(a, dir, b.crossVectors(a, dir)));
      const u = 1 - joy / 2.4; heart.visible = joy > 0;
      if (joy) { heart.position.set(0, 0.135 + lift + u * 0.05, 0); heart.scale.setScalar(Math.sin(clamp01(u * 1.02) * Math.PI) * 1.1 + 1e-3); heart.rotation.y = Math.sin(t * 3) * 0.5; }
    },
  };
};
export const heartShape = (r = 0.019) => { const s = new THREE.Shape(); s.moveTo(0, -r * 1.05); s.bezierCurveTo(-r * 1.9, r * 0.1, -r * 0.9, r * 1.35, 0, r * 0.5); s.bezierCurveTo(r * 0.9, r * 1.35, r * 1.9, r * 0.1, 0, -r * 1.05); return new THREE.ExtrudeGeometry(s, { depth: r * 0.35, bevelEnabled: true, bevelSize: r * 0.14, bevelThickness: r * 0.14, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -r * 0.17); };

// ---------- a turma toda ----------
// pets: [{ kind, name, cor }], com cor já em hexadecimal. ally: o bichinho da amizade, se tiver, pra ninguém disputar lugar.
export const createPack = ({ pets, mats, near, height, blocks, still, rnd, ally }) => {
  const root = new THREE.Group(), side = () => (ally()?.side ? -ally().side : 1), all = pets.map((p, i) => createPet({ kind: p.kind, mat: mats.nook, height, blocks, still, rnd, real: { cor: p.cor, seat: i, side } }));
  const pops = pets.map(() => 0), spots = {};
  all.forEach((q, i) => { root.add(q.root); spots[`bicho:${i}`] = [q.root, pets[i].kind === 'peixe' ? 0.37 : 0.24]; });
  let large = 1;
  return {
    root, own: [root], mats, dir: near(0, 0.2), spots, all,
    at: key => all[Number(key.slice(6))] || null,
    enlarge(k) { large = k; },
    // Chegou bicho novo: entra com um pulinho e um coração.
    born(i) { if (!all[i]) return; all[i].pet(); if (!still) pops[i] = 1; },
    update(dt, t, ctx) {
      const buddy = ally(), dirs = [...(buddy ? [buddy.dir] : []), ...all.map(q => q.dir)];
      all.forEach((q, i) => {
        q.update(dt, t, { ...ctx, mates: dirs.filter(d => d !== q.dir), pick: ctx.seeing === `bicho:${i}` });
        pops[i] = Math.max(0, pops[i] - dt / 0.9); const u = 1 - pops[i];
        q.root.scale.setScalar(Math.max(1e-3, 1.45 * large * (pops[i] ? Math.min(1, u * 1.7) * (1 + Math.sin(u * Math.PI * 2.5) * 0.18 * pops[i]) : 1)));
      });
    },
  };
};
