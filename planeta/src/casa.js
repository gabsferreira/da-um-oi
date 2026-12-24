// Dentro de casa: um quarto aberto na frente, como casinha de boneca, flutuando num pedacinho de chão.
// Na parede moram as lembranças; na estante, o que ele gosta e o que ganhou. Quando a saudade aperta o quarto se apaga, e um oi arruma tudo.
import * as THREE from 'three';
import { clamp01, mix, random, smooth } from './receita.js';
import * as P from './pecas.js';
import { ball, box, cyl, group, join, paint, part, solid } from './pecas.js';
import { REST, USE, createActor, gesture, hurray, march } from './ator.js';
import { PETS, heartShape, petBody } from './amizade.js';
import { YARD, present, wreath } from './enfeites.js';
import { bulbs, flags, rope } from './cantinhos.js';
import { TOOLS, trinket } from './miudezas.js';
import { TOOLS as ERRANDS } from './afazeres.js';
import { ROOM, chore } from './rotina.js';
import { createShadows } from './serao.js';
import { shade } from './roupas.js';
import { WOODS, floor, inkOf, lamp as lampOf, palette, paper, rug, seat, speckle } from './decoracao.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, H = Math.PI / 2, DARK = '#2a1c2e', CREAM = '#fff6e6', WOOD = '#b98352';
// Brilho que soma luz sem mexer na transparência da tela.
const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, EUL = new THREE.Euler();
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i)), both = f => [-1, 1].flatMap(f);
const FOV = 26, TALL = 0.74, YAW = 0.42, CENTER = V(0, 0.3, 0), WINDOW = { x: 0.2, y: 0.36, w: 0.25, h: 0.27 };
const back = t => { const u = clamp01(t) - 1; return Math.max(1e-3, 1 + 2.9 * u ** 3 + 1.9 * u ** 2); };

// ---------- paredes e chão ----------
const arch = (path, x, y, w, h) => { path.moveTo(x - w / 2, y); path.lineTo(x + w / 2, y); path.lineTo(x + w / 2, y + h - w / 2); path.absarc(x, y + h - w / 2, w / 2, 0, Math.PI, false); path.lineTo(x - w / 2, y); return path; };
const room = (wall, kind) => {
  const ink = inkOf(wall), trim = '#fffaf2';
  const shape = new THREE.Shape([[-0.535, 0], [0.5, 0], [0.5, TALL], [-0.535, TALL]].map(p => new THREE.Vector2(...p)));
  shape.holes.push(arch(new THREE.Path(), WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h));
  const left = paper(kind, ink).map(g => g.applyMatrix4(new THREE.Matrix4().makeRotationY(H).setPosition(-0.4985, 0, 0)));
  const { x, y, w, h } = WINDOW, top = y + h - w / 2;
  return [
    part(new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, curveSegments: 20 }), wall, [0, 0, -0.535]),
    part(box(0.035, TALL, 1, 0.004), wall, [-0.5175, TALL / 2, 0]),
    ...paper(kind, ink, WINDOW).map(g => g.translate(0, 0, -0.4985)), ...left,
    // Remate de cima e rodapé
    part(box(1.056, 0.026, 0.056, 0.011), trim, [-0.012, TALL + 0.004, -0.517]), part(box(0.056, 0.026, 1.05, 0.011), trim, [-0.517, TALL + 0.004, -0.012]),
    part(box(1, 0.05, 0.014, 0.005), trim, [0, 0.025, -0.494]), part(box(0.014, 0.05, 1, 0.005), trim, [-0.494, 0.025, 0]),
    // Janela
    part(new THREE.TorusGeometry(w / 2 + 0.006, 0.0125, 8, 26, Math.PI), trim, [x, top, -0.505]), ...both(s => [part(box(0.025, top - y + 0.01, 0.04, 0.008), trim, [x + s * (w / 2 + 0.006), (top + y) / 2, -0.505])]),
    part(box(w + 0.07, 0.02, 0.075, 0.007), trim, [x, y - 0.004, -0.488]), part(box(0.011, h, 0.014, 0.004), trim, [x, y + h / 2, -0.516]), part(box(w, 0.011, 0.014, 0.004), trim, [x, y + 0.1, -0.516]),
  ];
};
const curtains = c => { const { x, y, w, h } = WINDOW; return [part(cyl(0.0052, 0.0052, w + 0.16, 10), '#ffc83d', [x, y + h + 0.045, -0.468], [0, 0, H]), ...both(s => [part(ball(0.0105, 10, 8), '#ffc83d', [x + s * (w / 2 + 0.085), y + h + 0.045, -0.468]), ...list(3, i => part(new THREE.CapsuleGeometry(0.0155, h + 0.01, 5, 10), i % 2 ? c : shade(c, '#ffffff', 0.28), [x + s * (w / 2 + 0.012 + i * 0.0235), y + h / 2 + 0.025, -0.468], [0, 0, s * 0.03 * (2 - i)], [1, 1, 0.75]))])]; };
// O pedacinho de mundo embaixo do quarto.
const ground = () => {
  const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 56);
  return [part(lathe([[0.735, -0.078], [0.752, -0.058], [0.745, -0.036], [0.7, -0.024], [0, -0.022]]), '#6cc071'), part(lathe([[0, -0.36], [0.12, -0.345], [0.3, -0.27], [0.5, -0.18], [0.66, -0.11], [0.735, -0.078]]), '#b57a5b'), ...list(9, i => { const a = i * 2.4, r = 0.2 + (i % 4) * 0.12; return part(new THREE.IcosahedronGeometry(0.045 + (i % 3) * 0.018, 1), i % 2 ? '#a56c50' : '#c48b6b', [Math.cos(a) * r, -0.3 + r * 0.32, Math.sin(a) * r], [i, i * 2, 0], [1, 0.75, 1]); })];
};

// ---------- móveis ----------
const bed = (c, pillow) => [
  part(box(0.44, 0.05, 0.25, 0.014), WOOD, [0, 0.055, 0]), ...both(s => both(z => [part(cyl(0.012, 0.009, 0.034, 10), '#a06c40', [s * 0.2, 0.017, z * 0.1])])),
  part(box(0.026, 0.19, 0.262, 0.012), WOOD, [-0.221, 0.115, 0]), part(box(0.026, 0.11, 0.262, 0.012), WOOD, [0.221, 0.08, 0]),
  part(box(0.415, 0.05, 0.238, 0.02), '#ffffff', [0, 0.098, 0]), part(ball(1, 20, 14), pillow, [-0.153, 0.134, 0], [0, 0, 0.14], [0.05, 0.024, 0.088]),
  part(box(0.292, 0.042, 0.254, 0.02), c, [0.066, 0.109, 0]), part(box(0.05, 0.047, 0.258, 0.02), shade(c, '#ffffff', 0.5), [-0.068, 0.111, 0]),
  ...list(3, i => list(2, j => part(heartShape(0.0095), shade(c, '#ffffff', 0.55), [0.01 + i * 0.075, 0.129, -0.055 + j * 0.11], [-H, 0, 0])))].flat(2);
