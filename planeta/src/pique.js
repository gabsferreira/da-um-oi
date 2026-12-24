// O rolê marcado: uma toalha xadrez estendida no quintal, com cesta, duas canecas e uma coisa que lembra o plano. No dia sobem faíscas.
import * as THREE from 'three';
import { clamp01 } from './receita.js';
import { ball, box, cyl, paint, part, solid } from './pecas.js';

const TAU = Math.PI * 2, CREAM = '#fff4e0', GOLD = '#ffc94a', WOOD = '#8a6242', RED = '#e8604c';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
// No lugar da pilha de presentes: na semana da festa ela tem a vez.
export const SPREAD = [0.2, 0.355];
export const TURN = -0.3;

// A coisa que lembra o plano, montada em volta de [0, 0, 0].
const KIT = {
  cafe: tone => [part(ball(0.021, 18, 12), tone, [0, 0.019, 0], [0, 0, 0], [1, 0.9, 1]), part(cyl(0.004, 0.006, 0.024, 8), tone, [0.025, 0.024, 0], [0, 0, -0.9]), part(new THREE.TorusGeometry(0.011, 0.0028, 8, 18), tone, [-0.022, 0.021, 0]), part(cyl(0.012, 0.013, 0.004, 16), CREAM, [0, 0.038, 0]), part(ball(0.0045, 8, 6), GOLD, [0, 0.043, 0])],
  comer: () => [part(cyl(0.036, 0.034, 0.006, 26), '#e2a552', [0, 0.004, 0]), part(cyl(0.031, 0.031, 0.003, 26), '#ffd77a', [0, 0.0075, 0]), ...list(7, i => part(cyl(0.0058, 0.0058, 0.002, 12), RED, [Math.cos(i * 2.4) * (0.009 + (i % 3) * 0.007), 0.0098, Math.sin(i * 2.4) * (0.009 + (i % 3) * 0.007)])), ...list(5, i => part(ball(0.0026, 6, 5), '#4f9f5c', [Math.cos(i * 2.1 + 1) * 0.018, 0.0105, Math.sin(i * 2.1 + 1) * 0.018]))],
  bar: () => [-0.016, 0.016].flatMap(x => [part(cyl(0.0125, 0.0105, 0.034, 16), GOLD, [x, 0.018, 0]), ...list(4, i => part(ball(0.0066, 10, 7), '#ffffff', [x + Math.cos(i * 1.6) * 0.006, 0.037, Math.sin(i * 1.6) * 0.006])), part(new THREE.TorusGeometry(0.0085, 0.0024, 7, 16), '#ffe7a8', [x + Math.sign(x) * 0.0135, 0.018, 0])]),
  filme: () => [part(cyl(0.021, 0.0145, 0.036, 20), CREAM, [0, 0.018, 0]), ...list(6, i => { const a = i / 6 * TAU; return part(box(0.0085, 0.036, 0.003, 0.001), RED, [Math.cos(a) * 0.0175, 0.018, Math.sin(a) * 0.0175], [0, Math.PI / 2 - a, 0], 1); }), ...list(10, i => part(ball(0.0066, 8, 6), i % 3 ? '#fff6dc' : '#ffe08a', [Math.cos(i * 2.4) * (i % 4) * 0.0048, 0.039 + (i % 3) * 0.003, Math.sin(i * 2.4) * (i % 4) * 0.0048]))],
  som: tone => [part(box(0.064, 0.036, 0.02, 0.006), tone, [0, 0.02, 0]), ...[-0.018, 0.018].flatMap(x => [part(cyl(0.0105, 0.0105, 0.003, 18), '#3a2c4d', [x, 0.018, 0.0105], [Math.PI / 2, 0, 0]), part(cyl(0.004, 0.004, 0.0045, 12), GOLD, [x, 0.018, 0.0108], [Math.PI / 2, 0, 0])]), part(cyl(0.0013, 0.0013, 0.04, 6), '#cfc7dd', [0.024, 0.055, -0.004], [0, 0, -0.35]), part(ball(0.003, 8, 6), RED, [0.031, 0.074, -0.004])],
  jogo: () => [[-0.014, 0.004, 0.4, '#ffffff', RED], [0.017, -0.004, -0.5, RED, '#ffffff']].flatMap(([x, z, yaw, c, dot]) => [part(box(0.025, 0.025, 0.025, 0.005), c, [x, 0.0135, z], [0, yaw, 0]), ...[[0, 0], [-0.006, -0.006], [0.006, 0.006]].map(([a, b]) => part(cyl(0.0024, 0.0024, 0.001, 8), dot, [x + a, 0.0265, z + b])), ...[-0.0055, 0.0055].map(s => part(ball(0.0023, 7, 5), dot, [x + Math.sin(yaw) * 0.0125 + Math.cos(yaw) * s, 0.0135 + s, z + Math.cos(yaw) * 0.0125 - Math.sin(yaw) * s]))]),
  passeio: tone => [part(cyl(0.036, 0.037, 0.003, 26), '#f0cf8a', [0, 0.004, 0]), part(ball(0.02, 18, 12), '#f0cf8a', [0, 0.007, 0], [0, 0, 0], [1, 0.95, 1]), part(cyl(0.0205, 0.0208, 0.006, 24), tone, [0, 0.009, 0]), part(ball(0.0055, 9, 7), '#ff9db4', [0.017, 0.012, 0.012])],
  treino: () => [part(ball(0.019, 18, 14), '#ffffff', [-0.012, 0.019, 0]), ...[[0, 1, 0], [0.9, 0.1, 0.42], [-0.35, 0.25, 0.9], [-0.9, 0.2, -0.3], [0.4, 0.45, -0.8]].map(([x, y, z]) => { const k = 0.0165 / Math.hypot(x, y, z); return part(ball(0.006, 9, 7), '#3a2c4d', [-0.012 + x * k, 0.019 + y * k, z * k]); }), part(cyl(0.0085, 0.0085, 0.032, 14), '#6aa8f0', [0.026, 0.017, 0.004]), part(cyl(0.005, 0.0065, 0.008, 12), '#ffffff', [0.026, 0.037, 0.004])],
  praia: tone => [part(cyl(0.0032, 0.0032, 0.15, 8), CREAM, [0, 0.075, 0], [0, 0, 0.1]), ...list(8, i => part(new THREE.ConeGeometry(0.062, 0.032, 4, 1, false, i / 8 * TAU, TAU / 8), i % 2 ? CREAM : tone, [-0.008, 0.155, 0], [0, 0, 0.1])), part(ball(0.005, 8, 6), GOLD, [-0.0095, 0.173, 0])],
  arte: () => [part(cyl(0.031, 0.031, 0.004, 26), '#d9a566', [0, 0.004, 0], [0, 0, 0], [1.15, 1, 0.85]), ...[RED, GOLD, '#6aa8f0', '#5fae6d', '#8f73e0'].map((c, i) => part(ball(0.0062, 10, 7), c, [Math.cos(i * 0.95 - 0.4) * 0.022, 0.0065, Math.sin(i * 0.95 - 0.4) * 0.015], [0, 0, 0], [1, 0.45, 1])), part(cyl(0.0017, 0.0022, 0.056, 7), WOOD, [0, 0.011, -0.004], [0, 0.5, Math.PI / 2]), part(ball(0.0042, 8, 6), '#ff7f96', [0.027, 0.011, -0.0185], [0, 0, 0], [1.6, 1, 1])],
  casa: tone => [part(ball(0.026, 16, 10), tone, [-0.014, 0.012, 0], [0, 0.3, 0.12], [1, 0.45, 0.8]), part(ball(0.025, 16, 10), CREAM, [0.018, 0.014, 0.008], [0, -0.4, -0.2], [1, 0.45, 0.8])],
};
export const KINDS = Object.keys(KIT);

