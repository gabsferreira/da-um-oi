// A placa na entrada: duas tábuas de madeira com o nome que o mundim ganhou, um passarinho em cima e florzinhas no pé.
import * as THREE from 'three';
import { ball, box, cyl, group, paint, part, solid } from './pecas.js';
import { signTexture } from './cantinhos.js';

// Do lado de cá do quintal, entre a árvore e o canteiro. TURN vira a placa pra quem chega.
export const GATE = [-0.37, 0.15];
export const TURN = -0.2;

export const createSign = ({ text, tone, near, height, stand, still }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, dir = near(...GATE), root = new THREE.Group(), WOOD = '#8a6242', top = 0.15;
  root.position.copy(dir).multiplyScalar(1 + height(dir) - 0.003); root.quaternion.copy(stand(dir, TURN));
  // O papel brilha um tiquinho por conta própria: dá pra ler de noite e contra a luz.
  const map = signTexture(text), face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1125), new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.32, roughness: 0.8 }));
  face.position.set(0, top, 0.0085);
  const board = group(solid(mats.nook, part(box(0.218, 0.13, 0.015, 0.008), '#b98352', [0, top, 0]), ...[-1, 1].map(s => part(ball(0.0048, 8, 6), '#ffc94a', [s * 0.101, top + 0.057, 0.007]))), face);
  root.add(solid(mats.nook, ...[-1, 1].flatMap(s => [part(cyl(0.0075, 0.009, 0.2, 10), WOOD, [s * 0.086, 0.1, -0.012]), part(ball(0.0115, 12, 8), tone, [s * 0.086, 0.204, -0.012])]),
    ...[[-0.1, 0.022, '#ff9db4'], [-0.07, 0.03, '#fff6e6'], [0.082, 0.028, '#ffd76b'], [0.108, 0.014, '#ff9db4']].flatMap(([x, z, c]) => [part(cyl(0.0018, 0.0022, 0.03, 6), '#4f9f5c', [x, 0.015, z]), part(ball(0.0085, 10, 7), c, [x, 0.032, z], [0, 0, 0], [1, 0.7, 1]), part(ball(0.0036, 8, 6), '#ffb52e', [x, 0.038, z])])));
  // O passarinho que mora na placa.
  const bird = solid(mats.nook, part(ball(0.0145, 14, 10), '#6aa8f0', [0, 0.013, 0], [0, 0, 0], [1.2, 1, 0.95]), part(ball(0.0095, 12, 9), '#6aa8f0', [0.011, 0.028, 0]), part(ball(0.008, 10, 8), '#fff6e6', [0.006, 0.011, 0.007]), part(ball(0.0034, 7, 5), '#ffb52e', [0.0215, 0.027, 0], [0, 0, 0], [1.5, 0.8, 0.8]), ...[-1, 1].map(s => part(ball(0.0017, 6, 5), '#2a1c2e', [0.0165, 0.0305, s * 0.0062])), part(box(0.018, 0.004, 0.009, 0.0018), '#4d86cf', [-0.021, 0.017, 0], [0, 0, -0.35]));
  bird.position.set(0.045, top + 0.064, 0); bird.rotation.y = -0.75; board.add(bird); root.add(board);
  let pop = 0, grow = 1;
  // Ninguém para na frente: o espaço guardado pega a placa e um pedaço do gramado diante dela.
  return { root, own: [root], mats, dir, block: [near(GATE[0] - 0.02, GATE[1] + 0.07), 0.17], spots: { placa: [root, 0.27] },
    born() { if (!still) grow = 0; }, poke() { pop = 1; },
    update(dt, t) {
      pop = Math.max(0, pop - dt / 1.2); grow = Math.min(1, grow + dt / 0.8);
      const u = grow - 1; root.scale.setScalar(Math.max(0.001, 1 + 2.7 * u ** 3 + 1.7 * u ** 2));
      if (still) return;
      board.rotation.z = Math.sin(pop * 13) * pop * 0.09;
      bird.position.y = top + 0.064 + Math.abs(Math.sin(pop * 9)) * pop * 0.035 + Math.max(0, Math.sin(t * 1.3)) ** 12 * 0.006;
      bird.rotation.z = Math.max(0, Math.sin(t * 0.9 + 1)) ** 10 * -0.35;
    } };
};
