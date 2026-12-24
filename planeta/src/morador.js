// Quem mora no planeta: a rotina e o caminho dele pela superfície. O corpo, as poses e as caras estão em ator.js.
import * as THREE from 'three';
import { clamp01, mix, smooth } from './receita.js';
import { HOLD, REST, USE, createActor, gesture, hurray, march } from './ator.js';
import { TOOLS, createStage } from './afazeres.js';
import { CHORES, chore, draw, suits } from './rotina.js';
import { angle, createFloat, createSteps } from './passos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// things: objetos do planeta com { dir, kind }. obstacles: [dir, raio]. near(x, z): ponto no quintal.
export const createDweller = ({ mat, tone, look = null, things, obstacles, height, near, mailbox, rnd, still }) => {
  const actor = createActor({ mat, tone, look, still, kind: things[0]?.info.kind, tools: { ...HOLD, ...TOOLS }, kinds: [...things.map(o => o.info.kind), ...Object.values(CHORES).map(c => c.prop)] }), { root, pose, props } = actor;
  let posing = false, hush = false;
  const float = createFloat(mat);
  root.add(float);

  const SIZE = 1.62;
  root.scale.setScalar(SIZE);
  const stage = createStage({ mat, tone, still, size: SIZE }), shed = stage.pool(); shed.position.set(0.05, 0, 0.04); shed.visible = false; root.add(shed);
  const dir = near(-0.2, 0.2), ahead = V(0, 0, 1), a = V(0, 0, 0), lastEye = V(0, 0, 1), { tangent, toward, stand } = createSteps({ dir, ahead, obstacles });
  let act = { name: 'idle', t: 0, dur: still ? 0 : 2 }, first = true, last = null, open = null, queue = [], joy = 0, wasLow = false, phase = 0, wet = 0, talk = 0, floor = 0;
  const night = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
  const using = (o, dur) => { const { kind } = o.info, name = USE[kind] || 'admire'; return { name, kind, cam: true, prop: props[kind], thing: o, dur, icon: kind }; };
  const start = next => { act = { t: 0, dur: 4, ...next }; if (act.icon) actor.say(act.icon); act.begin?.(); };
  const walk = (to, then) => { queue = [then].flat().filter(Boolean); start({ name: 'walk', to, dur: 22 }); };
  // Prefere o que está do lado que a pessoa está vendo.
  const seen = (list, at, eye, weight = () => 1) => { const front = list.filter(o => at(o).dot(eye) > 0.1); return draw(front.length && rnd() < 0.85 ? front : list, weight, rnd); };
  const yard = [[-0.2, 0.2], [0.2, 0.28], [0.0, 0.25], [-0.32, 0.1], [0.36, 0.06], [-0.1, 0.34]].map(([x, z]) => near(x, z));

  // Um canto livre pro afazer, perto de onde ele combina e do lado que a pessoa está vendo. A fogueira precisa de chão na frente.
  const berth = (c, eye) => {
    const home = near(...c.at), front = V(0, 0, 0);
    const cost = to => {
      let sum = angle(home, to) * 0.12 + Math.max(0, 0.15 - to.dot(eye)) * 4;
      front.copy(eye).addScaledVector(to, -eye.dot(to)).normalize().multiplyScalar(0.2).add(to).normalize();
      for (const [at, r] of obstacles) sum += Math.max(0, r + 0.05 - angle(to, at)) * 3 + (c.set === 'fogueira' ? Math.max(0, r + 0.06 - angle(front, at)) * 3 : 0);
      return sum;
    };
    return [home, ...yard, near(0.16, 0.36), near(0.3, 0.24)].map(to => [cost(to), to]).sort((p, q) => p[0] - q[0])[0][1];
  };
  // O afazer da hora: vai até o canto e faz. A carta termina com uma olhada na caixa de correio; o lampião, com um passeio.
  const busy = ({ hour, eye }, low) => {
    const key = last = chore({ hour, kinds: things.map(o => o.info.kind), low, last }, rnd), c = CHORES[key], to = berth(c, eye), it = { name: c.pose, chore: key, kind: key, prop: props[c.prop], set: c.set, cam: true, icon: c.icon, held: c.held, dur: still ? 9e9 : c.dur + rnd() * 4 };
    if (c.set) it.begin = () => { act.look = lastEye.clone(); };
    if (still) { dir.copy(to); start(it); return; }
    const stroll = at => ({ ...it, name: 'walk', carry: true, icon: null, to: near(...at), dur: 22 });
    walk(to, key === 'carta' ? [it, { name: 'walk', to: near(0.3, 0.12), dur: 22 }, { name: 'peek', look: mailbox, dur: 4, icon: 'carta' }] : key === 'lampiao' ? [stroll([-0.32, 0.1]), stroll([0.24, 0.26]), it] : it);
    if (key === 'lampiao') Object.assign(act, stroll(c.at), { icon: c.icon });
  };

  const choose = ctx => {
    const { fresh, eye, party, hour } = ctx, debut = first; first = false;
    if (posing && !queue.length) { start({ name: 'idle', cam: true, dur: 9e9 }); return; }
    if (queue.length) { start(queue.shift()); return; }
    if (still) { if (fresh >= 0.42 && hour && !party) busy(ctx, fresh < 0.8); else start({ name: fresh < 0.42 ? 'mope' : 'idle', cam: true, dur: 9e9 }); return; }
    const dice = rnd();
    if (fresh < 0.42) {
      if (dice < 0.7) walk(near(0.12, 0.26), { name: 'mope', cam: true, dur: 13 + rnd() * 6, icon: rnd() < 0.5 ? 'saudade' : 'chuva' });
      else walk(near(0.3, 0.1), { name: 'peek', look: mailbox, dur: 5, icon: 'carta' });
      return;
    }
    if (party && dice < 0.6) { walk(near(-0.12, 0.33), { name: 'dance', cam: true, dur: 9, icon: 'festa' }); return; }
    if (night() && dice < 0.85) { walk(near(-0.28, 0.16), { name: 'sleep', cam: true, dur: 40 }); return; }
    if (fresh < 0.8 && dice < 0.35) { walk(near(0.3, 0.12), [{ name: 'peek', look: mailbox, dur: 4.5, icon: 'carta' }, { name: 'sit', cam: true, dur: 6, icon: 'saudade' }]); return; }
    if (hour && (debut && !party ? rnd() < 0.7 : rnd() < (things.length ? 0.4 : 0.6))) { busy(ctx, fresh < 0.8); return; }
    if (things.length && dice < 0.78) {
      const o = seen(things, q => q.info.dir, eye, q => suits(q.info.kind, hour) ? 3 : 1);
      walk(o.stand, using(o, 9 + rnd() * 5));
      return;
    }
    if (dice < 0.88) { start({ name: 'wave', cam: true, dur: 3.4, icon: 'oi' }); return; }
    walk(seen(yard, q => q, eye), { name: rnd() < 0.5 ? 'sit' : 'idle', cam: true, dur: 5, icon: rnd() < 0.4 ? 'flor' : null });
  };

  const update = (dt, t, ctx) => {
    lastEye.copy(ctx.eye);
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
      const speed = mix(0.085, 0.2, spirit) * (wet > 0.5 || act.carry ? 0.6 : 1);
      if (toward(act.to, dt, speed)) act.t = 1e9;
      phase += dt * mix(6.5, 11, spirit);
      p = march(phase, spirit); if (act.carry) { p.arx = -1.35 + Math.sin(phase) * 0.06; p.ar = 0.32; }
      actor.stride(phase, wet);
    } else {
      actor.rest(dt);
      if (act.look || act.cam) { tangent(a.copy(act.look && (!talk || act.set) ? act.look : ctx.eye)); ahead.lerp(a, still ? 1 : Math.min(1, dt * 5)); tangent(ahead); }
    }
    // Parado de propósito: a pose vale pelo gesto, sem ficar mexendo.
    const q = still && act.held ? act.held : act.t, sway = still ? 0 : Math.sin(t * 1.6);
    p = gesture(act.name, p, q, sway, t);
    if (joy > 0) {
      joy = Math.max(0, joy - dt);
      p = hurray(t, still);
      if (!joy) { queue = []; start(posing ? { name: 'idle', cam: true, dur: 9e9 } : { name: 'dance', cam: true, dur: 6, icon: 'oi' }); if (still) act = { name: 'idle', cam: true, t: 0, dur: posing ? 9e9 : 2 }; }
    } else if (act.t > act.dur) { if (act.prop) act.prop.visible = false; choose(ctx); }

    // Água no caminho: vai de boia.
    const h = height(dir); wet += ((h < 0.004 && act.name !== 'leap' ? 1 : 0) - wet) * Math.min(1, dt * 8);
    float.visible = wet > 0.05; float.scale.setScalar(Math.max(0.01, wet));
    actor.play(dt, t, { p, q, sway, act, fresh, joy, lift: wet * (0.012 + sway * 0.004), mute: !!talk || hush, calm: !!posing });
    // Palco e tapume contam desde a beirada; banco, só na hora de sentar.
    const here = act.thing || things.find(o => o.lift && o.lift < 0.04 && o.info.dir.dot(dir) > 0.968), up = here && (act.name !== 'walk' || here.lift < 0.04) ? here.lift : 0;
    floor += (up - floor) * (still ? 1 : Math.min(1, dt * 9));
    stand(root, Math.max(0, h) + floor);

    // O que aparece em volta dele enquanto dura o afazer.
    const live = act.chore && !joy && !posing && act.t < act.dur && (act.name !== 'walk' || act.carry), set = live && act.set || null;
    if (set !== open) { open = set; if (set) stage.open(set, dir, act.look, Math.max(0, h) + floor); else stage.close(); }
    stage.update(dt, t, ctx.eye);
    shed.visible = live && act.prop === props.lampiao;
    return { using: act.thing && act.t < act.dur ? act : null, chore: live ? act.chore : null };
  };
  return {
    root, stage: stage.root, dir, ahead, update,
    // O que ele está fazendo agora, pra quem veio de visita acompanhar.
    get doing() { return act; }, get joy() { return joy; }, say(icon) { if (!talk && !hush) actor.say(icon); },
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
      const was = act.name === 'walk' ? queue[0]?.kind || act.kind : act.kind, asleep = act.name === 'sleep' && act.t < act.dur;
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
    // Vai regar o canteiro das lembranças. Dormindo, ninguém acorda ele por causa disso.
    tend(at, bed) {
      if (pose.lie > 0.5 && act.name === 'sleep') return false;
      if (act.prop) act.prop.visible = false;
      joy = 0; actor.quiet();
      this.hop(at, wasLow ? { name: 'mope', look: bed, dur: 9 } : { name: 'water', look: bed, prop: props.planta, dur: 9 });
      return true;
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