// O cobertor com alguém embaixo: aberto do lado do travesseiro, caindo no pé da cama.
const tucked = (c, cuff) => {
  const g = new THREE.SphereGeometry(1, 34, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(y, z) || 1, e = x < 0 ? 9 : 2.4, k = (1 - Math.min(1, Math.abs(x)) ** e) ** (1 / e) / r * (x > 0 ? 1 - x * 0.22 : 1); p.setXYZ(i, x, Math.max(-0.12, y * k), z * k); }
  g.computeVertexNormals();
  return [part(g, c, [0, 0, 0], [0, 0, 0], [0.15, 0.168, 0.132]), part(new THREE.TorusGeometry(1, 0.13, 10, 34, Math.PI), cuff, [-0.128, -0.004, 0], [0, H, 0], [0.128, 0.163, 0.128])];
};
const shelf = () => [0.355, 0.525].flatMap(y => [part(box(0.37, 0.016, 0.088, 0.006), WOOD, [0, y, 0]), ...both(s => [part(box(0.012, 0.045, 0.06, 0.004), '#a06c40', [s * 0.14, y - 0.026, -0.012])])]);
const table = () => [part(cyl(0.088, 0.088, 0.014, 32), WOOD, [0, 0.127, 0]), part(cyl(0.011, 0.013, 0.12, 12), '#a06c40', [0, 0.062, 0]), part(cyl(0.046, 0.052, 0.012, 22), '#a06c40', [0, 0.006, 0])];
const vase = c => [part(ball(0.027, 18, 12), c, [0, 0.024, 0], [0, 0, 0], [1, 0.95, 1]), part(cyl(0.017, 0.02, 0.026, 18), c, [0, 0.052, 0]), part(new THREE.TorusGeometry(0.0172, 0.0034, 8, 20), '#ffffff', [0, 0.064, 0], [H, 0, 0])];
const basket = () => [part(cyl(0.08, 0.064, 0.036, 26), '#c98f4e', [0, 0.018, 0]), part(new THREE.TorusGeometry(0.079, 0.0115, 8, 28), '#b0713f', [0, 0.037, 0], [H, 0, 0]), part(cyl(0.071, 0.071, 0.01, 24), '#ffe3ea', [0, 0.036, 0])];
const plant = () => [part(cyl(0.05, 0.037, 0.07, 22), '#e98a6a', [0, 0.035, 0]), part(new THREE.TorusGeometry(0.05, 0.0075, 8, 24), '#f3a184', [0, 0.069, 0], [H, 0, 0]), part(cyl(0.045, 0.045, 0.004, 20), '#6b4634', [0, 0.068, 0])];
const mirror = () => [part(new THREE.TorusGeometry(0.075, 0.0115, 10, 34), '#ffc83d', [0, 0.185, 0], [0, 0, 0], [0.82, 1.3, 1]), ...both(s => [part(cyl(0.0062, 0.0072, 0.2, 8), '#a06c40', [s * 0.066, 0.1, -0.006], [0, 0, s * 0.05])]), part(cyl(0.0052, 0.0062, 0.2, 8), '#a06c40', [0, 0.095, -0.05], [0.42, 0, 0]), part(ball(0.0105, 10, 8), '#ff8fa3', [0, 0.292, 0.004])];

// ---------- quadros ----------
// Até seis, da lembrança mais nova pra mais antiga. Uma moldura vazia espera a próxima.
export const FRAMES = 6;
const DYES = [['#ffd1dc', '#ff9db4'], ['#cfe4ff', '#8fb3ec'], ['#fff0b8', '#ffc83d'], ['#d9f2df', '#7fcf9c'], ['#e6dcff', '#a78bf0'], ['#ffe1cb', '#ff9a5c']];
const picture = (f, i) => {
  const c = Object.assign(document.createElement('canvas'), { width: 192, height: 224 }), x = c.getContext('2d'), emoji = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif', words = 'Fredoka, ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 192, 224); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (f) {
    const [a, b] = DYES[i % 6], g = x.createLinearGradient(0, 14, 0, 170); g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.roundRect(14, 14, 164, 158, 10); x.fill();
    x.font = `92px ${emoji}`; x.fillText(f.icon, 96, 98);
    x.fillStyle = '#5a3f63'; x.font = `600 30px ${words}`; x.fillText(f.when, 96, 200, 168);
  } else {
    x.strokeStyle = '#d5c3d8'; x.lineWidth = 7; x.lineCap = 'round'; x.setLineDash([2, 17]); x.beginPath(); x.roundRect(22, 22, 148, 142, 16); x.stroke();
    x.fillStyle = '#c9a9cf'; x.font = `600 90px ${words}`; x.fillText('+', 96, 94); x.font = `600 25px ${words}`; x.fillText('a próxima', 96, 198);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};
