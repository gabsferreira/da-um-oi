// As estrelas das vontades realizadas: um arco dourado que sobe atrás do planeta. Nunca apagam.
import * as THREE from 'three';
import { clamp01, mix, random, smooth } from './receita.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), MAX = 24;
const shape = () => {
  const s = new THREE.Shape(), n = 10, at = i => { const a = i / n * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.55 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; };
  // Pontas arredondadas: a curva passa pelo meio de cada lado.
  const half = i => { const [a, b] = at(i), [c, d] = at(i + 1); return [(a + c) / 2, (b + d) / 2]; };
  s.moveTo(...half(-1)); for (let i = 0; i < n; i++) s.quadraticCurveTo(...at(i), ...half(i));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 5 });
  return g.center();
};

// Um halo de luz em volta de cada coisa que brilha, que aparece quando o céu escurece. Só soma cor: o céu fica atrás da tela, e mexer na transparência escureceria tudo.
export const halo = (max, [r, g, b]) => {
  const disc = new THREE.RingGeometry(0, 1, 24, 6), at = disc.attributes.position, glow = [];
  for (let i = 0; i < at.count; i++) { const k = (1 - Math.min(1, Math.hypot(at.getX(i), at.getY(i)))) ** 3.4; glow.push(k * r, k * g, k * b); }
  disc.setAttribute('color', new THREE.Float32BufferAttribute(glow, 3));
  return new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), max);
};

export const createStars = ({ seed, still }) => {
  const mesh = new THREE.InstancedMesh(shape(), new THREE.MeshStandardMaterial({ color: '#ffdc6b', emissive: '#ffbf2e', emissiveIntensity: 0.5, roughness: 0.45 }), MAX), light = halo(MAX, [1, 0.6, 0.18]);
  mesh.frustumCulled = light.frustumCulled = false; mesh.count = light.count = 0;
  const root = new THREE.Group().add(light, mesh);
  const r = random(seed + 303), m = new THREE.Matrix4(), q = new THREE.Quaternion(), face = new THREE.Quaternion(), turn = new THREE.Quaternion(), e = new THREE.Euler(), a = V(0, 0, 0), b = V(0, 0, 0), size = V(1, 1, 1);
  // Lugares fixos: do alto pros lados, sempre atrás da casa, pra não tapar nada.
  const spots = Array.from({ length: MAX }, (_, i) => {
    const side = ((0.5 + i * 0.618034) % 1 - 0.5) * 2, spin = side * 2.0, tilt = 0.62 + Math.abs(side) * 0.42 + (r() - 0.5) * 0.3, far = mix(1.62, 1.33, Math.abs(side)) + (r() - 0.5) * 0.08;
    return { at: V(Math.sin(spin) * Math.sin(tilt), Math.cos(tilt), -Math.cos(spin) * Math.sin(tilt)).multiplyScalar(far), s: 0.042 + r() * 0.016, late: r() * 6 };
  });
  let list = [], fly = null;
  return {
    root,
    get count() { return list.length; },
    // born: de onde a mais nova sai voando.
    set(next, born = null) { list = next.slice(-MAX); mesh.count = light.count = list.length; fly = born && !still && list.length ? { t: 0, from: born.clone() } : null; for (const p of spots) p.pop = 0; if (list.length) spots[list.length - 1].pop = born ? 1 : 0; },
    info: i => list[i], poke(i) { spots[i].pop = 1; },
    where(i, out) { return out.copy(spots[i].at); },
    get busy() { return !!fly; },
    // dark: quanto o céu está escuro, de 0 a 1.
    update(dt, t, view, dark) {
      if (!list.length) return;
      if (fly && (fly.t += dt / 1.5) >= 1) { fly = null; spots[list.length - 1].pop = 1; }
      face.copy(view).invert();
      for (let i = 0; i < list.length; i++) {
        const p = spots[i], last = fly && i === list.length - 1, u = last ? smooth(0, 1, fly.t) : 1;
        p.pop = Math.max(0, p.pop - dt / 0.9);
        b.copy(p.at); if (!still) b.multiplyScalar(1 + Math.sin(t * 0.7 + p.late) * 0.012);
        if (last) b.copy(a.copy(fly.from).lerp(p.at, u).normalize()).multiplyScalar(mix(fly.from.length(), p.at.length(), u) + Math.sin(u * Math.PI) * 0.22);
        e.set(0, still ? 0 : Math.sin(t * 0.9 + p.late) * 0.55 + (last ? (1 - u) * 12 : Math.sin(p.pop * Math.PI) * 3), still ? 0 : Math.sin(t * 0.6 + p.late) * 0.14);
        const glint = still ? 1 : 1 + Math.sin(t * 1.9 + p.late * 3) * 0.07;
        size.setScalar(p.s * glint * (1 + Math.sin(p.pop * Math.PI) * 0.5) * (last ? mix(0.7, 1.5, Math.sin(clamp01(fly.t) * Math.PI)) : 1));
        mesh.setMatrixAt(i, m.compose(b, q.copy(face).multiply(turn.setFromEuler(e)), size));
        light.setMatrixAt(i, m.compose(b, face, size.multiplyScalar(3.5)));
      }
      mesh.instanceMatrix.needsUpdate = light.instanceMatrix.needsUpdate = true;
      mesh.material.emissiveIntensity = mix(0.5, 1.05, dark); light.material.opacity = dark * 0.5; light.visible = dark > 0.02;
    },
  };
};
