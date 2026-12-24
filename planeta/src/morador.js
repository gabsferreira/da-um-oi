// Quem mora no planeta: um bichinho com um broto na cabeça. Ele tem humor, rotina e usa as coisas que a pessoa gosta.
// O broto conta como ele está: florido quando feliz, caído quando triste.
import * as THREE from 'three';
import Gostos from '../../src/gostos.js';
import Visual from '../../src/visual.js';
import { clamp01, mix, smooth } from './receita.js';
import { ball, box, cyl, group, join, part, solid } from './pecas.js';
import { bean, outfit, shade, spot } from './roupas.js';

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
const HOLD = {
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
const USE = {
  disco: 'dance', pandeiro: 'dance', danca: 'dance', caneca: 'sip', doce: 'sip', boteco: 'sip', comida: 'sip', praia: 'sip', claquete: 'sip', vaso: 'craft', arte: 'craft', costura: 'craft', dados: 'toss', gato: 'toss', cachorro: 'toss', barraca: 'sit',
  chegada: 'cheer', bola: 'cheer', bike: 'cheer', planta: 'water', livro: 'read', videogame: 'play', computador: 'type', violao: 'strum', foto: 'play', treino: 'lift', estrelas: 'gaze', viagem: 'gaze', pesca: 'fish', carro: 'wave', teatro: 'bow', soneca: 'sleep', presente: 'admire', placa: 'wave',
};
// O que se segura com as duas mãos, na frente do corpo.
const FRONT = { livro: [0.066, 0.092, -0.5], videogame: [0.062, 0.088, -0.35], violao: [0.052, 0.085, 0], foto: [0.1, 0.083, 0] };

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

// things: objetos do planeta com { dir, kind }. obstacles: [dir, raio]. near(x, z): ponto no quintal.
export const createDweller = ({ mat, tone, look = null, things, obstacles, height, near, mailbox, rnd, still }) => {
  const kindOf = things[0]?.info.kind;
  let m = model(mat, tone, kindOf, look), hat = null, hatY = 0, posing = false, yaw = 0, whirl = null, worn = look;
  let hush = false;
  const root = group(m.body), zs = zed();
  const thought = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); thought.visible = false; thought.center.set(0.36, 0);
  const float = solid(mat, part(new THREE.TorusGeometry(0.075, 0.022, 10, 28), '#ff8fa3', [0, 0.02, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].map(i => part(new THREE.TorusGeometry(0.075, 0.0226, 10, 8, 0.5), '#ffffff', [0, 0.02, 0], [Math.PI / 2, 0, i * Math.PI / 2]))); float.visible = false;
  root.add(...zs, thought, float);
  const props = {};
  for (const kind of Object.keys(HOLD)) if (things.some(o => o.info.kind === kind)) { props[kind] = HOLD[kind](mat); props[kind].visible = false; m.body.add(props[kind]); }

  const SIZE = 1.62;
  root.scale.setScalar(SIZE);
  const dir = near(-0.2, 0.2), ahead = V(0, 0, 1), go = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), basis = new THREE.Matrix4();
  let act = { name: 'idle', t: 0, dur: 2 }, queue = [], joy = 0, wasLow = false, think = null, phase = 0, wet = 0, talk = 0, floor = 0;
  const pose = { y: 0, rx: 0, ry: 0, rz: 0, al: 0.3, ar: 0.3, alx: 0, arx: 0, sit: 0, lie: 0 }, REST = { ...pose };
  const tangent = v => v.addScaledVector(dir, -v.dot(dir)).normalize();
  const say = (icon, secs = 2.8) => { think = { t: 0, secs }; thought.material.map = bubble(icon); thought.material.needsUpdate = true; };
  const night = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
  const using = (o, dur) => { const { kind } = o.info, name = USE[kind] || 'admire'; return { name, kind, cam: true, prop: props[kind], thing: o, dur, icon: kind }; };
  const start = next => { act = { t: 0, dur: 4, ...next }; if (act.icon) say(act.icon); act.begin?.(); };
  const walk = (to, then) => { queue = [then].flat().filter(Boolean); start({ name: 'walk', to, dur: 22 }); };
  // Prefere o que está do lado que a pessoa está vendo.
  const seen = (list, at, eye) => { const front = list.filter(o => at(o).dot(eye) > 0.1), from = front.length && rnd() < 0.85 ? front : list; return from[Math.floor(rnd() * from.length)]; };
  const yard = [[-0.2, 0.2], [0.2, 0.28], [0.0, 0.25], [-0.32, 0.1], [0.36, 0.06], [-0.1, 0.34]].map(([x, z]) => near(x, z));

  const choose = ({ fresh, eye, party }) => {
    if (posing && !queue.length) { start({ name: 'idle', cam: true, dur: 9e9 }); return; }
    if (queue.length) { start(queue.shift()); return; }
    if (still) { start({ name: fresh < 0.42 ? 'mope' : 'idle', cam: true, dur: 9e9 }); return; }
    const dice = rnd();
    if (fresh < 0.42) {
      if (dice < 0.7) walk(near(0.12, 0.26), { name: 'mope', cam: true, dur: 13 + rnd() * 6, icon: rnd() < 0.5 ? 'saudade' : 'chuva' });
      else walk(near(0.3, 0.1), { name: 'peek', look: mailbox, dur: 5, icon: 'carta' });
      return;
    }
    if (party && dice < 0.6) { walk(near(-0.12, 0.33), { name: 'dance', cam: true, dur: 9, icon: 'festa' }); return; }
    if (night() && dice < 0.85) { walk(near(-0.28, 0.16), { name: 'sleep', cam: true, dur: 40 }); return; }
    if (fresh < 0.8 && dice < 0.5) { walk(near(0.3, 0.12), [{ name: 'peek', look: mailbox, dur: 4.5, icon: 'carta' }, { name: 'sit', cam: true, dur: 6, icon: 'saudade' }]); return; }
    if (things.length && dice < 0.74) {
      const o = seen(things, q => q.info.dir, eye);
      walk(o.stand, using(o, 9 + rnd() * 5));
      return;
    }
    if (dice < 0.86) { start({ name: 'wave', cam: true, dur: 3.4, icon: 'oi' }); return; }
    walk(seen(yard, q => q, eye), { name: rnd() < 0.5 ? 'sit' : 'idle', cam: true, dur: 5, icon: rnd() < 0.4 ? 'flor' : null });
  };

  // Anda pela superfície e contorna o que estiver no caminho.
  const stepWalk = (dt, speed) => {
    const left = Math.acos(clamp01(dir.dot(act.to)));
    if (left < 0.025) return true;
    tangent(go.copy(act.to));
    for (const [at, r] of obstacles) {
      const d = Math.acos(Math.max(-1, Math.min(1, dir.dot(at)))), reach = r + 0.05;
      if (d > reach || act.to.dot(at) > Math.cos(r)) continue;
      tangent(a.copy(at)); const into = go.dot(a);
      if (into <= 0) { if (d < r) go.addScaledVector(a, -0.6); continue; }
      b.crossVectors(dir, a); if (b.dot(go) < 0) b.negate();
      const k = smooth(reach, r, d);
      go.addScaledVector(a, -into * k * 1.25).addScaledVector(b, k * 0.9);
    }
    tangent(go);
    ahead.lerp(go, Math.min(1, dt * 7)); tangent(ahead);
    dir.addScaledVector(ahead, Math.min(speed * dt, left)).normalize();
    return false;
  };

  // O chapéu da época espera quando ele já tem um escolhido, e sai na frente do espelho.
  const putHat = () => { const on = !!hat && posing !== true && !worn?.cabeca, lift = m.fitHat(on); if (on) { m.body.add(hat); hat.position.y = hatY + lift; } else hat?.removeFromParent(); };
  const show = (eyes, mouth, brows) => { for (const n in m.face) m.face[n].visible = n === eyes || n === mouth || (n === 'brows' && brows); };

  const update = (dt, t, ctx) => {
    const { fresh } = ctx, low = fresh < 0.42, spirit = smooth(0.1, 0.85, fresh);
    if (low !== wasLow) { wasLow = low; if (!joy) { queue = []; act.t = 1e9; } }
    act.t += dt; talk = Math.max(0, talk - dt);
    let p = { ...REST };
    if (act.name === 'leap') {
      // Pulo de um canto a outro do planeta, por cima de tudo.
      const u = smooth(0, 1, act.t / act.dur);
      a.copy(act.from).applyAxisAngle(act.axis, act.angle * u); dir.copy(a).normalize();
      ahead.crossVectors(act.axis, dir).normalize();
      p = { ...p, y: Math.sin(clamp01(act.t / act.dur) * Math.PI) * act.high, al: 1.9, ar: 1.9, rx: 0.25 * Math.cos(clamp01(act.t / act.dur) * Math.PI) };
    } else if (act.name === 'walk') {
      const speed = mix(0.085, 0.2, spirit) * (wet > 0.5 ? 0.6 : 1);
      if (stepWalk(dt, speed)) act.t = 1e9;
      phase += dt * mix(6.5, 11, spirit);
      const s = Math.sin(phase);
      p = { ...p, y: Math.abs(Math.cos(phase)) * mix(0.005, 0.014, spirit), rz: s * 0.09, rx: mix(0.2, 0.05, spirit), arx: s * mix(0.3, 0.8, spirit), alx: -s * mix(0.3, 0.8, spirit) };
      m.feet.forEach((f, i) => { const w = Math.sin(phase + i * Math.PI); f.position.z = 0.006 + w * 0.022 * (1 - wet); f.position.y = 0.0125 + Math.max(0, Math.cos(phase + i * Math.PI)) * 0.012; });
    } else {
      m.feet.forEach(f => { f.position.y = 0.0125; f.position.z = mix(f.position.z, 0.006 + pose.sit * 0.036, Math.min(1, dt * 8)); });
      if (act.look || act.cam) { tangent(a.copy(act.look && !talk ? act.look : ctx.eye)); ahead.lerp(a, still ? 1 : Math.min(1, dt * 5)); tangent(ahead); }
    }
    // Parado de propósito: a pose vale pelo gesto, sem ficar mexendo.
    const q = still && act.held ? act.held : act.t, sway = still ? 0 : Math.sin(t * 1.6);
    switch (act.name) {
      case 'idle': p.rz = sway * 0.03; break;
      case 'dance': p = { ...p, y: Math.abs(Math.sin(q * 5.2)) * 0.026, rz: Math.sin(q * 5.2) * 0.2, ry: Math.sin(q * 2.6) * 0.45, al: 1.5 + Math.sin(q * 5.2) * 1.1, ar: 1.5 - Math.sin(q * 5.2) * 1.1 }; break;
      case 'sip': { const k = smooth(0.35, 0.75, Math.sin(q * 1.25)); p = { ...p, sit: 1, arx: mix(-0.95, -2.0, k), ar: mix(0.1, -0.32, k), rx: -k * 0.12 }; break; }
      case 'read': p = { ...p, sit: 1, arx: -1.05, alx: -1.05, ar: -0.35, al: -0.35, rx: 0.1 + sway * 0.02 }; break;
      case 'toss': { const k = Math.max(0, Math.sin(q * 2.2)); p = { ...p, sit: 1, arx: -1.0 - k * 1.1, ar: 0.05, rx: -k * 0.08 }; break; }
      case 'water': p = { ...p, arx: -1.25 + Math.sin(q * 2) * 0.08, ar: 0.35, rx: 0.12, rz: -0.06 }; break;
      case 'cheer': p = { ...p, y: Math.max(0, Math.sin(q * 6.5)) * 0.045, al: 2.4 + Math.sin(q * 13) * 0.2, ar: 2.4 - Math.sin(q * 13) * 0.2 }; break;
      case 'admire': { const k = smooth(0.2, 0.8, Math.sin(q * 1.4)); p = { ...p, y: k * 0.008, rx: 0.12 * k, al: 0.3 + k * 0.4, ar: 0.3 + k * 0.4, rz: sway * 0.05 }; break; }
      case 'craft': p = { ...p, sit: 1, arx: -1.15 + Math.sin(q * 4) * 0.22, ar: -0.15 + Math.cos(q * 4) * 0.2, alx: -0.95, al: -0.2, rx: 0.1 }; break;
      case 'play': p = { ...p, sit: 1, arx: -1.1, alx: -1.1, ar: -0.4, al: -0.4, rz: Math.sin(q * 2.4) * 0.09, rx: 0.05 }; break;
      case 'type': p = { ...p, sit: 1, arx: -1.15 + Math.sin(q * 15) * 0.13, alx: -1.15 - Math.sin(q * 15) * 0.13, ar: -0.15, al: -0.15, rx: 0.06 + sway * 0.02 }; break;
      case 'strum': p = { ...p, arx: -0.95 + Math.sin(q * 9) * 0.2, ar: -0.45, alx: -1.05, al: 0.35, rz: Math.sin(q * 3) * 0.1, y: Math.abs(Math.sin(q * 3)) * 0.008 }; break;
      case 'lift': { const k = smooth(-0.4, 0.6, Math.sin(q * 2.2)); p = { ...p, arx: -0.3 - k * 0.2, ar: mix(0.7, 2.7, k), al: mix(0.7, 2.7, k), rx: -k * 0.05, y: k * 0.006 }; break; }
      case 'gaze': p = { ...p, rx: -0.3 + sway * 0.02, al: 0.5, ar: 2.1 + Math.sin(q * 1.2) * 0.12, arx: -0.4 }; break;
      case 'fish': p = { ...p, sit: 1, arx: -1.2 - Math.max(0, Math.sin(q * 1.1) - 0.8) * 2.2, ar: 0.05, rx: -0.05 }; break;
      case 'bow': { const k = smooth(0.1, 0.8, Math.sin(q * 1.5)); p = { ...p, rx: k * 0.6, al: mix(1.7, 0.6, k), ar: mix(1.7, 0.2, k), arx: -k * 1.1 }; break; }
      case 'peek': { const k = smooth(0, 0.6, Math.sin(q * 1.5)); p = { ...p, y: k * 0.012, rx: 0.2 * k, arx: -0.8 * k, alx: -0.8 * k }; break; }
      case 'sit': p = { ...p, sit: 1, rx: -0.12, rz: sway * 0.03 }; break;
      case 'mope': p = { ...p, sit: 1, rx: 0.2 + sway * 0.025, al: 0.1, ar: 0.1, arx: -0.35, alx: -0.35 }; break;
      case 'sleep': p = { ...p, lie: 1, y: Math.sin(t * 1.2) * 0.001 }; break;
      case 'wave': p = { ...p, ar: 2.5 + Math.sin(q * 11) * 0.35, rz: -0.06 }; break;
    }
    if (joy > 0) {
      joy = Math.max(0, joy - dt);
      const up = Math.abs(Math.sin(t * 7));
      p = { ...REST, y: still ? 0 : up * 0.075, al: 2.4 + Math.sin(t * 14) * 0.2, ar: 2.4 - Math.sin(t * 14) * 0.2, ry: still ? 0 : Math.sin(t * 3) * 0.3 };
      if (!joy) { queue = []; start(posing ? { name: 'idle', cam: true, dur: 9e9 } : { name: 'dance', cam: true, dur: 6, icon: 'oi' }); if (still) act = { name: 'idle', cam: true, t: 0, dur: 9e9 }; }
    } else if (act.t > act.dur) { if (act.prop) act.prop.visible = false; choose(ctx); }

    const k = still ? 1 : Math.min(1, dt * 11);
    for (const n in pose) pose[n] += (p[n] - pose[n]) * k;
    const { body, arms: [left, right], face, tear } = m;
    // Água no caminho: vai de boia.
    const h = height(dir); wet += ((h < 0.004 && act.name !== 'leap' ? 1 : 0) - wet) * Math.min(1, dt * 8);
    float.visible = wet > 0.05; float.scale.setScalar(Math.max(0.01, wet));
    body.position.y = pose.y + mix(-pose.sit * 0.004, 0.05, pose.lie) + wet * (0.012 + sway * 0.004);
    if (whirl) { whirl.t += dt / 0.75; yaw = mix(whirl.from, TAU, smooth(0, 1, whirl.t)); if (whirl.t >= 1) { whirl = null; yaw = 0; } }
    body.rotation.set(pose.rx, pose.ry + pose.lie * 0.15 + yaw, pose.rz + pose.lie * 1.42);
    // Amassa quando encosta no chão, estica no ar.
    const squash = still ? 0 : Math.min(0.09, pose.y * 1.5) - pose.sit * 0.05; body.scale.set(1 - squash * 0.5, 1 + squash + (still ? 0 : Math.sin(t * 2.1) * 0.008), 1 - squash * 0.5);
    left.rotation.set(pose.alx, 0, -pose.al); right.rotation.set(pose.arx, 0, pose.ar);
    for (const kind in props) {
      const o = props[kind]; o.visible = act.prop === o && !joy;
      if (!o.visible) continue;
      if (FRONT[kind]) { const [y, z, rx] = FRONT[kind]; o.position.set(0, y + (kind === 'foto' ? sway * 0.003 : 0), z); o.rotation.set(rx, 0, 0); }
      else { o.position.set(0, -0.05, 0.002).applyEuler(right.rotation).add(right.position); o.position.z += 0.012; o.rotation.set(0, 0, kind === 'planta' ? 0.5 + sway * 0.1 : 0); if (kind === 'dados' || kind === 'gato' || kind === 'cachorro') { const u = Math.max(0, Math.sin(q * 2.2)); o.position.y += u * 0.06; o.rotation.set(q * 5, q * 4, 0); } }
    }
    // Palco e tapume contam desde a beirada; banco, só na hora de sentar.
    const here = act.thing || things.find(o => o.lift && o.lift < 0.04 && o.info.dir.dot(dir) > 0.968), up = here && (act.name !== 'walk' || here.lift < 0.04) ? here.lift : 0;
    floor += (up - floor) * (still ? 1 : Math.min(1, dt * 9));
    root.position.copy(dir).multiplyScalar(1 + Math.max(0, h) - 0.003 + floor);
    a.crossVectors(dir, ahead).normalize(); root.quaternion.setFromRotationMatrix(basis.makeBasis(a, dir, b.crossVectors(a, dir)));

    // Expressão
    const asleep = pose.lie > 0.5, glad = joy > 0 || act.name === 'dance' || act.name === 'cheer' || act.name === 'wave' || act.name === 'leap' || act.name === 'strum' || act.name === 'bow' || !!whirl;
    const blink = !still && t % 3.9 < 0.13;
    show(asleep || blink ? 'shut' : glad ? 'smile' : act.name === 'sip' && pose.arx < -1.7 ? 'shut' : 'open', asleep ? 'hum' : glad ? 'laugh' : low && !posing ? 'frown' : fresh < 0.8 && act.name === 'peek' ? 'hum' : 'grin', !glad && fresh < 0.7 && !asleep);
    face.open.position.y = low && !glad ? -0.003 : 0;
    const drip = (t * 0.28) % 1; tear.visible = low && !glad && !still && drip < 0.62 && act.name === 'mope';
    if (tear.visible) { const u = drip / 0.62; tear.position.set(0.032, 0.1 - u * u * 0.05, 0.0635 + Math.sin(u * 2) * 0.007); tear.scale.setScalar(smooth(0, 0.2, u) * smooth(1, 0.8, u)); }

    // Broto
    const lively = joy > 0 ? 1 : spirit;
    m.sprout.rotation.set(mix(0.75, 0, lively), 0, mix(1.15, 0.06, lively) + sway * mix(0.03, 0.1, lively) - pose.rz * 0.6);
    m.tip.rotation.z = mix(0.7, 0, lively); m.tip.scale.setScalar(mix(0.72, 1, lively)); m.blossom.scale.setScalar(Math.max(0.01, smooth(0.45, 0.85, lively)));
    zs.forEach((z, i) => { const u = (t * 0.3 + i / 3) % 1; z.position.set(-0.07 + u * 0.05 + Math.sin(u * 6) * 0.012, 0.13 + u * 0.15, 0.03); z.scale.setScalar(0.03 + u * 0.04); z.visible = asleep; z.material.opacity = Math.sin(u * Math.PI); });
    thought.visible = !!think && !talk && !asleep && !hush;
    if (think) {
      think.t += dt; const u = think.t / think.secs;
      const s = Math.min(smooth(0, 0.09, u) * (1 + Math.sin(clamp01(u / 0.16) * Math.PI) * 0.18), smooth(1, 0.93, u));
      thought.position.set(0.035, 0.225 + (still ? 0 : Math.sin(t * 2) * 0.004), 0.02); thought.scale.setScalar(Math.max(0.001, s * 0.115));
      if (u >= 1) think = null;
    }
    return { using: act.thing && act.t < act.dur ? act : null };
  };
  return {
    root, dir, ahead, update,
    get asleep() { return pose.lie > 0.5; }, set hush(on) { hush = on; },
    // Chapéu da época, emprestado por cima do que ele já usa. null devolve.
    wear(next) { hat = next; if (hat) hatY = hat.position.y; putHat(); },
    // Troca de roupa sem refazer o planeta.
    dress(next) {
      const old = m; m = model(mat, tone, kindOf, next); worn = next;
      m.body.position.copy(old.body.position); m.body.rotation.copy(old.body.rotation);
      root.remove(old.body); root.add(m.body);
      for (const kind in props) m.body.add(props[kind]);
      putHat(); undress(old);
    },
    // No espelho ele fica parado, de frente, até a pessoa terminar de escolher.
    // on: true no espelho, 'postal' no estúdio (o chapéu da época fica). then: o que ele faz quando chega lá.
    pose(on, at, then = { name: 'idle', cam: true, dur: 9e9 }) {
      if (posing === on) return;
      posing = on; yaw = 0; whirl = null; joy = 0; think = null; queue = []; putHat();
      if (act.prop) act.prop.visible = false;
      if (on) this.hop(at, then); else start({ name: 'idle', cam: true, dur: 1.5 });
    },
    // Troca a pose sem sair do lugar.
    act(then) { queue = []; joy = 0; start(then); },
    turn(dx) { whirl = null; yaw = (((yaw + dx) % TAU) + TAU) % TAU; },
    // Uma voltinha pra mostrar o visual novo, terminando de frente.
    twirl() { if (still) yaw = 0; else if (!whirl) whirl = { t: 0, from: yaw > TAU - 0.4 ? yaw - TAU : yaw }; },
    cheer(secs = 3.6) { joy = secs; queue = []; think = null; if (act.prop) act.prop.visible = false; act = { name: 'idle', cam: true, t: 0, dur: 9 }; },
    // Alguém tocou nele: para, olha e responde.
    meet(secs = 5) {
      const was = act.name === 'walk' ? queue[0]?.kind : act.kind, asleep = act.name === 'sleep' && act.t < act.dur;
      talk = secs; think = null;
      if (act.name === 'walk' || act.name === 'idle') { queue = []; start({ name: wasLow ? 'mope' : 'wave', cam: true, dur: secs }); }
      else act.dur = Math.max(act.dur, act.t + secs);
      return { kind: was || null, asleep, low: wasLow };
    },
    // Pediram pra ver um cantinho: ele pula até lá e mostra como usa.
    visit(o) {
      if (act.prop) act.prop.visible = false;
      joy = 0; think = null;
      this.hop(o.stand, wasLow ? { name: 'mope', cam: true, thing: o, dur: 12 } : { ...using(o, 12), icon: null });
    },
    hop(to, then) {
      const far = Math.acos(Math.max(-1, Math.min(1, dir.dot(to))));
      queue = [then];
      if (still || far < 0.05) { dir.copy(to); queue = []; start(then); return; }
      const axis = V(0, 0, 0).crossVectors(dir, to); if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0).cross(dir); axis.normalize();
      start({ name: 'leap', from: dir.clone(), axis, angle: far, high: 0.05 + far * 0.13, dur: 0.55 + far * 0.35 });
    },
    place(at) { dir.copy(at); act = { name: 'idle', cam: true, t: 0, dur: 1.5 }; queue = []; },
  };
};
