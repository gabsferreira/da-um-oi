// Quem veio de visita: outro amigo da turma, passeando com quem mora aqui. Anda junto, faz o que ele faz e puxa papo.
import * as THREE from 'three';
import { mix, smooth } from './receita.js';
import { REST, createActor, gesture, hurray, march } from './ator.js';
import { angle, createFloat, createSteps } from './passos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// O que combina com cada coisa que o dono da casa faz. O que não está aqui: senta do lado e olha.
const ECHO = { dance: 'dance', cheer: 'cheer', wave: 'wave', idle: 'idle', sit: 'sit', sleep: 'sleep', peek: 'idle', admire: 'admire', water: 'admire', gaze: 'gaze', strum: 'dance', bow: 'cheer', lift: 'cheer', stretch: 'stretch', sweep: 'idle', kite: 'gaze', blow: 'admire', carry: 'gaze' };
const LAUGH = ['💛', '😄', '👏', '🎶'], FORCE = ['💛', '🌸', '🍵'];

// host: quem mora aqui (o createDweller). kinds: os gostos de quem visita. shared: os que os dois têm.
export const createGuest = ({ mat, tone, look = null, kinds = [], shared = [], things, obstacles, height, near, rnd, still, host, settled = false }) => {
  const actor = createActor({ mat, tone, look, still, kind: kinds[0], kinds }), { root, props } = actor, SIZE = 1.62;
  root.scale.setScalar(SIZE);
  const float = createFloat(mat); root.add(float);
  const dir = near(0.36, 0.38), ahead = V(0, 0, 1), goal = V(0, 0, 0), a = V(0, 0, 0), his = V(0, 0, 0), { tangent, toward, face, stand } = createSteps({ dir, ahead, obstacles });
  let here = settled || still, moving = false, walking = false, phase = 0, clock = 0, wet = 0, floor = 0, talk = 0, leap = null, wait = 2.5, reply = null, turn = Math.floor(rnd() * 9), side = 1, prop = null;
  tangent(ahead);

  // Um lugar livre do lado dele, sem ficar na frente nem em cima do bichinho.
  // No meio de um afazer a frente fica livre, pra dar pra ver o que ele tá fazendo.
  const spot = (out, gap, pets) => {
    const crowd = host.doing.chore ? 0.9 : 0;
    a.crossVectors(host.dir, host.ahead).normalize();
    let best = Infinity, from = V(0, 0, 0), it = V(0, 0, 0);
    for (const [w, extra] of [[1, 0], [-1, 0], [0.72, 0.1 + crowd], [-0.72, 0.1 + crowd], [1.35, 0.12], [-1.35, 0.12], [1.75, 0.3], [-1.75, 0.3]]) {
      const to = w * Math.PI / 2; it.copy(host.ahead).multiplyScalar(Math.cos(to)).addScaledVector(a, Math.sin(to));
      from.copy(host.dir).multiplyScalar(Math.cos(gap)).addScaledVector(it, Math.sin(gap)).normalize();
      let cost = extra + angle(dir, from) * 0.12;
      for (const [at, r] of obstacles) cost += Math.max(0, r + 0.02 - angle(from, at)) * 8;
      for (const pet of pets) cost += Math.max(0, 0.15 - angle(from, pet)) * 2;
      if (cost < best) { best = cost; out.copy(from); side = Math.sin(to) > 0 ? 1 : -1; }
    }
    return out;
  };
  const icon = low => { const n = turn++; return low ? FORCE[n % FORCE.length] : shared.length && n % 2 === 0 ? shared[(n / 2) % shared.length] : kinds.length && n % 3 ? kinds[n % kinds.length] : LAUGH[n % LAUGH.length]; };

  return {
    root, dir, ahead, wear: actor.wear, crown: actor.crown,
    // Tocaram em quem visita: para e acena.
    meet(secs = 5) { talk = secs; actor.quiet(); reply = null; clock = 0; },
    // fresh: como o dono está. own: como está o mundim de quem visita.
    update(dt, t, { fresh, own = 1, eye, pets = [] }) {
      const act = host.doing, joy = host.joy, low = fresh < 0.42, roam = act.name === 'walk' || act.name === 'leap', spirit = smooth(0.1, 0.85, Math.max(0.5, own));
      clock += dt; talk = Math.max(0, talk - dt);
      const nap = act.name === 'sleep', gap = nap ? 0.36 : low ? 0.235 : 0.265;
      // Enquanto ele passeia, vai atrás. Quando ele para, escolhe um lugar do lado.
      if (act.name === 'walk') { goal.copy(host.dir).addScaledVector(host.ahead, -0.27).normalize(); moving = true; }
      else if (act.name === 'leap') moving = true;
      else if (moving || angle(host.dir, goal) > gap + 0.08 || goal.lengthSq() < 0.5) { spot(goal, gap, pets); moving = false; }
      let far = angle(dir, goal), p = { ...REST }, busy = true;
      if (here) { spot(goal, gap, pets); dir.copy(goal); ahead.copy(eye); tangent(ahead); far = 0; here = false; }
      if (leap) {
        leap.t += dt; const u = Math.min(1, leap.t / leap.dur), k = smooth(0, 1, u);
        a.copy(leap.from).applyAxisAngle(leap.axis, leap.angle * k); dir.copy(a).normalize(); ahead.crossVectors(leap.axis, dir).normalize();
        p = { ...p, y: Math.sin(u * Math.PI) * leap.high, al: 1.9, ar: 1.9, rx: 0.25 * Math.cos(u * Math.PI) };
        if (u === 1) leap = null;
      } else if (far > 0.75 && !roam) {
        // Ficou longe: vai de pulo.
        const axis = V(0, 0, 0).crossVectors(dir, goal); if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0).cross(dir); axis.normalize();
        leap = { t: 0, from: dir.clone(), axis, angle: far, high: 0.05 + far * 0.13, dur: 0.55 + far * 0.35 };
      } else if (act.name !== 'leap' && !(talk && far < 0.4) && far > (walking ? 0.03 : 0.09)) {
        walking = true; const speed = mix(0.12, 0.2, spirit) * (wet > 0.5 ? 0.6 : 1) + Math.min(0.16, far * 0.35);
        toward(goal, dt, speed, 0.03); phase += dt * mix(8, 11, spirit) * (speed / 0.2); p = march(phase, spirit); actor.stride(phase, wet);
      } else { walking = busy = false; actor.rest(dt); }

      // Parado: olha pra gente, com um olhinho nele.
      if (!busy) { a.copy(eye).addScaledVector(tangent(his.copy(host.dir)), talk || nap ? 0 : 0.45); face(a, still ? 1 : Math.min(1, dt * 5)); }
      const sway = still ? 0 : Math.sin(t * 1.6 + 1.3), same = act.kind && kinds.includes(act.kind) && props[act.kind];
      let name = busy ? 'walk' : talk ? 'wave' : low ? 'hug' : same ? act.name : ECHO[act.name] || 'sit', q = still && act.held ? act.held : name === 'dance' ? act.t + 0.6 : clock;
      prop = !busy && !talk && same ? props[act.kind] : null;
      if (name === 'hug') { p = gesture('sit', p, q, sway, t); p.rx = 0.05; p.rz = side * (0.12 + sway * 0.02); p[side > 0 ? 'al' : 'ar'] = 1.5 + sway * 0.05; p[side > 0 ? 'ar' : 'al'] = 0.15; }
      else if (name !== 'walk') p = gesture(name, p, q, sway, t);
      const glad = joy > 0 && !leap; if (glad) p = hurray(t + 0.21, still);

      // Conversa de figurinha: um puxa assunto, o outro responde.
      if (!still && !busy && !glad && !talk && !nap) {
        wait -= dt;
        if (reply && (reply.t -= dt) < 0) { host.say(reply.icon); reply = null; }
        if (wait < 0) { const it = icon(low); actor.say(it); wait = 7 + rnd() * 5; if (!act.icon || act.t > 3.2) reply = { t: 2, icon: low ? '💛' : LAUGH[turn % LAUGH.length] }; }
      }

      const h = height(dir); wet += ((h < 0.004 && !leap ? 1 : 0) - wet) * Math.min(1, dt * 8);
      float.visible = wet > 0.05; float.scale.setScalar(Math.max(0.01, wet));
      actor.play(dt, t + 1.7, { p, q, sway, act: { name, prop }, fresh: Math.max(0.6, own), joy, lift: wet * (0.012 + sway * 0.004), mute: !!talk });
      const plank = things.find(o => o.lift && o.lift < 0.04 && o.info.dir.dot(dir) > 0.968), up = plank ? plank.lift : 0;
      floor += (up - floor) * (still ? 1 : Math.min(1, dt * 9));
      stand(root, Math.max(0, h) + floor);
    },
  };
};