const matText = () => { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), x = c.getContext('2d'); x.font = '700 92px Fredoka, ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff6e6'; x.fillText('oi!', 128, 66); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------- quem mora lá ----------
// Lugares do quarto: door é onde ele pisa pra chegar; seat, quando sobe em alguma coisa. turn: pra onde olha (0 é pra frente da casa).
const PLACES = {
  tapete: { door: [0.04, 0.13] }, estante: { door: [-0.12, -0.13], turn: 0.5 }, mesa: { door: [0.14, 0.15] }, frente: { door: [0.13, 0.34] }, janela: { door: [0.05, -0.12], turn: 0.4 },
  beirada: { door: [0.13, -0.17], turn: 1.75 }, parede: { door: [-0.1, 0.22], turn: -0.85 }, sombra: { door: [-0.02, 0.3], turn: -0.85 },
  sofa: { door: [-0.24, 0.1], seat: [-0.368, 0.113, 0.1], turn: 1.0 }, cama: { door: [0.18, -0.13], seat: [0.345, 0.086, -0.355], turn: 0 },
};
const SEATED = ['sip', 'read', 'toss', 'craft', 'play', 'type', 'sit', 'mope'], HOUSE_USE = { ...USE, pesca: 'gaze', barraca: 'sit', bola: 'cheer' };
// Dois não cabem no mesmo canto: quem visita procura outro.
const spotOf = name => { const { door, seat } = PLACES[name]; return seat ? [seat[0], seat[2]] : door; };
// E não fica entre a câmera e o dono da casa: ela olha do canto da frente, na diagonal.
const hides = (k, taken) => { const [x, z] = spotOf(k), [a, b] = spotOf(taken), dx = x - a, dz = z - b; return dx + dz > 0.06 && Math.abs(dx - dz) < 0.24; };
const beside = (k, taken) => { const [x, z] = spotOf(k), [a, b] = spotOf(taken); return Math.abs(x - a - z + b) > 0.24; }; // lado a lado na tela, ninguém tapa ninguém
export const roomFor = (want, taken, apart = false) => { const free = [want, 'frente', 'tapete', 'mesa', 'estante', 'sofa'].filter(k => k !== 'cama' && Math.hypot(spotOf(k)[0] - spotOf(taken)[0], spotOf(k)[1] - spotOf(taken)[1]) > 0.19); return (apart && free.find(k => beside(k, taken))) || free.find(k => !hides(k, taken)) || free[0]; };
// mate: o dono da casa, quando este boneco é visita.
const lodger = ({ mat, tone, look, kinds, first, rnd, still, awake, mate = null }) => {
  const actor = createActor({ mat, tone, look, kind: first, kinds: mate ? kinds : [...kinds, ...Object.values(ROOM).map(c => c.prop)], tools: { ...TOOLS, ...ERRANDS }, still }), { root, pose, props } = actor, SIZE = 1.62;
  root.scale.setScalar(SIZE);
  const pos = V(0.04, 0, 0.13), from = V(0, 0, 0), to = V(0, 0, 0);
  let heading = 0.78, act = { name: 'idle', t: 0, dur: 1.5 }, queue = [], where = 'tapete', joy = 0, talk = 0, phase = 0, low = null, hush = false, fresher = true, last = null;
  const late = () => { const h = new Date().getHours(); return !awake && (h >= 23 || h < 6); };
  const start = next => { if (act.prop) act.prop.visible = false; act = { t: 0, dur: 4, ...next }; if (act.icon) actor.say(act.icon); if (act.name === 'hop') { from.copy(pos); to.set(...act.to); } };
  // O caminho até um lugar: desce de onde está, anda e sobe.
  const path = name => { const out = [], old = PLACES[where], { door, seat } = PLACES[name]; if (name === where) return out; if (old.seat) out.push({ name: 'hop', to: [old.door[0], 0, old.door[1]], dur: 0.42 }); out.push({ name: 'walk', to: door, dur: 9 }); if (seat) out.push({ name: 'hop', to: seat, turn: PLACES[name].turn, dur: 0.46 }); return out; };
  const go = (name, then) => { if (mate) name = roomFor(name, mate.state); queue = [...path(name), { ...then, at: name }]; where = name; start(queue.shift()); };
  const put = name => { const { door, seat } = PLACES[name]; where = name; pos.set(...(seat || [door[0], 0, door[1]])); };
  const using = kind => { const name = HOUSE_USE[kind] || 'admire'; return [name === 'sleep' ? 'cama' : SEATED.includes(name) ? (rnd() < 0.6 ? 'sofa' : 'tapete') : ['tapete', 'mesa', 'frente'][Math.floor(rnd() * 3)], { name, kind, prop: props[kind], icon: kind, dur: 9 + rnd() * 5 }]; };
  // O afazer da hora, dentro de casa. hour: null enquanto a casa está sendo decorada.
  const busy = ({ hour, fresh }) => {
    const key = last = chore({ hour, kinds, low: fresh < 0.8, last, from: ROOM }, rnd), c = ROOM[key], at = c.at[Math.floor(rnd() * c.at.length)], it = { name: c.pose, chore: key, kind: key, prop: props[c.prop], set: c.set, icon: c.icon, held: c.held, dur: still ? 9e9 : c.dur + rnd() * 4 };
    if (still) { put(at); start({ ...it, at }); } else go(at, it);
  };
  const choose = ctx => {
    const { fresh, party, sad, hour } = ctx, debut = fresher; fresher = false;
    if (queue.length) { start(queue.shift()); return; }
    if (mate && still) { put(roomFor('frente', mate.state, true)); start({ name: 'idle', dur: 9e9 }); return; }
    if (sad) { go('tapete', { name: 'sit', dur: 11 + rnd() * 5, icon: ['💛', 'flor', 'caneca'][Math.floor(rnd() * 3)] }); return; }
    if (mate && late()) { go('sofa', { name: 'sit', dur: 30, icon: 'lua' }); return; }
    if (still) { put(fresh < 0.42 ? 'sofa' : late() ? 'cama' : 'tapete'); start({ name: fresh < 0.42 ? 'mope' : late() ? 'sleep' : 'idle', dur: 9e9 }); return; }
    const dice = rnd();
    if (fresh < 0.42) { go(dice < 0.75 ? 'sofa' : 'janela', { name: dice < 0.75 ? 'mope' : 'idle', dur: 12 + rnd() * 6, icon: rnd() < 0.5 ? 'saudade' : 'chuva' }); return; }
    if (party && dice < 0.55) { go('tapete', { name: 'dance', dur: 9, icon: 'festa' }); return; }
    if (late() && dice < 0.85) { go('cama', { name: 'sleep', dur: 40 }); return; }
    if (hour && !mate && rnd() < (debut && !party ? 0.75 : 0.5)) { busy(ctx); return; }
    if (kinds.length && dice < 0.62) { go(...using(kinds[Math.floor(rnd() * kinds.length)])); return; }
    if (dice < 0.72) { go('estante', { name: 'admire', dur: 5, icon: '💛' }); return; }
    if (dice < 0.84) { go('sofa', { name: 'sit', dur: 7, icon: rnd() < 0.5 ? 'saudade' : 'flor' }); return; }
    go(dice < 0.93 ? 'frente' : 'mesa', { name: 'wave', dur: 3.4, icon: 'oi' });
  };
  return {
    root, pos, go, get chore() { return act.chore && !joy && act.t < act.dur ? act.chore : null; }, get state() { return where; }, resume(at) { if (mate) { put(roomFor(at, mate.state)); start({ name: 'cheer', dur: 1.6 }); return; } if (still || pose.lie > 0.5 || low) return; put(at === 'cama' ? 'tapete' : at); start({ name: 'cheer', dur: 1.6 }); }, dress: actor.dress, wear: actor.wear, set hush(on) { hush = on; },
    get asleep() { return pose.lie > 0.5; }, get busy() { return act.name === 'walk' || act.name === 'hop' || joy > 0 || act.name === 'dance' || act.name === 'cheer'; }, get inBed() { return where === 'cama' && pose.lie > 0.2; },
    // Como ele está quando a gente entra.
    enter({ fresh, sad, hour = null, party }) { if (mate) { put(roomFor(sad ? 'tapete' : late() ? 'sofa' : 'frente', mate.state, true)); start(sad || late() ? { name: 'sit', dur: 9, icon: sad ? '💛' : 'lua' } : { name: 'wave', dur: 3.8 }); if (still) act.dur = 9e9; return; } low = fresh < 0.42; if (low) { put('sofa'); start({ name: 'mope', dur: 9, icon: 'saudade' }); } else if (late()) { put('cama'); start({ name: 'sleep', dur: 30 }); } else { put('tapete'); start({ name: 'wave', dur: 3.4 }); } if (still && !low && !late() && hour && !party) busy({ hour, fresh }); else if (still) { act.dur = 9e9; if (act.name === 'wave') act.name = 'idle'; } if (act.name === 'sleep') Object.assign(pose, { lie: 1 }); },
    meet(secs = 5) {
      const kind = act.name === 'walk' ? queue.at(-1)?.kind : act.kind, asleep = act.name === 'sleep' || pose.lie > 0.5;
      talk = secs; actor.quiet();
      if (act.name === 'walk') { queue = []; where = Object.keys(PLACES).find(k => !PLACES[k].seat) && 'tapete'; start({ name: low ? 'mope' : 'wave', dur: secs, loose: true }); } else if (act.name === 'idle') start({ name: low ? 'mope' : 'wave', dur: secs, at: act.at }); else act.dur = Math.max(act.dur, act.t + secs);
      return { kind: kind || null, asleep, low };
    },
    // Um oi chegou: levanta e comemora no tapete.
    cheer(secs = 3.6) { actor.quiet(); if (mate) { queue = queue.filter(q => q.name === 'walk' || q.name === 'hop'); joy = secs; return; } if (still) { put('tapete'); joy = secs; act = { name: 'idle', t: 0, dur: 9e9 }; return; } if (where === 'tapete' && act.name !== 'walk') { joy = secs; queue = []; if (act.prop) act.prop.visible = false; act = { name: 'idle', t: 0, dur: 9 }; } else { go('tapete', { name: 'idle', dur: 9, party: secs }); } },
    update(dt, t, { fresh, party, eye, sad = false, hour = null }) {
      const spirit = smooth(0.1, 0.85, fresh), now = fresh < 0.42;
      if (low !== now) { low = now; if (!joy && !queue.some(q => q.party)) { queue = []; act.t = 1e9; } }
      act.t += dt; talk = Math.max(0, talk - dt);
      // O dono da casa veio pra cá: dá licença.
      if (mate && !still && !joy && !talk && act.name !== 'walk' && act.name !== 'hop' && roomFor(where, mate.state) !== where) go(where, { name: 'idle', dur: 3 });
      if (act.party && !joy) { joy = act.party; act.party = 0; }
      let p = { ...REST }, want = null;
      if (act.name === 'hop') {
        const u = clamp01(act.t / act.dur); pos.lerpVectors(from, to, smooth(0, 1, u)); pos.y += Math.sin(u * Math.PI) * 0.09;
        p = { ...p, al: 1.7, ar: 1.7 }; want = act.turn ?? Math.atan2(to.x - from.x, to.z - from.z);
      } else if (act.name === 'walk') {
        const [x, z] = act.to, dx = x - pos.x, dz = z - pos.z, left = Math.hypot(dx, dz), go = Math.min(left, mix(0.13, 0.3, spirit) * dt);
        if (left < 0.012) act.t = 1e9; else { pos.x += dx / left * go; pos.z += dz / left * go; pos.y += (0 - pos.y) * Math.min(1, dt * 12); want = Math.atan2(dx, dz); }
        phase += dt * mix(6.5, 11, spirit); p = march(phase, spirit); actor.stride(phase);
      } else {
        actor.rest(dt); const place = PLACES[act.at || where];
        want = act.name === 'sleep' ? 0 : place.seat ? place.turn : talk ? eye : mix(place.turn ?? eye, eye, act.chore ? 0.3 : 0.75);
      }
      if (want !== null) { const d = Math.atan2(Math.sin(want - heading), Math.cos(want - heading)); heading += d * (still ? 1 : Math.min(1, dt * 7)); }
      const sway = still ? 0 : Math.sin(t * 1.6), q = still && act.held ? act.held : act.t;
      p = gesture(act.name, p, q, sway, t);
      if (joy > 0) { joy = Math.max(0, joy - dt); p = hurray(t, still); if (!joy) { queue = []; start(still ? { name: 'idle', dur: 9e9 } : { name: 'dance', dur: 6, icon: 'oi' }); } }
      else if (act.t > act.dur) choose({ fresh, party, sad, hour });
      actor.play(dt, t, { p, q, sway, act, fresh, joy, mute: !!talk || hush });
      root.position.copy(pos); root.rotation.y = heading;
    },
  };
};

