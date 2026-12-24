// A cápsula do tempo: um recado enterrado no quintal, com fecho de coração. No dia de abrir a tampa pula e a luz escapa.
import * as THREE from 'three';
import { clamp01 } from './receita.js';
import { ball, cyl, paint, part, solid } from './pecas.js';
import { heartShape } from './amizade.js';

const TAU = Math.PI * 2, R = 0.046, UP = 0.026, GOLD = '#ffc94a';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
// Do outro lado da caixa de correio, onde ninguém pisa.
export const DIG = [0.36, 0.085];
// Pra que lado o fecho olha: entre a caixa de correio e o poste do varal.
export const TURN = -0.4;

export const createCapsule = ({ ready, tone, near, height, stand, still }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, dir = near(...DIG), root = new THREE.Group();
  root.position.copy(dir).multiplyScalar(1 + height(dir) - 0.003); root.quaternion.copy(stand(dir, TURN));
  const shade = (c, to, k) => `#${new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString()}`, shell = shade(tone, '#ffffff', 0.12), cream = '#fff4e0';
  // Terra remexida em volta, com umas pedrinhas e dois brotos.
  root.add(solid(mats.nook, part(ball(0.078, 22, 12), '#7a4a34', [0, -0.004, 0], [0, 0, 0], [1, 0.26, 1]),
    ...list(9, i => { const a = i * 2.4 + 0.4, r = 0.058 + (i % 3) * 0.009; return part(ball(0.0075 + (i % 3) * 0.002, 8, 6), ['#8f5a40', '#693d2b', '#a56d4d'][i % 3], [Math.cos(a) * r, 0.006, Math.sin(a) * r], [i, i, 0], [1.1, 0.8, 1]); }),
    ...[[-0.062, 0.034, 0.5], [0.066, 0.022, -0.6]].flatMap(([x, z, lean]) => [part(cyl(0.0022, 0.003, 0.024, 6), '#4f9f5c', [x, 0.018, z], [0, 0, lean * 0.3]), ...[-1, 1].map(s => part(ball(1, 8, 6), '#6fc27a', [x + s * 0.0085, 0.031, z], [0, 0, s * 0.6], [0.0095, 0.0026, 0.0058]))])));
  const body = new THREE.Group(), lid = new THREE.Group(), hinge = R * 0.98, rim = 0.034;
  body.rotation.set(0.14, 0, -0.24); body.position.y = UP;
  body.add(solid(mats.nook, part(cyl(R, R, 0.05, 28), shell, [0, rim - 0.025, 0]), part(new THREE.TorusGeometry(R, 0.0046, 8, 28), GOLD, [0, rim - 0.002, 0], [Math.PI / 2, 0, 0]),
    // Uma faixa de bolinhas em volta da casca.
    ...list(8, i => { const a = (i + 0.5) / 8 * TAU; return part(ball(0.0056, 8, 6), cream, [Math.cos(a) * R, rim - 0.021, Math.sin(a) * R], [0, 0, 0], 1); })));
  // Por dentro ela é só luz, com o recado enrolado.
  body.add(new THREE.Mesh(part(cyl(R * 0.9, R * 0.9, 0.002, 24), '#fff0a8', [0, rim + 0.0015, 0]), mats.lit));
  const note = solid(mats.nook, part(cyl(0.0085, 0.0085, 0.05, 12), cream, [0, 0.012, 0], [0, 0, 0.5]), part(cyl(0.0092, 0.0092, 0.007, 12), '#ff7f96', [0, 0.012, 0], [0, 0, 0.5]));
  note.position.y = rim; body.add(note);
  const dome = part(new THREE.SphereGeometry(R, 28, 12, 0, TAU, 0, Math.PI / 2), cream, [0, 0.002, hinge], [0, 0, 0], [1, 1.02, 1]);
  lid.add(solid(mats.nook, dome, part(cyl(R * 0.99, R * 0.99, 0.003, 28), '#e8d6ba', [0, 0.0015, hinge]), part(new THREE.TorusGeometry(R, 0.0046, 8, 28), GOLD, [0, 0.0045, hinge], [Math.PI / 2, 0, 0]),
    part(ball(0.0085, 12, 9), GOLD, [0, R * 1.05, hinge]), part(heartShape(0.0118), '#ff5f7e', [0, -0.001, hinge + R + 0.001], [0, 0, 0])));
  lid.position.set(0, rim, -hinge); body.add(lid);
  // No dia, faíscas sobem da fresta.
  const sparks = ready ? list(7, i => { const o = new THREE.Mesh(part(new THREE.OctahedronGeometry(0.0065), i % 2 ? '#ffe27a' : '#fff6cf'), mats.lit); o.phase = i / 7; o.turn = i * 2.4; body.add(o); return o; }) : [];
  root.add(body);
  let pop = 0, grow = 1, open = ready ? 0.3 : 0;
  return { root, own: [root], mats, dir, block: [dir, 0.07], spots: { capsula: [body, 0.13] },
    born() { if (!still) grow = -0.3; }, poke() { pop = 1; },
    update(dt, t) {
      pop = Math.max(0, pop - dt / 1.1); if (grow < 1) grow = Math.min(1, grow + dt / 0.9);
      const u = clamp01(grow), sink = 1 - u, jolt = still ? 0 : Math.sin((1 - pop) * TAU * 1.5) * pop;
      // Recém-chegada ela desce do alto, dá uma quicada e se ajeita na terra.
      body.position.y = UP + (u < 1 ? sink * sink * 0.32 : 0); body.visible = grow > 0;
      const beat = ready && !still ? Math.max(0, Math.sin(t * 2.6)) ** 3 : 0;
      body.scale.set(1 - jolt * 0.07 - beat * 0.02, 1 + jolt * 0.12 + beat * 0.05, 1 - jolt * 0.07 - beat * 0.02);
      body.rotation.z = -0.24 + (ready && !still ? Math.sin(t * 5.2) * 0.035 : 0) + jolt * 0.1;
      open += ((ready ? 0.3 + beat * 0.2 + (pop > 0 ? 0.75 : 0) : 0) - open) * Math.min(1, dt * 7);
      lid.rotation.x = -open; note.visible = ready;
      for (const o of sparks) { const k = still ? o.phase : (t * 0.32 + o.phase) % 1, r = R * (0.75 + k * 0.5); o.position.set(Math.cos(o.turn + k * 1.6) * r, rim + 0.012 + k * 0.13, Math.sin(o.turn + k * 1.6) * r); o.rotation.y = t * 2 + o.phase * 9; o.scale.setScalar(Math.sin(k * Math.PI) + 1e-3); }
    } };
};
