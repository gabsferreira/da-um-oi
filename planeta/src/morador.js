// Quem mora no planeta: a rotina e o caminho dele pela superfície. O corpo, as poses e as caras estão em ator.js.
import * as THREE from 'three';
import { clamp01, mix, smooth } from './receita.js';
import { part, solid } from './pecas.js';
import { REST, USE, createActor, gesture, hurray, march } from './ator.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// things: objetos do planeta com { dir, kind }. obstacles: [dir, raio]. near(x, z): ponto no quintal.
export const createDweller = ({ mat, tone, look = null, things, obstacles, height, near, mailbox, rnd, still }) => {
  const actor = createActor({ mat, tone, look, still, kind: things[0]?.info.kind, kinds: things.map(o => o.info.kind) }), { root, pose, props } = actor;
  let posing = false, hush = false;
  const float = solid(mat, part(new THREE.TorusGeometry(0.075, 0.022, 10, 28), '#ff8fa3', [0, 0.02, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].map(i => part(new THREE.TorusGeometry(0.075, 0.0226, 10, 8, 0.5), '#ffffff', [0, 0.02, 0], [Math.PI / 2, 0, i * Math.PI / 2]))); float.visible = false;
  root.add(float);

  const SIZE = 1.62;
  root.scale.setScalar(SIZE);
  const dir = near(-0.2, 0.2), ahead = V(0, 0, 1), go = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), basis = new THREE.Matrix4();
  let act = { name: 'idle', t: 0, dur: 2 }, queue = [], joy = 0, wasLow = false, phase = 0, wet = 0, talk = 0, floor = 0;
  const tangent = v => v.addScaledVector(dir, -v.dot(dir)).normalize();
  const night = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
  const using = (o, dur) => { const { kind } = o.info, name = USE[kind] || 'admire'; return { name, kind, cam: true, prop: props[kind], thing: o, dur, icon: kind }; };
  const start = next => { act = { t: 0, dur: 4, ...next }; if (act.icon) actor.say(act.icon); act.begin?.(); };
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
      p = march(phase, spirit);
      actor.stride(phase, wet);
    } else {
      actor.rest(dt);
      if (act.look || act.cam) { tangent(a.copy(act.look && !talk ? act.look : ctx.eye)); ahead.lerp(a, still ? 1 : Math.min(1, dt * 5)); tangent(ahead); }
    }
    // Parado de propósito: a pose vale pelo gesto, sem ficar mexendo.
    const q = still && act.held ? act.held : act.t, sway = still ? 0 : Math.sin(t * 1.6);
    p = gesture(act.name, p, q, sway, t);
    if (joy > 0) {
      joy = Math.max(0, joy - dt);
      p = hurray(t, still);
      if (!joy) { queue = []; start(posing ? { name: 'idle', cam: true, dur: 9e9 } : { name: 'dance', cam: true, dur: 6, icon: 'oi' }); if (still) act = { name: 'idle', cam: true, t: 0, dur: 9e9 }; }
    } else if (act.t > act.dur) { if (act.prop) act.prop.visible = false; choose(ctx); }

    // Água no caminho: vai de boia.
    const h = height(dir); wet += ((h < 0.004 && act.name !== 'leap' ? 1 : 0) - wet) * Math.min(1, dt * 8);
    float.visible = wet > 0.05; float.scale.setScalar(Math.max(0.01, wet));
    actor.play(dt, t, { p, q, sway, act, fresh, joy, lift: wet * (0.012 + sway * 0.004), mute: !!talk || hush, calm: !!posing });
    // Palco e tapume contam desde a beirada; banco, só na hora de sentar.
    const here = act.thing || things.find(o => o.lift && o.lift < 0.04 && o.info.dir.dot(dir) > 0.968), up = here && (act.name !== 'walk' || here.lift < 0.04) ? here.lift : 0;
    floor += (up - floor) * (still ? 1 : Math.min(1, dt * 9));
    root.position.copy(dir).multiplyScalar(1 + Math.max(0, h) - 0.003 + floor);
    a.crossVectors(dir, ahead).normalize(); root.quaternion.setFromRotationMatrix(basis.makeBasis(a, dir, b.crossVectors(a, dir)));

    return { using: act.thing && act.t < act.dur ? act : null };
  };
  return {
    root, dir, ahead, update,
    crown: actor.crown,
    get asleep() { return pose.lie > 0.5; }, set hush(on) { hush = on; },
    // Chapéu da época, emprestado por cima do que ele já usa. null devolve.
    wear: actor.wear,
    // Troca de roupa sem refazer o planeta.
    dress: actor.dress,
    // No espelho ele fica parado, de frente, até a pessoa terminar de escolher.
    // on: true no espelho, 'postal' no estúdio (o chapéu da época fica). then: o que ele faz quando chega lá.
    pose(on, at, then = { name: 'idle', cam: true, dur: 9e9 }) {
      if (posing === on) return;
      posing = on; actor.face(); joy = 0; actor.quiet(); queue = []; actor.lend(on !== true);
      if (act.prop) act.prop.visible = false;
      if (on) this.hop(at, then); else start({ name: 'idle', cam: true, dur: 1.5 });
    },
    // Troca a pose sem sair do lugar.
    act(then) { queue = []; joy = 0; start(then); },
    turn: actor.turn, twirl: actor.twirl,
    cheer(secs = 3.6) { joy = secs; queue = []; actor.quiet(); if (act.prop) act.prop.visible = false; act = { name: 'idle', cam: true, t: 0, dur: 9 }; },
    // Alguém tocou nele: para, olha e responde.
    meet(secs = 5) {
      const was = act.name === 'walk' ? queue[0]?.kind : act.kind, asleep = act.name === 'sleep' && act.t < act.dur;
      talk = secs; actor.quiet();
      if (act.name === 'walk' || act.name === 'idle') { queue = []; start({ name: wasLow ? 'mope' : 'wave', cam: true, dur: secs }); }
      else act.dur = Math.max(act.dur, act.t + secs);
      return { kind: was || null, asleep, low: wasLow };
    },
    // Pediram pra ver um cantinho: ele pula até lá e mostra como usa.
    visit(o) {
      if (act.prop) act.prop.visible = false;
      joy = 0; actor.quiet();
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
