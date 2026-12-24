// Andar pela superfície: o caminho que contorna os obstáculos, a boia e o jeito de ficar em pé. Serve pra quem mora e pra quem visita.
import * as THREE from 'three';
import { smooth } from './receita.js';
import { part, solid } from './pecas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.dot(b))));

export const createFloat = mat => { const o = solid(mat, part(new THREE.TorusGeometry(0.075, 0.022, 10, 28), '#ff8fa3', [0, 0.02, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].map(i => part(new THREE.TorusGeometry(0.075, 0.0226, 10, 8, 0.5), '#ffffff', [0, 0.02, 0], [Math.PI / 2, 0, i * Math.PI / 2]))); o.visible = false; return o; };

// dir: onde está (um ponto na esfera). ahead: pra onde olha. Os dois mudam no lugar. obstacles: [dir, raio].
export const createSteps = ({ dir, ahead, obstacles }) => {
  const go = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), basis = new THREE.Matrix4();
  const tangent = v => v.addScaledVector(dir, -v.dot(dir)).normalize();
  return {
    tangent,
    // Um passo na direção de to, contornando o que estiver no caminho. Devolve true quando chegou.
    toward(to, dt, speed, near = 0.025) {
      const left = angle(dir, to);
      if (left < near) return true;
      tangent(go.copy(to));
      for (const [at, r] of obstacles) {
        const d = angle(dir, at), reach = r + 0.05;
        if (d > reach || to.dot(at) > Math.cos(r)) continue;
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
    },
    // Vira aos poucos pra olhar na direção de to.
    face(to, k) { tangent(a.copy(to)); ahead.lerp(a, k); tangent(ahead); },
    stand(root, up) {
      root.position.copy(dir).multiplyScalar(1 + up - 0.003);
      a.crossVectors(dir, ahead).normalize(); root.quaternion.setFromRotationMatrix(basis.makeBasis(a, dir, b.crossVectors(a, dir)));
    },
  };
};
