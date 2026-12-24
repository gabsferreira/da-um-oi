// As luas: gente da vida de cada amigo que ainda não mora no céu de quem usa. Giram devagar em volta do mundim, de olhinho fechado.
// Ficam no céu, não no chão: quem gira o planeta com o dedo não leva elas junto.
import * as THREE from 'three';
import { mix, smooth } from './receita.js';
import { ball, join, part } from './pecas.js';
import { halo as haloOf } from './estrelas.js';

const MAX = 8, TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
// Três voltas inclinadas. tilt: quanto a frente desce, pra não passar na cara de ninguém. roll: que ombro do planeta fica mais alto. turn: segundos por volta.
const RINGS = [{ far: 1.36, tilt: 0.62, roll: 0.5, turn: 84 }, { far: 1.42, tilt: 0.66, roll: -0.56, turn: -102 }, { far: 1.34, tilt: 0.95, roll: 0.08, turn: 126 }];
// Em que volta cada uma vai, e de onde começa.
const SEATS = [[0, 0.1], [1, 3.05], [0, 0.1 + TAU / 3], [1, 3.05 + TAU / 3], [2, 0.5], [0, 0.1 + TAU * 2 / 3], [1, 3.05 + TAU * 2 / 3], [2, 0.5 + Math.PI]];
// Com menos movimento elas não giram: ficam espalhadas pelo céu, dos lados da casa.
const REST = [[1.22, 0.66], [-1.22, 0.72], [-1, 1.14], [1.02, 1.08], [-1.32, 0.3], [0.7, 1.4], [-0.62, 1.42], [1.34, 0.26]];

export const seat = (i, t, still, out) => {
  if (still) return out.set(...REST[i % MAX], 0.1);
  const [r, start] = SEATS[i % MAX], { far, tilt, roll, turn } = RINGS[r], a = start + t / turn * TAU;
  const x = Math.cos(a) * far, y = -Math.sin(a) * Math.sin(tilt) * far, z = Math.sin(a) * Math.cos(tilt) * far;
  return out.set(x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll), z);
};
const eye = x => part(new THREE.TorusGeometry(0.15, 0.045, 6, 10, Math.PI), '#3d2c57', [x, 0.12, 0.93], [0, x * 0.9, Math.PI]);
const body = () => join([
  part(ball(1, 24, 18), '#ffffff'),
  ...[[-0.55, 0.62, 0.52, 0.2], [0.7, 0.5, 0.45, 0.13], [0.62, -0.62, 0.42, 0.17], [-0.2, -0.9, 0.3, 0.14], [0.2, 0.2, -0.95, 0.26], [-0.7, -0.1, -0.66, 0.2], [0.75, 0.1, -0.6, 0.16]].map(([x, y, z, s]) => part(ball(s, 10, 8), '#c3b9d6', [x * 0.93, y * 0.93, z * 0.93])),
  eye(-0.34), eye(0.34),
  part(new THREE.TorusGeometry(0.1, 0.038, 6, 10, Math.PI), '#3d2c57', [0, -0.16, 0.97], [0.12, 0, Math.PI]),
  ...[-0.56, 0.56].map(x => part(ball(0.13, 10, 8), '#ff9fb4', [x, -0.12, 0.78], [0, x, 0], [1, 0.75, 0.5])),
]);

export const createMoons = ({ still }) => {
  const mesh = new THREE.InstancedMesh(body(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: '#a493c9', emissiveIntensity: 0.12 }), MAX), halo = haloOf(MAX, [1, 1, 1]);
  mesh.frustumCulled = halo.frustumCulled = false; mesh.count = halo.count = 0;
  const root = new THREE.Group().add(halo, mesh), m = new THREE.Matrix4(), q = new THREE.Quaternion(), flat = new THREE.Quaternion(), e = new THREE.Euler(), at = V(0, 0, 0), size = V(1, 1, 1), tint = new THREE.Color();
  const pops = new Float32Array(MAX), grow = new Float32Array(MAX).fill(1);
  let list = [], time = 0, shown = 1;
  return {
    root,
    get count() { return list.length; },
    // list: [{ hue, small }]. born: a que acabou de chegar, que nasce crescendo.
    set(next, born = -1) {
      list = (next || []).slice(0, MAX); mesh.count = halo.count = list.length; pops.fill(0); grow.fill(1);
      list.forEach(({ hue }, i) => { mesh.setColorAt(i, tint.setHSL(hue / 360, 0.95, 0.8)); halo.setColorAt(i, tint.setHSL(hue / 360, 0.7, 0.55)); });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = halo.instanceColor.needsUpdate = true;
      // Quem chega começa pela frente, onde dá pra ver.
      if (born >= 0 && born < list.length && !still) { grow[born] = 0; time = this.front(born); }
    },
    // A hora em que a lua i está no começo da volta, do lado de cá.
    front(i) { const [r, start] = SEATS[i], { turn } = RINGS[r]; return ((r === 1 ? 2.75 : 0.35) - start) / TAU * turn; },
    where: (i, out) => seat(i, time, still, out),
    poke(i) { pops[i] = 1; },
    // near: a câmera chegou perto de alguém; as da frente saem do caminho.
    update(dt, t, dark, near = 0) {
      if (!list.length) return;
      time += still ? 0 : dt; shown = 1 - smooth(0.15, 0.8, near);
      list.forEach(({ small }, i) => {
        pops[i] = Math.max(0, pops[i] - dt / 1.1); grow[i] = Math.min(1, grow[i] + dt / 1.3);
        const pop = Math.sin(pops[i] * Math.PI), s = (small ? 0.072 : 0.09) * Math.max(1e-3, shown) * (1 + pop * 0.35) * (still ? 1 : mix(0.05, 1, smooth(0, 0.8, grow[i])) + Math.sin(grow[i] * Math.PI) * 0.3);
        seat(i, time, still, at); if (!still) at.y += Math.sin(t * 0.8 + i * 2) * 0.012;
        e.set(-0.12, still ? 0 : Math.sin(t * 0.4 + i * 1.7) * 0.3 + (1 - Math.cos(pops[i] * Math.PI)) * Math.PI, still ? 0 : Math.sin(t * 0.7 + i) * 0.12);
        mesh.setMatrixAt(i, m.compose(at, q.setFromEuler(e), size.setScalar(s)));
        halo.setMatrixAt(i, m.compose(at, flat, size.multiplyScalar(2.7)));
      });
      mesh.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
      mesh.material.emissiveIntensity = mix(0.2, 0.42, dark); halo.material.opacity = dark * 0.4; halo.visible = dark > 0.02;
    },
  };
};