export const createPicnic = ({ kind, today, tone, near, height, stand, still }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, dir = near(...SPREAD), root = new THREE.Group(), cloth = new THREE.Group();
  root.position.copy(dir).multiplyScalar(1 + height(dir) - 0.001); root.quaternion.copy(stand(dir, TURN)); root.add(cloth);
  // Um tom mais vivo que o do planeta, pro xadrez aparecer de longe.
  const deep = new THREE.Color(tone).offsetHSL(0, 0.1, -0.1), full = `#${deep.getHexString()}`, soft = `#${deep.clone().lerp(new THREE.Color('#ffffff'), 0.5).getHexString()}`, W = 8, D = 6, S = 0.028;
  // O planeta é redondo: cada quadradinho desce um tico até encostar na grama.
  const sag = (x, z) => 0.007 - (x * x + z * z) / 2;
  cloth.add(solid(mats.nook, ...list(W * D, i => { const a = i % W, b = Math.floor(i / W), x = (a - (W - 1) / 2) * S, z = (b - (D - 1) / 2) * S; return part(new THREE.BoxGeometry(S, 0.004, S), a % 2 && b % 2 ? CREAM : a % 2 || b % 2 ? soft : full, [x, sag(x, z), z], [z, 0, -x]); })));
  const set = (x, z, yaw, ...parts) => { const o = solid(mats.nook, ...parts); o.position.set(x, sag(x, z) + 0.001, z); o.rotation.y = yaw; cloth.add(o); return o; };
  const basket = set(-0.066, -0.034, 0.35, part(cyl(0.031, 0.024, 0.03, 20), '#c98f4f', [0, 0.016, 0], [0, 0, 0], [1.2, 1, 0.9]), part(new THREE.TorusGeometry(0.031, 0.0036, 7, 26), '#a86f38', [0, 0.031, 0], [Math.PI / 2, 0, 0], [1.2, 0.9, 1]), part(new THREE.TorusGeometry(0.033, 0.0032, 7, 22, Math.PI), '#a86f38', [0, 0.031, 0], [0, 0, 0], [1.1, 1, 1]),
    part(ball(0.026, 14, 8), CREAM, [0, 0.03, 0], [0, 0, 0], [1.18, 0.3, 0.9]), part(cyl(0.006, 0.006, 0.05, 10), '#e2a552', [0.012, 0.044, 0], [0.3, 0, -0.5]), part(ball(0.0095, 12, 9), RED, [-0.014, 0.041, 0.004]));
  const extra = set(0.056, -0.03, -0.25, ...(KIT[kind] || KIT.cafe)(tone));
  // Duas canecas, uma de cada um.
  const mugs = [[-0.022, 0.04, 0.5, '#ff8f7a'], [0.03, 0.044, -2.5, '#6aa8f0']].map(([x, z, yaw, c]) => set(x, z, yaw, part(cyl(0.0125, 0.011, 0.021, 18), c, [0, 0.0115, 0]), part(cyl(0.0105, 0.0105, 0.002, 16), '#6b4634', [0, 0.0218, 0]), part(new THREE.TorusGeometry(0.0068, 0.0023, 7, 16), c, [0.0135, 0.012, 0])));
  const sparks = today ? list(8, i => { const o = new THREE.Mesh(part(new THREE.OctahedronGeometry(0.0098), i % 2 ? '#ffe27a' : '#fff6cf'), mats.lit); o.phase = i / 8; o.turn = i * 2.4; cloth.add(o); return o; }) : [];
  let pop = 0, grow = 1;
  return { root, own: [root], mats, dir, block: [dir, 0.13], spots: { pique: [root, kind === 'praia' ? 0.23 : 0.15] },
    born() { if (!still) grow = -0.25; }, poke() { pop = 1; },
    update(dt, t) {
      pop = Math.max(0, pop - dt / 1.2); if (grow < 1) grow = Math.min(1, grow + dt / 0.9);
      // Recém-marcada, a toalha se abre, e cada coisa pousa em cima com um pulinho.
      const u = clamp01(grow) - 1, open = 1 + 2.2 * u ** 3 + 1.2 * u ** 2; cloth.visible = grow > 0; cloth.scale.set(Math.max(0.001, open), 1, Math.max(0.001, clamp01(grow * 1.6)));
      if (!still) [basket, extra, ...mugs].forEach((o, i) => { const hop = Math.max(0, Math.sin((1 - pop) * 9 - i * 0.7)) * pop; o.position.y = sag(o.position.x, o.position.z) + 0.001 + hop * 0.022; o.rotation.z = hop * (i % 2 ? -0.16 : 0.16); });
      for (const o of sparks) { const k = still ? o.phase : (t * 0.26 + o.phase) % 1, r = 0.05 + (o.phase * 7 % 1) * 0.05; o.position.set(Math.cos(o.turn + k) * r, 0.02 + k * 0.15, Math.sin(o.turn + k) * r * 0.7); o.rotation.y = t * 2 + o.phase * 9; o.scale.setScalar(Math.sin(k * Math.PI) + 1e-3); }
    } };
};