// Onde os bichos de verdade ficam: num quadradinho de sol, perto do espelho e na beirada da frente. [x, z, pra onde olha]
const NOOKS = [[0.4, 0.27, 0.6], [-0.2, 0.33, 1.0], [0.085, 0.42, 0.5]];
const pillow = c => [part(cyl(0.074, 0.08, 0.02, 30), c, [0, 0.01, 0]), part(new THREE.TorusGeometry(0.07, 0.012, 8, 30), shade(c, '#ffffff', 0.35), [0, 0.018, 0], [H, 0, 0])];

// ---------- a casa inteira ----------
// likes: [{ kind }]. gifts: [{ kind }] já entregues. frames: [{ icon, when }]. Tudo que dá pra tocar tem uma chave: 'quadro:0', 'gosto:1', 'presente:0', 'sofa'...
export const createHome = ({ tone, seed, petals, look = null, hat = null, likes = [], gifts = [], frames = [], bond = null, season = null, birthday = false, soon = null, still = false, casa = null, was = null, awake = false, guest = null, pets = null }) => {
  const rnd = random(seed + 4096), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 30), house = new THREE.Group();
  scene.add(house);
  const mat = paint(), body = paint(), lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const own = casa || {}, { base: main, wall, sofa: sofaTone, rug: rugTone, blanket } = palette(casa, tone), woods = [WOODS.mel, ['#d8a679', '#cf9a6b', '#dfb189'], WOODS.clara][Math.floor(rnd() * 3)], festive = season === 'natal';

  // ---------- luz ----------
  const sky = new THREE.HemisphereLight('#ffffff', '#e8b3a4', 1.4), sun = new THREE.DirectionalLight('#ffffff', 2.2), fill = new THREE.DirectionalLight('#cfe4ff', 0.5), glow = new THREE.PointLight('#ffb870', 0, 1.7, 1.6);
  sun.position.set(0.9, 2.3, 1.9); fill.position.set(-0.4, 1.2, 2.2); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); Object.assign(sun.shadow.camera, { left: -0.95, right: 0.95, top: 0.95, bottom: -0.95, near: 0.8, far: 5 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.008; sun.shadow.radius = 3;
  scene.add(sky, sun, sun.target, fill); house.add(glow);

  // ---------- montagem ----------
  // Cada peça brota na sua vez quando a gente entra. spots: chave -> [objeto, altura do nome, aproximação].
  const born = [], spots = {}, live = [];
  const add = (o, at, when = 0.2, { key = null, up = 0.2, zoom = 2, turn = 0, size = 1 } = {}) => { o.position.set(...at); o.rotation.y += turn; house.add(o); born.push([o, when, size]); if (key) { spots[key] = [o, up, zoom]; o.key = key; } return o; };
  const base = solid(mat, ...ground(), ...floor(own.piso, main, woods)); base.key = 'piso'; house.add(base);
  const print = ['bolinhas', 'coracoes', 'flores'][Math.floor(rnd() * 3)], walls = solid(mat, ...room(wall, own.papel || print)); walls.key = 'parede'; house.add(walls); walls.rise = true;
  add(solid(mat, ...curtains(sofaTone)), [0, 0, 0], 0.25);

  // Janela: a luz entra em quadradinhos no chão, com poeirinha dançando.
  const pane = (x0, x1, z0, z1) => { const at = (x, z) => [x - (z + 0.2) * 0.42, 0.0135, z], p = [at(x0, z0), at(x0, z1), at(x1, z1), at(x0, z0), at(x1, z1), at(x1, z0)], g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.flatMap(([, , z]) => { const k = smooth(0.46, -0.1, z); return [k, k, k]; }), 3)); return g; };
  const beam = new THREE.Mesh(join([pane(0.09, 0.2, -0.2, 0.06), pane(0.215, 0.325, -0.2, 0.06), pane(0.09, 0.2, 0.075, 0.4), pane(0.215, 0.325, 0.075, 0.4)]), new THREE.MeshBasicMaterial({ vertexColors: true, ...GLOW })); beam.renderOrder = 1; house.add(beam);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list(48, () => 0), 3)), new THREE.PointsMaterial({ color: '#fff6d8', size: 0.0085, transparent: true, depthWrite: false })), dust = list(16, () => [rnd(), rnd(), rnd(), 0.4 + rnd() * 0.6]); motes.frustumCulled = false; house.add(motes);
  // Lá fora: neve no Natal, chuva na saudade.
  const drops = new THREE.InstancedMesh(ball(0.0055, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 20), fall = list(20, () => [mix(0.06, 0.34, rnd()), rnd(), 0.7 + rnd() * 0.6]); drops.frustumCulled = false; house.add(drops);

  const lie = solid(mat, ...bed(blanket, '#ffffff')); add(lie, [0.262, 0, -0.355], 0.3, { key: 'cama', up: 0.25, zoom: 1.9 });
  const bump = solid(mat, ...tucked(blanket, shade(blanket, '#ffffff', 0.5))); bump.position.set(0.312, 0.122, -0.355); house.add(bump);
  add(solid(mat, ...seat(own.sofa, sofaTone)), [-0.39, 0, 0.1], 0.38, { key: 'sofa', up: 0.27, zoom: 1.8 });
  if (own.tapete !== 'nenhum') add(solid(mat, ...rug(own.tapete, rugTone)), [0.04, 0, 0.13], 0.18, { key: 'tapete', up: 0.14, zoom: 1.7 });
  add(solid(mat, ...mirror()), [-0.4, 0, 0.415], 0.55, { key: 'espelho', up: 0.33, zoom: 2.2, turn: 1.05 });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.073, 34).scale(0.82, 1.3, 1), new THREE.MeshStandardMaterial({ color: '#dff1ff', roughness: 0.15, emissive: '#bfe0ff', emissiveIntensity: 0.35 })), shine = new THREE.Mesh(join([part(box(0.011, 0.1, 0.0005, 0.0002), '#ffffff', [-0.012, 0.012, 0], [0, 0, -0.62]), part(box(0.005, 0.08, 0.0005, 0.0002), '#ffffff', [0.012, 0.01, 0], [0, 0, -0.62])]), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, vertexColors: true })); glass.position.y = shine.position.y = 0.185; shine.position.z = 0.003; spots.espelho[0].add(glass, shine);

  // Estante: em cima o que ele gosta, embaixo o que já ganhou.
  add(solid(mat, ...shelf()), [-0.235, 0, -0.45], 0.42);
  const row = (items, y, key, when) => items.slice(0, 4).forEach((it, i, all) => { const g = group(trinket(mat, it.kind, i)); g.children[0].scale.multiplyScalar(1.55); add(g, [-0.235 + (i - (all.length - 1) / 2) * 0.092, y, -0.445], when + i * 0.06, { key: `${key}:${i}`, up: 0.13, zoom: 2.6, turn: 0.28 }); });
  row(likes, 0.533, 'gosto', 0.55); row(gifts, 0.363, 'presente', 0.7);
  if (!gifts.length) add(solid(mat, ...present(0, 0, 0.05, '#e9dcec', '#ffffff', 0.3)), [-0.235, 0.363, -0.445], 0.7, { key: 'presente:-1', up: 0.12, zoom: 2.4 });

  // Quadros
  const shown = frames.slice(0, FRAMES), walled = [...shown, ...(shown.length < FRAMES ? [null] : [])].map((f, i, all) => {
    const cols = 3, line = Math.floor(i / cols), inRow = Math.min(cols, all.length - line * cols), side = i % cols - (inRow - 1) / 2, g = group(solid(mat, part(box(0.128, 0.148, 0.014, 0.006), f ? [WOOD, '#fffaf2', '#ffc83d'][i % 3] : '#efe3f0', [0, 0, 0])));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.126), new THREE.MeshStandardMaterial({ map: picture(f, i + seed % 6), roughness: 0.85 })); face.position.z = 0.0082; g.add(face);
    // Pendurado por cima, pra entortar igual quadro de verdade.
    const hook = group(g); g.position.y = -0.06; hook.lean = (rnd() - 0.5) * 0.34;
    hook.rotation.y = H; return add(hook, [-0.49, (all.length > cols ? 0.655 - line * 0.17 : 0.57), 0.1 - side * 0.146], 0.6 + i * 0.05, { key: f ? `quadro:${i}` : 'quadro:-1', up: 0.05, zoom: 2.7 });
  });

  // Abajur; no Natal quem ilumina o canto é a árvore.
  const mats = { nook: mat, lit }, corner = [-0.39, 0, -0.27];
  let shade_ = null, tree = null;
  if (festive) { tree = YARD.natal(mats); tree.o.scale.multiplyScalar(1.05); add(tree.o, [-0.375, 0, -0.285], 0.45, { key: 'enfeite', up: 0.5, zoom: 1.8, size: tree.o.scale.x }); live.push(tree.tick); }
  // Luz escolhida a dedo divide a casa com a árvore: vai pro lado da cama.
  let dots = null, blobs = null; const light = lampOf(own.luz), nook = festive ? [-0.03, 0, -0.42] : corner, small = !festive ? 1 : own.luz === 'cogumelo' ? 0.62 : 0.8;
  if (!festive || own.luz) {
    const g = group(solid(mat, ...light.base)); shade_ = new THREE.Mesh(light.bulb, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: !!light.disco, transparent: !!light.blobs, opacity: light.blobs ? 0.62 : 1 })); g.add(shade_); g.scale.setScalar(small);
    add(g, nook, 0.45, { key: 'abajur', up: 0.42, zoom: 2, size: small });
    if (light.blobs) { blobs = list(5, i => { const m = new THREE.Mesh(ball(0.0145 + (i % 3) * 0.004, 14, 10), new THREE.MeshBasicMaterial()); m.position.y = 0.1 + i * 0.035; g.add(m); return m; }); }
    if (light.disco) {
      const q = new THREE.Color(); [shade_.geometry] = speckle(light.bulb);
      // As pintinhas de luz que o globo espalha pelas paredes e pelo chão.
      dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0125, 14), new THREE.MeshBasicMaterial({ ...GLOW }), 46); dots.ways = list(46, i => [i * 2.39996, Math.acos(1 - 2 * (i + 0.5) / 46) - H]); dots.frustumCulled = false; dots.renderOrder = 1; dots.ways.forEach((_, i) => dots.setColorAt(i, q.set(['#ff9ad5', '#ffe08a', '#9adcff', '#c9a8ff', '#a8f0c6'][i % 5]))); house.add(dots);
    }
  }
  glow.color.set(own.luz === 'lua' ? '#ffe39a' : own.luz === 'lava' || own.luz === 'disco' ? '#ff9ad0' : own.luz === 'cogumelo' ? '#ff9a80' : '#ffb870');
  glow.position.set(corner[0] + 0.16, 0.4, corner[2] + 0.2);

  // Mesinha com flores. As flores contam como está a saudade; em dia de festa o bolo ganha a mesa.
  const flowers = [], bunch = (parent, spots_, s) => spots_.forEach(([x, y, z, rx, rz], i) => { const stem = new THREE.Mesh(P.flower(petals[i % petals.length]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })); stem.castShadow = true; stem.position.set(x, y, z); stem.scale.setScalar(s); parent.add(stem); flowers.push([stem, rx, rz, rnd()]); });
  const VASE = [[0, 0.056, 0, 0, 0], [0.008, 0.054, 0.003, 0.1, -0.5], [-0.008, 0.054, 0.002, 0.1, 0.5], [0.001, 0.054, 0.008, 0.55, 0.05], [0, 0.054, -0.007, -0.45, -0.1]];
  const party = birthday || soon === 0, stand = add(solid(mat, ...table()), [0.375, 0, 0.09], 0.5, party ? { key: 'bolo', up: 0.32, zoom: 2.1 } : { key: 'flores', up: 0.33, zoom: 2.2 });
  if (party) { const cake = P.cake(mat); cake.scale.setScalar(0.72); cake.position.y = 0.134; stand.add(cake); const g = P.balloons(); g.scale.setScalar(0.62); add(g, [0.452, 0.1, -0.42], 0.8, { size: 0.62 }); live.push(t => { g.rotation.set(Math.sin(t * 0.9) * 0.05, 0, Math.cos(t * 0.7) * 0.07); }); }
  else { const v = solid(mat, ...vase(sofaTone)); v.position.y = 0.134; stand.add(v); bunch(v, VASE, 1.02); }
  // Floreira na janela e flores no gramado
  const sill = add(solid(mat, part(box(0.2, 0.03, 0.036, 0.008), '#e98a6a', [0, 0.015, 0]), part(box(0.186, 0.006, 0.026, 0.002), '#6b4634', [0, 0.03, 0])), [WINDOW.x, WINDOW.y + 0.006, -0.472], 0.5); bunch(sill, list(5, i => [-0.076 + i * 0.038, 0.026, 0, 0.12, (i % 2 ? 1 : -1) * 0.12]), 0.86);
  const outside = new THREE.Group(); add(outside, [0, -0.026, 0], 0.35);
  bunch(outside, list(18, i => { const a = -0.62 + i * 0.165 + (rnd() - 0.5) * 0.08, r = Math.min(0.7, 0.53 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) + 0.035 + rnd() * 0.06); return [Math.cos(a) * r, 0, Math.sin(a) * r, 0, (rnd() - 0.5) * 0.3]; }).filter(([x, , z]) => Math.hypot(x, z) < 0.72), 0.95);
  const mat_ = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.085), new THREE.MeshStandardMaterial({ map: matText(), transparent: true, roughness: 0.9 })); mat_.rotation.x = -H; mat_.position.y = 0.0085;
  add(group(solid(mat, part(box(0.2, 0.008, 0.115, 0.004), rugTone, [0, 0.004, 0])), mat_), [0.3, 0, 0.405], 0.4, { key: 'capacho', up: 0.12, zoom: 2.2, turn: 0.78 });

  // Bichinho na cesta, ou uma planta enquanto ele não chega.
  let pet = null, purr = 0; const love = new THREE.Mesh(heartShape(), new THREE.MeshBasicMaterial({ color: '#ff6f8f' })); love.visible = false;
  if (bond?.level >= 2) { pet = solid(body, ...PETS[bond.pet.kind]()); const nest = add(group(solid(mat, ...basket()), pet, love), [-0.19, 0, -0.35], 0.5, { key: 'bicho', up: 0.24, zoom: 2.6, turn: 0.7 }); pet.position.y = 0.038; pet.scale.setScalar(1.3); nest.name = 'cesta'; }
  else { const pot = add(solid(mat, ...plant()), [-0.19, 0, -0.37], 0.5); bunch(pot, [[0, 0.066, 0, 0, 0], [0.018, 0.066, 0.006, 0.1, -0.45], [-0.018, 0.066, 0.006, 0.1, 0.45], [0, 0.066, 0.018, 0.5, 0], [0.004, 0.066, -0.014, -0.4, 0]], 1.5); }

  // Os bichos de verdade, cada um na sua almofada. O peixe fica na bolha dele, flutuando.
  const pals = (pets || []).map((p, i) => {
    const [x, z, turn] = NOOKS[i], love = new THREE.Mesh(heartShape(), new THREE.MeshBasicMaterial({ color: '#ff6f8f' })), q = petBody(p.kind, p.cor, body); love.visible = false; q.scale.setScalar(1.35);
    add(group(...(p.kind === 'peixe' ? [] : [solid(mat, ...pillow([sofaTone, rugTone, blanket][i % 3]))]), q, love), [x, 0, z], 0.62 + i * 0.09, { key: `bicho:${i}`, up: p.kind === 'peixe' ? 0.32 : 0.24, zoom: 2.6, turn });
    return { q, love, fish: p.kind === 'peixe', late: i * 2.3 + 1.1, joy: 0 };
  });

  // Festas e luzinhas
  const top = 0.685, run = (f, y, sag, k, colors) => [...f([-0.482, y, 0.48], [-0.482, y, -0.47], sag, k, colors), ...f([-0.47, y, -0.482], [0.48, y, -0.482], sag, k, colors)], COLORS = { carnaval: ['#ff5d8c', '#ffc83d', '#37b38a', '#6aa8f0', '#8f73e0'], junina: ['#e8604c', '#ffc83d', '#6aa8f0', '#37b38a', '#ff8fa3'], anonovo: ['#ffd76b', '#ffffff', '#f5c04a'], pascoa: ['#ff9db4', '#8fd0f0', '#ffe27a', '#8fdcae'], bruxas: ['#ff9a3c', '#8f73e0', DARK], amigo: ['#ff8fa3', '#ffd76b', '#ffffff'] };
  const pennants = party ? undefined : COLORS[season];
  if (party || pennants) add(solid(mat, ...run(flags, top, 0.03, 9, pennants)), [0, 0, 0], 0.6);
  if (festive) add(solid(mat, ...wreath(-0.02, 0.62, -0.49, 1.9)), [0, 0, 0], 0.6);
  if (bond?.level >= 3 || festive || season === 'anonovo') { const wire = [rope([-0.485, top + 0.02, 0.48], [-0.485, top + 0.02, -0.47], 0.035, '#8a7a94'), rope([-0.47, top + 0.02, -0.485], [0.48, top + 0.02, -0.485], 0.035, '#8a7a94')], shine_ = new THREE.Mesh(join(run(bulbs, top + 0.02, 0.035, 10).map(g => g)), lit); add(group(solid(mat, ...wire), shine_), [0, 0, 0], 0.65); }
  if (season === 'bruxas' || season === 'pascoa') { const y = YARD[season](mats); add(y.o, [-0.08, 0, 0.4], 0.6, { key: 'enfeite', up: 0.28, zoom: 2.2, size: y.o.scale.x * 0.8 }); }
  // Teia no cantinho: só quando a casa ficou quieta demais.
  const cobweb = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true })); { const p = [], tip = [-0.494, 0.72, -0.494], arm = [[0.13, 0, 0], [0.1, -0.08, 0], [0, -0.14, 0], [0, -0.08, 0.1], [0, 0, 0.13]]; for (const a of arm) p.push(...tip, tip[0] + a[0], tip[1] + a[1], tip[2] + a[2]); for (const r of [0.35, 0.65, 0.95]) arm.slice(1).forEach((a, i) => { const b = arm[i]; p.push(...tip.map((v, j) => v + b[j] * r), ...tip.map((v, j) => v + a[j] * r)); }); cobweb.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); } house.add(cobweb);
  // Nuvens embaixo, pra lembrar que tudo isso flutua.
  const clouds = [[-0.62, -0.24, 0.5, 0.95], [0.72, -0.3, 0.1, 1.1], [0.05, -0.42, 0.62, 0.8]].map(([x, y, z, s]) => { const c = new THREE.Mesh(P.cloud(), new THREE.MeshStandardMaterial({ roughness: 1 })); c.position.set(x, y, z); c.scale.setScalar(s); c.base = x; scene.add(c); return c; });
  const kinds = [...new Set(likes.map(l => l.kind))], friend = lodger({ mat: body, tone, look, kinds, first: kinds[0], rnd, still, awake }); house.add(friend.root); { const worn = hat?.(body); if (worn) friend.wear(worn); }
  // Quem veio de visita também entra.
  const mate = guest && lodger({ mat: body, ...guest, first: guest.kinds[0], rnd: random(seed + 977), still, awake, mate: friend }); if (mate) { house.add(mate.root); const worn = hat?.(body); if (worn) mate.wear(worn); }
  const plane = P.paperPlane(); plane.visible = false; scene.add(plane); let shadows = null;

  // ---------- câmera ----------
  let size = { w: 1, h: 1 }, area = { cx: 0, cy: 0, w: 1, h: 1 }, scale = 200, zoom = 1, yaw = 0, pitch = 0.47, wish = { yaw: 0, pitch: 0.47 }, spin = 0, focus = null, close = 0, aim = { at: CENTER.clone(), zoom: 1.6 }, seen = null;
  const tmp = V(0, 0, 0), eye = V(0, 0, 0), mid = V(0, 0, 0), white = new THREE.Color('#ffffff'), tint = new THREE.Color();
  const target = () => { if (focus === 'visita') return { at: mate.root.getWorldPosition(tmp).add(eye.set(0, 0.16, 0)), zoom: 2 }; if (focus === 'morador') return { at: friend.root.getWorldPosition(tmp).add(eye.set(0, friend.asleep ? 0.06 : 0.16, 0)), zoom: 2 }; const [o, up, z] = spots[focus]; o.getWorldPosition(tmp); if (focus.startsWith('quadro')) tmp.y -= 0.05; else tmp.y += up * 0.45; return { at: tmp, zoom: z }; };
  const place = () => {
    scale = Math.min(area.w / 1.6, area.h / 1.5) * mix(zoom, aim.zoom, close);
    const distance = size.h / (2 * Math.tan(FOV * Math.PI / 360) * scale), a = Math.PI / 4 + yaw;
    mid.copy(CENTER).lerp(aim.at, close);
    camera.position.set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)).multiplyScalar(distance).add(mid); camera.lookAt(mid);
    camera.aspect = size.w / size.h; camera.far = distance + 6;
    camera.setViewOffset(size.w, size.h, size.w / 2 - area.cx, size.h / 2 - area.cy, size.w, size.h); camera.updateMatrixWorld();
  };

  // ---------- luz do dia, da noite e da saudade ----------
  const HOURS = { manha: ['#ffe9cf', 2.1, '#fff2f6', 1.4, '#ffdca8', 0.34], dia: ['#fffaf0', 2.3, '#ffffff', 1.45, '#fff0c4', 0.34], tarde: ['#ffc99a', 1.9, '#ffdfe0', 1.35, '#ffab6b', 0.42], noite: ['#9aa4f5', 0.75, '#8d88d8', 1.15, '#a9b8ff', 0.16] };
  let hour = 'dia', lamp = null, warm = 0, age = 9, hello = null, pop = {}, ripple = 0;
  const lampOn = fresh => lamp ?? (fresh >= 0.42 && (hour === 'noite' || hour === 'tarde'));
  // awake: decorando. A luz de dentro fica clara a qualquer hora, pra dar pra ver as cores.
  const mood = f => {
    const night = hour === 'noite' && !awake, [sunC, sunK, skyC, skyK, beamC, beamK] = HOURS[awake ? 'dia' : hour], glad = smooth(0.1, 0.75, f);
    // Triste, o quarto esfria e perde cor; nunca fica escuro demais pra ver.
    sun.color.set(sunC).lerp(tint.set('#a79be0'), (1 - glad) * 0.7); sun.intensity = sunK * mix(0.5, 1, glad);
    sky.color.set(skyC).lerp(tint.set('#a99fe0'), (1 - glad) * 0.7); sky.groundColor.set(night ? '#7a6fc0' : '#e8b3a4').lerp(tint.set('#75609c'), 1 - glad); sky.intensity = skyK * mix(night ? 1.6 : 1.3, 1, glad) + warm * (night ? 0.25 : 0);
    fill.intensity = night ? 0.35 : 0.5;
    mat.color.set('#b3a9c6').lerp(white, smooth(0, 0.7, f)); body.color.copy(white);
    lit.color.setScalar(mix(0.5, night ? 1.2 : 1, glad)); beam.material.color.set(beamC); beam.material.opacity = beamK * glad; motes.material.opacity = 0.75 * glad * (night ? 0.4 : 1);
    if (shade_) shade_.material.color.set(light.off).lerp(tint.set(light.on), warm).multiplyScalar(mix(night ? 0.7 : 1, 1.08, warm));
    if (blobs) blobs.forEach((b, i) => b.material.color.set('#9a7fd8').lerp(tint.set(i % 2 ? '#ff5f9e' : '#ff8a5c'), warm));
    if (dots) { dots.visible = warm > 0.02; dots.material.opacity = warm * (night ? 0.62 : 0.4); }
    glow.intensity = warm * (night ? 0.5 : 0.2);
    cobweb.material.opacity = smooth(0.42, 0.15, f) * 0.6; cobweb.visible = cobweb.material.opacity > 0.01;
    clouds.forEach(c => c.material.color.set(night ? '#a9a8f2' : '#ffffff').lerp(tint.set('#a08cc4'), 1 - glad));
    walled.forEach(h => { h.settle = mix(h.lean, 0, smooth(0.25, 0.6, f)); });
    for (const [stem, rx, rz, late] of flowers) { const k = smooth(0.2 + late * 0.2, 0.55 + late * 0.2, f), side = rz || (late - 0.5); stem.rotation.set(rx + (1 - k) * 0.35, 0, rz + Math.sign(side || 1) * (1 - k) * 1.05); stem.material.color.set('#a98a66').lerp(white, k); }
  };

  const step = (dt, t, fresh) => {
    age += dt;
    warm += ((lampOn(fresh) ? 1 : 0) - warm) * (still ? 1 : Math.min(1, dt * 6)); mood(fresh);
    // Entrando: o chão chega primeiro, as paredes sobem e os móveis pipocam no lugar.
    if (age < 1.7 || ripple) {
      base.scale.setScalar(back(age / 0.4)); walls.scale.set(1, back((age - 0.12) / 0.45), 1);
      for (const [o, when, s] of born) o.scale.setScalar(s * back((age - when) / 0.36));
      friend.root.visible = age > 0.62; if (mate) mate.root.visible = age > 0.78; ripple = age < 1.7 ? 1 : 0;
    }
    for (const k in pop) { pop[k] -= dt / 0.55; const o = spots[k][0], b = born.find(q => q[0] === o)[2], s = pop[k] > 0 && !still ? Math.sin((1 - pop[k]) * Math.PI * 3) * pop[k] * 0.12 : 0; if (age > 1.7) o.scale.set(b * (1 - s * 0.6), b * (1 + s), b * (1 - s * 0.6)); if (pop[k] <= 0) delete pop[k]; }
    walled.forEach(h => { h.children[0].parent.rotation.set(0, H, 0); h.children[0].rotation.z += ((h.settle ?? 0) - h.children[0].rotation.z) * (still ? 1 : Math.min(1, dt * 5)); });
    house.position.y = still ? 0 : Math.sin(t * 0.8) * 0.008;
    if (blobs) blobs.forEach((b, i) => { const u = still ? i * 1.3 : t * (0.22 + i * 0.05) * (0.25 + warm) + i * 1.3; b.position.set(Math.sin(i * 2.1) * 0.011, 0.172 + Math.sin(u) * 0.072, Math.cos(i * 2.1) * 0.011); b.scale.set(1, 1 + Math.cos(u) ** 2 * 0.35, 1); });
    if (dots?.visible) {
      const turn = still ? 0 : t * 0.22, from = nook; shade_.rotation.y = turn;
      dots.ways.forEach(([a, up], i) => {
        const dx = Math.cos(a + turn) * Math.cos(up), dy = Math.sin(up), dz = Math.sin(a + turn) * Math.cos(up), y0 = 0.3 * small, hits = [[dx < 0 ? (-0.4965 - from[0]) / dx : 1e9, H, 0], [dz < 0 ? (-0.4965 - from[2]) / dz : 1e9, 0, 0], [dy < 0 ? (0.0142 - y0) / dy : 1e9, 0, -H]].sort((p, q) => p[0] - q[0]), [k, ry, rx] = hits[0];
        tmp.set(from[0] + dx * k, y0 + dy * k, from[2] + dz * k); const inside = tmp.y < TALL - 0.02 && tmp.x < 0.49 && tmp.z < 0.49 && !(ry === 0 && rx === 0 && Math.abs(tmp.x - WINDOW.x) < WINDOW.w / 2 && tmp.y > WINDOW.y && tmp.y < WINDOW.y + WINDOW.h), s = inside ? 0.7 + Math.min(1.3, k * 1.4) : 1e-4;
        dots.setMatrixAt(i, M.makeRotationFromEuler(EUL.set(rx, ry, 0)).scale(eye.set(s, s, 1)).setPosition(tmp));
      }); dots.instanceMatrix.needsUpdate = true;
    }
    for (const tick of live) tick(t, smooth(0.2, 0.6, fresh));
    friend.update(dt, t, { fresh, party, eye: Math.PI / 4 + yaw, hour: awake ? null : hour });
    // Bichinho de sombra na parede, montado só quando ele brinca.
    const play = friend.chore === 'sombra'; if (play && !shadows) house.add((shadows = createShadows(still)).root); shadows?.update(dt, play);
    mate?.update(dt, t + 1.7, { fresh: Math.max(0.6, guest.fresh), party, eye: Math.PI / 4 + yaw, sad: fresh < 0.42 });
    // Coberta: sobe com o ronco e infla quando ele arruma a cama.
    const tidy = friend.chore === 'cama'; bump.visible = friend.inBed || tidy; if (bump.visible) bump.scale.y = tidy ? (still ? 0.7 : 0.35 + Math.max(0, Math.sin(t * 3.1)) * 0.6) : 1 + (still ? 0 : Math.sin(t * 1.2) * 0.03);
    if (pet) {
      purr = Math.max(0, purr - dt); const nap = friend.asleep && !purr, low = fresh < 0.42, up = still ? 0 : purr ? Math.abs(Math.sin(t * 8)) * 0.04 : !nap && t % 9 < 0.5 ? Math.sin(t % 9 / 0.5 * Math.PI) * 0.014 : 0;
      pet.position.y = 0.038 + up; pet.scale.set(1.3, 1.3 * ((nap ? 0.82 : low ? 0.93 : 1) + (still ? 0 : Math.sin(t * (nap ? 1.3 : 2.6)) * 0.018)), 1.3); pet.rotation.z = purr && !still ? Math.sin(t * 8) * 0.14 : 0;
      const u = 1 - purr / 2.4; love.visible = purr > 0; if (purr) { love.position.set(0, 0.19 + u * 0.05, 0); love.scale.setScalar(Math.sin(clamp01(u) * Math.PI) * 1.3 + 1e-3); }
    }
    for (const o of pals) {
      o.joy = Math.max(0, o.joy - dt); const at = t + o.late, nap = friend.asleep && !o.joy, low = fresh < 0.42, up = still ? 0 : o.joy ? Math.abs(Math.sin(t * 8)) * 0.045 : !nap && !o.fish && at % 8 < 0.5 ? Math.sin(at % 8 / 0.5 * Math.PI) * 0.014 : 0, breath = still ? 0 : Math.sin(at * (nap ? 1.3 : 2.6)) * 0.018;
      o.q.position.y = (o.fish ? 0.05 + (still ? 0 : Math.sin(at * 1.4) * 0.012) : 0.022) + up; o.q.scale.set(1.35 * (nap ? 1.05 : 1), 1.35 * ((nap ? 0.82 : low ? 0.93 : 1) + breath), 1.35);
      o.q.rotation.set(low && !o.joy ? 0.16 : 0, still || nap || o.joy ? 0 : Math.sin(at * 0.5) ** 3 * 0.5, o.joy && !still ? Math.sin(t * 8) * 0.14 : 0); o.q.sway(at, o.joy ? 1 : low || nap ? 0 : 0.25, nap, still);
      const u = 1 - o.joy / 2.4; o.love.visible = o.joy > 0; if (o.joy) { o.love.position.set(0, (o.fish ? 0.26 : 0.2) + u * 0.05, 0); o.love.scale.setScalar(Math.sin(clamp01(u) * Math.PI) * 1.3 + 1e-3); }
    }
    const snow = festive || season === 'anonovo', wet = !snow && smooth(0.4, 0.15, fresh); drops.visible = snow || wet > 0.02;
    if (drops.visible) { fall.forEach(([x, at, v], i) => { const u = still ? at : (at + t * v * (snow ? 0.09 : 0.8)) % 1; tmp.set(x + (snow ? Math.sin(t + i) * 0.008 : 0), 0.68 - u * 0.36, -0.57); drops.setMatrixAt(i, M.makeScale(snow ? 1 : 0.4, snow ? 1 : 2.6 * wet, snow ? 1 : 0.4).setPosition(tmp)); }); drops.instanceMatrix.needsUpdate = true; drops.material.color.set(snow ? '#ffffff' : '#bfe3ff'); }
    dust.forEach(([a, b, c, v], i) => { const u = (b + (still ? 0 : t * 0.035 * v)) % 1; motes.geometry.attributes.position.setXYZ(i, mix(0.02, 0.36, a) + Math.sin(t * 0.4 * v + i) * 0.03, 0.03 + u * 0.4, mix(-0.2, 0.3, c) + Math.cos(t * 0.3 * v + i) * 0.03); }); motes.geometry.attributes.position.needsUpdate = true;
    if (!still) clouds.forEach((c, i) => { c.position.x = c.base + Math.sin(t * 0.18 + i * 2) * 0.05; });
    // Recado chegando pela frente da casa.
    if (hello) {
      hello.t = Math.min(1, hello.t + dt / 1.15); const u = hello.t, e = smooth(0, 1, u), end = tmp.set(friend.pos.x, friend.pos.y + 0.2, friend.pos.z), k = 1 - e;
      plane.position.set(0, 0, 0).addScaledVector(hello.a, k * k).addScaledVector(hello.b, 2 * k * e).addScaledVector(end, e * e); plane.lookAt(end); plane.rotateZ(Math.sin(u * 9) * 0.3); plane.scale.setScalar(mix(1.1, 0.5, e));
      if (u === 1) { plane.visible = false; const { done } = hello; hello = null; friend.cheer(); mate?.cheer(); done(); }
    }
    // Câmera
    spin *= Math.exp(-dt * 3.2); wish.yaw = Math.max(-YAW, Math.min(YAW, wish.yaw + spin * dt)); const k = still ? 1 : Math.min(1, dt * 9);
    const face = focus === null ? null : focus.startsWith('quadro') ? 0.56 : /^(gosto|presente|cama)/.test(focus) ? -0.4 : null; // a câmera vira pra parede certa
    yaw += ((face ?? wish.yaw) - yaw) * (face === null ? k : k * 0.55); pitch += (wish.pitch - pitch) * k;
    if (focus) { const to = target(); aim.at.lerp(to.at, close < 0.02 || still ? 1 : Math.min(1, dt * 5)); aim.zoom += (to.zoom - aim.zoom) * (close < 0.02 || still ? 1 : Math.min(1, dt * 5)); }
    close += ((focus ? 1 : 0) - close) * (still ? 1 : Math.min(1, dt * 5)); if (!focus && close < 0.002) close = 0;
    place();
  };
  const M = new THREE.Matrix4(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const project = v => { v.project(camera); return { x: (v.x + 1) / 2 * size.w, y: (1 - v.y) / 2 * size.h }; };
  return {
    print,
    scene, camera, step, friend,
    get busy() { return age < 2 || !!hello || focus !== null || close > 0.01 || Math.abs(spin) > 0.02 || Math.abs(wish.yaw - yaw) > 0.002 || Math.abs(wish.pitch - pitch) > 0.002 || purr > 0 || pals.some(o => o.joy > 0) || Object.keys(pop).length > 0 || friend.busy || !!mate?.busy; },
    get lamp() { return lamp; },
    // O que continua igual quando a decoração muda: a luz, o olhar da câmera e onde ele está.
    get state() { return { lamp, yaw, pitch, wish: { ...wish }, friend: friend.state, mate: mate?.state }; },
    // Uma peça nova chega com um pulinho.
    hop(key) { if (spots[key]) pop[key] = 1; },
    get settled() { return focus === null || close > 0.9; },
    enter(fresh, hourNow, quiet = false) { hour = hourNow; warm = lampOn(fresh) ? 1 : 0; friend.enter({ fresh, hour: awake ? null : hourNow, party }); mate?.enter({ sad: fresh < 0.42 }); if (was) { ({ lamp, yaw, pitch } = was); wish = was.wish; warm = lampOn(fresh) ? 1 : 0; friend.resume(was.friend); if (was.mate) mate?.resume(was.mate); } age = still || quiet ? 9 : 0; ripple = age ? 0 : 1; mood(fresh); walled.forEach(h => { h.children[0].rotation.z = h.settle; }); },
    setHour(h) { hour = h; },
    resize(s, a) { size = s; area = a; place(); },
    meet() { focus = 'morador'; zoom = 1; return friend.meet(); },
    see(key) {
      if (key === 'visita' && mate) { focus = key; zoom = 1; mate.meet(); return true; }
      if (!spots[key]) return false;
      focus = key; zoom = 1; pop[key] = 1;
      if (key === 'bicho') purr = 2.4; else if (key.startsWith('bicho:')) pals[Number(key.slice(6))].joy = 2.4;
      if (key === 'abajur') lamp = !(warm > 0.5);
      if (still) return true;
      // Ele vem ver também.
      const [kind] = key.split(':'), at = { quadro: 'sofa', presente: 'estante', gosto: 'estante', flores: 'mesa', bolo: 'mesa' }[kind];
      if (at && !friend.asleep) { const like = kind === 'gosto' ? likes[Number(key.split(':')[1])]?.kind : null; friend.go(at, { name: at === 'sofa' ? 'sit' : at === 'estante' ? 'admire' : 'wave', dur: 7, kind: like }); }
      return true;
    },
    has: key => key in spots,
    leave() { focus = null; }, get focus() { return focus; },
    // from: ponto da tela de onde o recado sai.
    sayHi(from, done) { focus = null; zoom = 1; if (still) { friend.cheer(); mate?.cheer(); done(); return; } place(); const a = V(from.x / size.w * 2 - 1, 1 - from.y / size.h * 2, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(camera.position.length() - 0.9).add(camera.position); plane.visible = true; hello = { t: 0, a, b: V(0.5, 0.75, 0.5), done }; },
    cheer(secs) { friend.cheer(secs); mate?.cheer(secs); }, dress: friend.dress,
    zoomBy(k) { zoom = Math.max(0.85, Math.min(2.2, zoom * k)); },
    drag(dx, dy) { if (dx || dy) focus = null; spin = 0; wish.yaw = Math.max(-YAW, Math.min(YAW, wish.yaw - dx / scale * 1.3)); wish.pitch = Math.max(0.3, Math.min(0.85, wish.pitch + dy / scale * 1.1)); },
    fling(vx) { if (!still) spin = Math.max(-3, Math.min(3, -vx / scale * 1.3)); },
    nudge(dx) { focus = null; wish.yaw = Math.max(-YAW, Math.min(YAW, wish.yaw - dx * 0.6)); },
    pick(x, y) {
      const at = this.spotFriend(0.13); if (Math.hypot(at.x - x, at.y - y) < Math.max(24, 0.12 * scale)) return 'morador';
      if (mate) { const s = this.spot('visita', 0.13); if (Math.hypot(s.x - x, s.y - y) < Math.max(24, 0.12 * scale)) return 'visita'; }
      // O dedo é grosso: vale o nome mais perto entre as coisas pequenas.
      let best = null, far = Math.max(17, 0.06 * scale);
      for (const key in spots) if (/^(quadro|gosto|presente)/.test(key)) { spots[key][0].getWorldPosition(tmp); tmp.y += key.startsWith('quadro') ? -0.06 : 0.035; const s = project(tmp), d = Math.hypot(s.x - x, s.y - y); if (d < far) { far = d; best = key; } }
      if (best) return best;
      ray.setFromCamera(ndc.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
      const hit = ray.intersectObjects([...Object.values(spots).map(s => s[0]), base, walls], true)[0];
      for (let o = hit?.object; o; o = o.parent) if (o.key) return o.key;
      return null;
    },
    spotFriend(up = 0.34) { friend.root.getWorldPosition(tmp); tmp.y += friend.asleep ? Math.min(up, 0.24) : up; if (friend.asleep) tmp.x -= 0.2; return project(tmp); },
    spot(key, up) { if (key === 'visita' && mate) { mate.root.getWorldPosition(tmp); tmp.y += up ?? 0.34; return project(tmp); } const s = spots[key]; if (!s) return null; s[0].getWorldPosition(tmp); tmp.y += up ?? s[1]; return project(tmp); },
    free() { shadows?.free(); scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); sun.shadow.map?.dispose(); },
  };
};
