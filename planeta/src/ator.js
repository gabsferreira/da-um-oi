// O corpo de quem mora no planeta: um bichinho com um broto na cabeça. Aqui ficam o boneco, as poses, as coisas que ele segura e as caras que ele faz.
// O broto conta como ele está: florido quando feliz, caído quando triste. Quem decide onde ele anda é morador.js, no planeta, e casa.js, dentro de casa.
import * as THREE from 'three';
import Gostos from '../../src/gostos.js';
import Visual from '../../src/visual.js';
import { clamp01, mix, smooth } from './receita.js';
import { ball, box, cyl, group, join, part, solid } from './pecas.js';
import { bean, outfit, shade, spot } from './roupas.js';
import { createSteam } from './serao.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, DARK = '#2a1c2e';
const arc = (r, w, a, ...at) => part(new THREE.TorusGeometry(r, w, 6, 14, a), DARK, ...at);

// ---------- balão de pensamento ----------
const ICON = { ...Object.fromEntries(Gostos.all.map(g => [g.kind, g.icon])), presente: '🎁', placa: '✨', oi: '💛', carta: '💌', saudade: '💭', chuva: '🌧️', festa: '🎂', flor: '🌸', lua: '🌙' };
const bubbles = new Map();
const bubble = icon => {
  if (bubbles.has(icon)) return bubbles.get(icon);
  const c = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }), x = c.getContext('2d');
  x.fillStyle = '#fffaf5';
  x.beginPath(); x.roundRect(14, 8, 132, 108, 50); x.fill();
  for (const [a, b, r] of [[66, 126, 12], [54, 146, 7]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
  x.font = '66px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ICON[icon] || icon, 80, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  bubbles.set(icon, t);
  return t;
};

// O que ele segura enquanto usa cada coisa.
export const HOLD = {
  caneca: mat => solid(mat, part(cyl(0.016, 0.013, 0.026, 16), '#e8604c', [0, 0, 0]), part(cyl(0.013, 0.013, 0.002, 14), '#5b351f', [0, 0.0128, 0]), part(new THREE.TorusGeometry(0.008, 0.0026, 6, 12), '#e8604c', [0.018, 0, 0])),
  livro: mat => solid(mat, ...[-1, 1].flatMap(s => [part(box(0.032, 0.044, 0.004, 0.0015), '#2f6f8f', [s * 0.0155, 0, 0], [0, s * -0.3, 0]), part(box(0.029, 0.04, 0.005, 0.0015), '#fff9ec', [s * 0.0145, 0, -0.003], [0, s * -0.3, 0])])),
  planta: mat => solid(mat, part(cyl(0.015, 0.018, 0.028, 16), '#7fb8e6', [0, 0, 0]), part(cyl(0.0035, 0.005, 0.034, 8), '#7fb8e6', [-0.024, 0.006, 0], [0, 0, 0.9]), part(new THREE.TorusGeometry(0.012, 0.0028, 6, 14), '#5a9bd0', [0.018, 0.003, 0])),
  claquete: mat => solid(mat, part(cyl(0.02, 0.014, 0.034, 14), '#ff5d6c', [0, 0, 0]), ...[[0, 0.02, 0], [0.01, 0.018, 0.006], [-0.01, 0.018, 0.004], [0, 0.018, -0.01]].map(p => part(ball(0.0085, 8, 6), '#fff3c9', p))),
  doce: mat => solid(mat, part(new THREE.ConeGeometry(0.012, 0.034, 12), '#e8a95c', [0, -0.004, 0], [Math.PI, 0, 0]), part(ball(0.0155, 12, 9), '#ffb3c4', [0, 0.018, 0]), part(ball(0.011, 10, 8), '#fff3dc', [0.001, 0.032, 0])),
  boteco: mat => solid(mat, part(cyl(0.0135, 0.011, 0.032, 16), '#ffc24d', [0, 0, 0]), part(cyl(0.0145, 0.0135, 0.01, 16), '#ffffff', [0, 0.019, 0])),
  comida: mat => solid(mat, part(new THREE.CylinderGeometry(0.045, 0.045, 0.005, 6, 1, false, -0.42, 0.84), '#ffd76b', [0, 0, -0.026], [0.35, 0, 0]), ...[[0, 0.004, 0.006], [0.007, 0.001, -0.004], [-0.007, 0.001, -0.002]].map(p => part(ball(0.0045, 8, 6), '#e8604c', p, [0, 0, 0], [1, 0.5, 1]))),
  praia: mat => solid(mat, part(ball(0.021, 16, 12), '#8a5638', [0, 0, 0]), part(cyl(0.0165, 0.0165, 0.004, 16), '#fff6e6', [0, 0.0155, 0]), part(cyl(0.0018, 0.0018, 0.036, 6), '#ff5d6c', [0.004, 0.026, 0], [0, 0, -0.3])),
  treino: mat => solid(mat, part(cyl(0.005, 0.005, 0.05, 10), '#dfe5ee', [0, 0, 0], [0, 0, Math.PI / 2]), ...[-1, 1].map(s => part(cyl(0.017, 0.017, 0.015, 6), '#3a3046', [s * 0.028, 0, 0], [0, 0, Math.PI / 2]))),
  arte: mat => solid(mat, part(cyl(0.0032, 0.0032, 0.05, 8), '#c08650', [0, 0.012, 0]), part(ball(0.0065, 8, 6), '#e8604c', [0, 0.042, 0], [0, 0, 0], [0.8, 1.5, 0.8])),
  costura: mat => solid(mat, part(ball(0.019, 14, 10), '#ff8fa3'), ...[0, 1, 2].map(i => part(new THREE.TorusGeometry(0.0188, 0.0018, 5, 18), '#ffb3c4', [0, 0, 0], [i * 0.9, i * 0.8, 0]))),
  gato: mat => solid(mat, part(ball(0.017, 14, 10), '#8f73e0'), ...[0, 1, 2].map(i => part(new THREE.TorusGeometry(0.0168, 0.0017, 5, 18), '#b9a2ff', [0, 0, 0], [i * 0.9, i * 0.8, 0]))),
  cachorro: mat => solid(mat, part(ball(0.0165, 14, 10), '#c9e85c')),
  pesca: mat => solid(mat, part(cyl(0.0018, 0.004, 0.16, 8), '#b0713f', [0, 0.05, 0.045], [0.8, 0, 0]), part(cyl(0.0007, 0.0007, 0.13, 4), '#ffffff', [0, 0.04, 0.102])),
  videogame: mat => solid(mat, part(box(0.046, 0.022, 0.012, 0.006), '#fff6e6'), ...[-1, 1].map(s => part(ball(0.0095, 10, 8), '#fff6e6', [s * 0.02, -0.007, 0.001], [0, 0, 0], [0.9, 1.2, 0.8])), part(box(0.011, 0.0035, 0.004, 0.001), DARK, [-0.012, 0.002, 0.006]), part(box(0.0035, 0.011, 0.004, 0.001), DARK, [-0.012, 0.002, 0.006]), part(ball(0.0026, 8, 6), '#e8604c', [0.012, 0.005, 0.006]), part(ball(0.0026, 8, 6), '#37b38a', [0.0165, 0, 0.006])),
  foto: mat => solid(mat, part(box(0.046, 0.03, 0.018, 0.006), '#e8604c'), part(cyl(0.011, 0.011, 0.014, 16), DARK, [0, -0.001, -0.012], [Math.PI / 2, 0, 0]), part(box(0.014, 0.008, 0.012, 0.003), DARK, [0.01, 0.018, 0])),
  violao: mat => solid(mat, part(ball(1, 18, 12), '#e09a4a', [-0.012, -0.003, 0], [0, 0, 0], [0.026, 0.023, 0.009]), part(ball(1, 16, 12), '#e09a4a', [0.013, 0.004, 0], [0, 0, 0], [0.019, 0.018, 0.009]), part(cyl(0.008, 0.008, 0.002, 14), DARK, [0.004, 0.001, 0.0088], [Math.PI / 2, 0, 0]), part(box(0.062, 0.0075, 0.006, 0.002), '#6b4634', [0.052, 0.013, 0.004], [0, 0, 0.22]), part(box(0.014, 0.012, 0.006, 0.002), '#5a2f1c', [0.087, 0.021, 0.004], [0, 0, 0.22])),
  dados: mat => solid(mat, part(box(0.024, 0.024, 0.024, 0.005), '#ffffff', [0, 0, 0], [0.4, 0.5, 0]), part(ball(0.0035, 6, 5), DARK, [0.004, 0.012, 0.006])),
};
// Como ele usa cada coisa: a pose e quanto tempo fica.
export const USE = {
  disco: 'dance', pandeiro: 'dance', danca: 'dance', caneca: 'sip', doce: 'sip', boteco: 'sip', comida: 'sip', praia: 'sip', claquete: 'sip', vaso: 'craft', arte: 'craft', costura: 'craft', dados: 'toss', gato: 'toss', cachorro: 'toss', barraca: 'sit',
  chegada: 'cheer', bola: 'cheer', bike: 'cheer', planta: 'water', livro: 'read', videogame: 'play', computador: 'type', violao: 'strum', foto: 'play', treino: 'lift', estrelas: 'gaze', viagem: 'gaze', pesca: 'fish', carro: 'wave', teatro: 'bow', soneca: 'sleep', presente: 'admire', placa: 'wave',
};
// O que se segura com as duas mãos, na frente do corpo.
const FRONT = { livro: [0.066, 0.092, -0.5], videogame: [0.062, 0.088, -0.35], violao: [0.052, 0.085, 0], foto: [0.1, 0.083, 0], computador: [0.036, 0.09, 0], vassoura: [0.072, 0.076, 0], carta: [0.05, 0.09, -1.1] };

// look: o que a pessoa escolheu no espelho (src/visual.js). kind: o primeiro gosto, que veste quem não escolheu nada.
const model = (mat, soft, kind, look) => {
  // Na luz rosada o tom do amigo desbota: aqui ele fica um pouco mais vivo.
  const hsl = new THREE.Color(look?.cor || soft).getHSL({}), tone = `#${new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.3), hsl.l * 0.9).getHexString()}`;
  const wear = outfit({ mat, look, dye: Visual.dye(look), kind, tone });
  const light = shade(tone, '#ffffff', 0.55), body = new THREE.Group();
  const trunk = solid(mat, part(bean(), tone), part(spot(0, 0.056, 35, 0.034, 0.0026), light), ...[-1, 1].map(s => part(spot(s * 42, 0.0945, 11, 0.0068, 0.002), '#ff8fa3')));
  const feet = [-1, 1].map(s => { const f = solid(mat, part(ball(0.0195), shade(tone, '#5a2f4a', 0.38), [0, 0, 0.006], [0, 0, 0], [1, 0.68, 1.35])); f.position.set(s * 0.028, 0.0125, 0.006); return f; });
  const arms = [-1, 1].map(s => { const a = solid(mat, part(new THREE.CapsuleGeometry(0.0135, 0.034, 6, 12).translate(0, -0.026, 0), tone), ...wear.arm()); a.position.set(s * 0.061, 0.083, 0.006); return a; });

  // Rosto: peças trocadas conforme o humor.
  const face = {}, at = (name, ...parts) => { const m = new THREE.Mesh(join(parts), mat); body.add(m); face[name] = m; };
  const both = f => [-1, 1].flatMap(f);
  at('open', ...both(s => [part(ball(0.0105, 14, 10), DARK, [s * 0.0235, 0.112, 0.0575], [0, s * 0.35, 0], [0.86, 1.2, 0.5]), part(ball(0.0036, 8, 6), '#ffffff', [s * 0.0235 + 0.003, 0.117, 0.0625])]));
  at('smile', ...both(s => [arc(0.0098, 0.0026, Math.PI, [s * 0.0235, 0.109, 0.061], [0, s * 0.35, 0])]));
  at('shut', ...both(s => [arc(0.0098, 0.0026, Math.PI, [s * 0.0235, 0.114, 0.061], [0, s * 0.35, Math.PI])]));
  at('brows', ...both(s => [part(new THREE.CapsuleGeometry(0.0023, 0.011, 4, 8), DARK, [s * 0.025, 0.1325, 0.0535], [0, s * 0.35, Math.PI / 2 + s * -0.45])]));
  at('grin', arc(0.0088, 0.0026, Math.PI, [0, 0.098, 0.0662], [-0.14, 0, Math.PI]));
  at('laugh', part(new THREE.SphereGeometry(0.0125, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), '#a3334a', [0, 0.0995, 0.0615], [0, 0, 0], [1, 1.05, 0.5]), part(ball(0.0065, 10, 6), '#ff9fb0', [0, 0.0905, 0.0645], [0, 0, 0], [1, 0.5, 0.5]));
  at('frown', arc(0.0076, 0.0025, Math.PI, [0, 0.0885, 0.0678], [-0.12, 0, 0]));
  at('hum', part(ball(0.0048, 10, 8), DARK, [0, 0.0935, 0.067], [0, 0, 0], [1, 1.2, 0.5]));
  const tear = new THREE.Mesh(ball(0.0058, 10, 8).scale(0.85, 1.25, 0.7), new THREE.MeshBasicMaterial({ color: '#a9e2ff' }));

  // Broto na cabeça.
  const sprout = new THREE.Group(), tip = new THREE.Group();
  sprout.position.set(0, 0.163, 0); tip.position.y = 0.032;
  const leaf = s => part(ball(0.0145, 12, 8), '#58b85f', [s * 0.0145, 0.003, 0], [0, 0, s * 0.5], [1.2, 0.36, 0.72]);
  const blossom = solid(mat, ...Array.from({ length: 5 }, (_, i) => { const a = i * TAU / 5; return part(ball(0.0105, 10, 7), '#ffffff', [Math.cos(a) * 0.0125, 0.013, Math.sin(a) * 0.0125], [0, -a, 0.35], [1.1, 0.5, 0.85]); }), part(ball(0.0085, 10, 8), '#ffc83d', [0, 0.0155, 0]));
  tip.add(solid(mat, leaf(-1), leaf(1)), blossom);
  sprout.add(solid(mat, part(cyl(0.0032, 0.0042, 0.036, 8), '#4aa355', [0, 0.016, 0])), tip);

  body.add(trunk, ...feet, ...arms, sprout, tear, ...wear.pieces);
  // A franja tapa as sobrancelhas: elas vêm pra frente.
  if (wear.fringe) face.brows.position.set(0, -0.005, 0.0085);
  // festive: a época emprestou um chapéu. O broto fica sempre à vista, porque é ele que conta como o amigo está.
  const fitHat = festive => { const { lift } = wear.dress(festive); sprout.position.y = 0.163 + lift; return lift; };
  fitHat(false);
  return { body, feet, arms, face, tear, sprout, tip, blossom, fitHat };
};
const undress = m => m.body.traverse(o => { o.geometry?.dispose(); if (o === m.tear) o.material.dispose(); });

// Um boneco parado, só pra foto das opções do guarda-roupa.
export const createDoll = (mat, tone, kind, look) => {
  const m = model(mat, tone, kind, look);
  for (const n in m.face) m.face[n].visible = n === 'open' || n === 'grin';
  m.tear.visible = false; m.sprout.rotation.z = 0.06;
  m.arms.forEach((a, i) => { a.rotation.z = i ? 0.35 : -0.35; });
  return { root: m.body, lift: m.fitHat(false), free: () => undress(m) };
};

export const zed = () => {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d');
  x.font = '800 54px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText('z', 32, 30);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return [0, 1, 2].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })));
};

export const REST = { y: 0, rx: 0, ry: 0, rz: 0, al: 0.3, ar: 0.3, alx: 0, arx: 0, sit: 0, lie: 0 };
// O gesto de cada momento, por cima da pose p. q: o instante do gesto. sway: o balanço de quem está vivo.
export const gesture = (name, p, q, sway, t) => {
  switch (name) {
    case 'idle': return { ...p, rz: sway * 0.03 };
    case 'dance': return { ...p, y: Math.abs(Math.sin(q * 5.2)) * 0.026, rz: Math.sin(q * 5.2) * 0.2, ry: Math.sin(q * 2.6) * 0.45, al: 1.5 + Math.sin(q * 5.2) * 1.1, ar: 1.5 - Math.sin(q * 5.2) * 1.1 };
    case 'sip': { const k = smooth(0.35, 0.75, Math.sin(q * 1.25)); return { ...p, sit: 1, arx: mix(-0.95, -2.0, k), ar: mix(0.1, -0.32, k), rx: -k * 0.12 }; }
    case 'read': return { ...p, sit: 1, arx: -1.05, alx: -1.05, ar: -0.35, al: -0.35, rx: 0.1 + sway * 0.02 };
    case 'toss': { const k = Math.max(0, Math.sin(q * 2.2)); return { ...p, sit: 1, arx: -1.0 - k * 1.1, ar: 0.05, rx: -k * 0.08 }; }
    case 'water': return { ...p, arx: -1.25 + Math.sin(q * 2) * 0.08, ar: 0.35, rx: 0.12, rz: -0.06 };
    case 'cheer': return { ...p, y: Math.max(0, Math.sin(q * 6.5)) * 0.045, al: 2.4 + Math.sin(q * 13) * 0.2, ar: 2.4 - Math.sin(q * 13) * 0.2 };
    case 'admire': { const k = smooth(0.2, 0.8, Math.sin(q * 1.4)); return { ...p, y: k * 0.008, rx: 0.12 * k, al: 0.3 + k * 0.4, ar: 0.3 + k * 0.4, rz: sway * 0.05 }; }
    case 'craft': return { ...p, sit: 1, arx: -1.15 + Math.sin(q * 4) * 0.22, ar: -0.15 + Math.cos(q * 4) * 0.2, alx: -0.95, al: -0.2, rx: 0.1 };
    case 'play': return { ...p, sit: 1, arx: -1.1, alx: -1.1, ar: -0.4, al: -0.4, rz: Math.sin(q * 2.4) * 0.09, rx: 0.05 };
    case 'type': return { ...p, sit: 1, arx: -1.15 + Math.sin(q * 15) * 0.13, alx: -1.15 - Math.sin(q * 15) * 0.13, ar: -0.15, al: -0.15, rx: 0.06 + sway * 0.02 };
    case 'strum': return { ...p, arx: -0.95 + Math.sin(q * 9) * 0.2, ar: -0.45, alx: -1.05, al: 0.35, rz: Math.sin(q * 3) * 0.1, y: Math.abs(Math.sin(q * 3)) * 0.008 };
    case 'lift': { const k = smooth(-0.4, 0.6, Math.sin(q * 2.2)); return { ...p, arx: -0.3 - k * 0.2, ar: mix(0.7, 2.7, k), al: mix(0.7, 2.7, k), rx: -k * 0.05, y: k * 0.006 }; }
    case 'gaze': return { ...p, rx: -0.3 + sway * 0.02, al: 0.5, ar: 2.1 + Math.sin(q * 1.2) * 0.12, arx: -0.4 };
    case 'fish': return { ...p, sit: 1, arx: -1.2 - Math.max(0, Math.sin(q * 1.1) - 0.8) * 2.2, ar: 0.05, rx: -0.05 };
    case 'bow': { const k = smooth(0.1, 0.8, Math.sin(q * 1.5)); return { ...p, rx: k * 0.6, al: mix(1.7, 0.6, k), ar: mix(1.7, 0.2, k), arx: -k * 1.1 }; }
    case 'peek': { const k = smooth(0, 0.6, Math.sin(q * 1.5)); return { ...p, y: k * 0.012, rx: 0.2 * k, arx: -0.8 * k, alx: -0.8 * k }; }
    case 'sit': return { ...p, sit: 1, rx: -0.12, rz: sway * 0.03 };
    case 'mope': return { ...p, sit: 1, rx: 0.2 + sway * 0.025, al: 0.1, ar: 0.1, arx: -0.35, alx: -0.35 };
    case 'sleep': return { ...p, lie: 1, y: Math.sin(t * 1.2) * 0.001 };
    // Os afazeres do dia (rotina.js).
    case 'stretch': { const k = smooth(-0.35, 0.5, Math.sin(q * 1.25)); return { ...p, y: k * 0.01, al: mix(0.35, 2.85, k), ar: mix(0.35, 2.85, k), rx: -k * 0.1, rz: k * Math.sin(q * 0.9) * 0.16 }; }
    case 'sweep': return { ...p, arx: -1.05, alx: -1.05, ar: -0.3, al: -0.3, ry: Math.sin(q * 1.5) * 0.32, rx: 0.1, rz: Math.sin(q * 3.2) * 0.05 };
    case 'kite': return { ...p, arx: -2.6, ar: 0.22, al: 0.6, rx: -0.12, rz: Math.sin(t * 0.9) * 0.06, y: Math.max(0, Math.sin(t * 2.2)) * 0.003 };
    case 'blow': { const k = smooth(0.1, 0.7, Math.sin(q * 1.6)); return { ...p, arx: -1.62, ar: -0.42, al: 0.45, rx: mix(-0.1, 0.09, k) }; }
    case 'write': return { ...p, sit: 1, arx: -0.95 + Math.sin(q * 6) * 0.06, ar: -0.3 + Math.sin(q * 2.1) * 0.12, alx: -0.85, al: -0.15, rx: 0.13 + sway * 0.02 };
    case 'toast': return { ...p, sit: 1, arx: -1.2 + Math.sin(q * 1.3) * 0.05, ar: -0.08 + Math.sin(q * 0.8) * 0.08, alx: -0.45, al: 0.1, rx: 0.05 + sway * 0.02 };
    case 'pat': { const k = Math.max(0, Math.sin(q * 3.1)); return { ...p, arx: -0.75 - k * 1.1, alx: -0.75 - k * 1.1, ar: 0.1, al: 0.1, rx: 0.22 - k * 0.2, y: k * 0.006 }; }
    case 'brush': return { ...p, arx: -1.92, ar: -0.3 + Math.sin(q * 15) * 0.09, al: 0.45, rx: -0.04, rz: Math.sin(q * 15) * 0.016 };
    case 'puppet': return { ...p, arx: -1.75 + Math.sin(q * 5.2) * 0.14, alx: -1.75 - Math.sin(q * 5.2) * 0.14, ar: -0.32, al: -0.32, rx: -0.06, rz: sway * 0.03 };
    case 'carry': return { ...p, arx: -1.35, ar: 0.32, rx: -0.05, rz: sway * 0.04 };
    case 'wave': return { ...p, ar: 2.5 + Math.sin(q * 11) * 0.35, rz: -0.06 };
  }
  return p;
};
// Comemoração: pula com os braços pra cima.
export const hurray = (t, still) => ({ ...REST, y: still ? 0 : Math.abs(Math.sin(t * 7)) * 0.075, al: 2.4 + Math.sin(t * 14) * 0.2, ar: 2.4 - Math.sin(t * 14) * 0.2, ry: still ? 0 : Math.sin(t * 3) * 0.3 });
// Passo a passo. spirit: de arrastado (0) a saltitante (1).
export const march = (phase, spirit) => { const s = Math.sin(phase); return { ...REST, y: Math.abs(Math.cos(phase)) * mix(0.005, 0.014, spirit), rz: s * 0.09, rx: mix(0.2, 0.05, spirit), arx: s * mix(0.3, 0.8, spirit), alx: -s * mix(0.3, 0.8, spirit) }; };
const GLAD = ['dance', 'cheer', 'wave', 'leap', 'strum', 'bow'], TOSSED = ['dados', 'gato', 'cachorro'];

// O boneco em cena. kinds: o que ele pode segurar. Quem chama põe root no lugar e diz a pose; daqui saem o corpo, a cara, o broto e os balões.
export const createActor = ({ mat, tone, kind, look = null, kinds = [], tools = HOLD, still }) => {
  let m = model(mat, tone, kind, look), hat = null, hatY = 0, lent = true, worn = look, yaw = 0, whirl = null, think = null;
  const root = group(m.body), zs = zed(), props = {}, pose = { ...REST };
  const thought = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); thought.visible = false; thought.center.set(0.36, 0);
  root.add(...zs, thought);
  for (const k of Object.keys(tools)) if (kinds.includes(k)) { props[k] = tools[k](mat); props[k].visible = false; m.body.add(props[k]); }
  const steam = props.caneca && createSteam(still); if (steam) props.caneca.add(steam.root);
  // O chapéu da época espera quando ele já tem um escolhido, e sai na frente do espelho.
  const putHat = () => { const on = !!hat && lent && !worn?.cabeca, lift = m.fitHat(on); if (on) { m.body.add(hat); hat.position.y = hatY + lift; } else hat?.removeFromParent(); };
  const show = (eyes, mouth, brows) => { for (const n in m.face) m.face[n].visible = n === eyes || n === mouth || (n === 'brows' && brows); };
  return {
    root, pose, props, get spinning() { return !!whirl; },
    say(icon, secs = 2.8) { think = { t: 0, secs }; thought.material.map = bubble(icon); thought.material.needsUpdate = true; },
    // A florzinha do broto, em coordenadas da cena.
    crown: out => m.tip.localToWorld(out.set(0, 0.024, 0)),
    quiet() { think = null; },
    wear(next) { hat = next; if (hat) hatY = hat.position.y; putHat(); },
    lend(on) { lent = on; putHat(); },
    dress(next) {
      const old = m; m = model(mat, tone, kind, next); worn = next;
      m.body.position.copy(old.body.position); m.body.rotation.copy(old.body.rotation);
      root.remove(old.body); root.add(m.body);
      for (const k in props) m.body.add(props[k]);
      putHat(); undress(old);
    },
    face() { yaw = 0; whirl = null; },
    turn(dx) { whirl = null; yaw = (((yaw + dx) % TAU) + TAU) % TAU; },
    // Uma voltinha pra mostrar o visual novo, terminando de frente.
    twirl() { if (still) yaw = 0; else if (!whirl) whirl = { t: 0, from: yaw > TAU - 0.4 ? yaw - TAU : yaw }; },
    stride(phase, wet = 0) { m.feet.forEach((f, i) => { const w = Math.sin(phase + i * Math.PI); f.position.z = 0.006 + w * 0.022 * (1 - wet); f.position.y = 0.0125 + Math.max(0, Math.cos(phase + i * Math.PI)) * 0.012; }); },
    rest(dt) { m.feet.forEach(f => { f.position.y = 0.0125; f.position.z = mix(f.position.z, 0.006 + pose.sit * 0.036, Math.min(1, dt * 8)); }); },
    // p: a pose pedida. act: o que ele faz agora. lift: quanto o corpo sobe (boia, colchão). calm: na frente do espelho ele não faz bico.
    play(dt, t, { p, q, sway, act, fresh, joy = 0, lift = 0, mute = false, calm = false }) {
      const low = fresh < 0.42, k = still ? 1 : Math.min(1, dt * 11);
      for (const n in pose) pose[n] += (p[n] - pose[n]) * k;
      const { body, arms: [left, right], face, tear } = m;
      if (steam && props.caneca.visible) steam.tick(t);
      body.position.y = pose.y + mix(-pose.sit * 0.004, 0.05, pose.lie) + lift;
      if (whirl) { whirl.t += dt / 0.75; yaw = mix(whirl.from, TAU, smooth(0, 1, whirl.t)); if (whirl.t >= 1) { whirl = null; yaw = 0; } }
      body.rotation.set(pose.rx, pose.ry + pose.lie * 0.15 + yaw, pose.rz + pose.lie * 1.42);
      // Amassa quando encosta no chão, estica no ar.
      const squash = still ? 0 : Math.min(0.09, pose.y * 1.5) - pose.sit * 0.05; body.scale.set(1 - squash * 0.5, 1 + squash + (still ? 0 : Math.sin(t * 2.1) * 0.008), 1 - squash * 0.5);
      left.rotation.set(pose.alx, 0, -pose.al); right.rotation.set(pose.arx, 0, pose.ar);
      for (const name in props) {
        const o = props[name]; o.visible = act.prop === o && !joy;
        if (!o.visible) continue;
        if (FRONT[name]) { const [y, z, rx] = FRONT[name]; o.position.set(0, y + (name === 'foto' ? sway * 0.003 : 0), z); o.rotation.set(rx, 0, 0); if (name === 'vassoura') { o.position.x = Math.sin(q * 3.2) * 0.018; o.rotation.z = Math.sin(q * 3.2) * 0.32; } if (o.pen) o.pen.position.set(-0.004 + Math.sin(q * 6) * 0.007, 0.003 - (q * 0.12 % 1) * 0.012, 0.005); }
        else { o.position.set(0, -0.05, 0.002).applyEuler(right.rotation).add(right.position); o.position.z += 0.012; o.rotation.set(0, 0, name === 'planta' ? 0.5 + sway * 0.1 : name === 'argola' ? 0.9 : name === 'lampiao' ? sway * 0.14 : 0); if (TOSSED.includes(name)) { const u = Math.max(0, Math.sin(q * 2.2)); o.position.y += u * 0.06; o.rotation.set(q * 5, q * 4, 0); } }
      }

      // Expressão
      const asleep = pose.lie > 0.5, glad = joy > 0 || GLAD.includes(act.name) || !!whirl;
      const blink = !still && t % 3.9 < 0.13;
      show(asleep || blink ? 'shut' : glad ? 'smile' : (act.name === 'sip' && pose.arx < -1.7) || (act.name === 'stretch' && pose.al > 1.9) ? 'shut' : 'open', asleep ? 'hum' : glad ? 'laugh' : low && !calm ? 'frown' : act.name === 'blow' || act.name === 'brush' || (fresh < 0.8 && act.name === 'peek') ? 'hum' : 'grin', !glad && fresh < 0.7 && !asleep);
      face.open.position.y = low && !glad ? -0.003 : 0;
      const drip = (t * 0.28) % 1; tear.visible = low && !glad && !still && drip < 0.62 && act.name === 'mope';
      if (tear.visible) { const u = drip / 0.62; tear.position.set(0.032, 0.1 - u * u * 0.05, 0.0635 + Math.sin(u * 2) * 0.007); tear.scale.setScalar(smooth(0, 0.2, u) * smooth(1, 0.8, u)); }

      // Broto
      const lively = joy > 0 ? 1 : smooth(0.1, 0.85, fresh);
      m.sprout.rotation.set(mix(0.75, 0, lively), 0, mix(1.15, 0.06, lively) + sway * mix(0.03, 0.1, lively) - pose.rz * 0.6);
      m.tip.rotation.z = mix(0.7, 0, lively); m.tip.scale.setScalar(mix(0.72, 1, lively)); m.blossom.scale.setScalar(Math.max(0.01, smooth(0.45, 0.85, lively)));
      zs.forEach((z, i) => { const u = (t * 0.3 + i / 3) % 1; z.position.set(-0.07 + u * 0.05 + Math.sin(u * 6) * 0.012, 0.13 + u * 0.15, 0.03); z.scale.setScalar(0.03 + u * 0.04); z.visible = asleep; z.material.opacity = Math.sin(u * Math.PI); });
      thought.visible = !!think && !mute && !asleep;
      if (think) {
        think.t += dt; const u = think.t / think.secs;
        const s = Math.min(smooth(0, 0.09, u) * (1 + Math.sin(clamp01(u / 0.16) * Math.PI) * 0.18), smooth(1, 0.93, u));
        thought.position.set(0.035, 0.225 + (still ? 0 : Math.sin(t * 2) * 0.004), 0.02); thought.scale.setScalar(Math.max(0.001, s * 0.115));
        if (u >= 1) think = null;
      }
    },
  };
};
