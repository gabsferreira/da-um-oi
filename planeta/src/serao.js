// As miudezas do dia dentro de casa: o vapor da caneca e o teatro de sombras na parede. O que combina com cada hora está em rotina.js (ROOM).
import * as THREE from 'three';
import { smooth } from './receita.js';
import { ball, group } from './pecas.js';

const TAU = Math.PI * 2;
// Luz que soma sem mexer no fundo, que é transparente.
const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const sheet = (size, paint) => { const c = Object.assign(document.createElement('canvas'), { width: size, height: size }); paint(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Fumacinha de bebida quente. Mora dentro da caneca e sobe devagar.
export const createSteam = still => {
  const map = sheet(48, x => { const g = x.createRadialGradient(24, 24, 1, 24, 24, 23); g.addColorStop(0, '#ffffffe0'); g.addColorStop(0.5, '#ffffff60'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); });
  const all = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, ...GLOW })); s.renderOrder = 3; return s; });
  const tick = t => {
    all.forEach((s, i) => { const u = still ? (i + 0.6) / 4 : (t * 0.34 + i / 4) % 1; s.position.set(Math.sin(t * 1.6 + i * 2.2 + u * 3) * 0.005 * u, 0.018 + u * 0.05, 0); s.scale.setScalar(0.013 + u * 0.02); s.material.opacity = smooth(0, 0.2, u) * (1 - u) * 0.5; });
  };
  // Uma figurinha nova nasce com 1 de tamanho, que aqui é o planeta inteiro: sem este primeiro ajuste, a caneca aparecia num clarão.
  tick(0);
  return { root: group(...all), tick };
};

// Os bichos de sombra, em duas poses cada: o desenho é um buraco na luz.
const oval = (x, cx, cy, rx, ry, turn = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, turn, 0, TAU); x.fill(); };
const SHAPES = {
  coelho: (x, k) => { oval(x, 96, 124, 36, 31); oval(x, 78, 70, 11, 36, -0.16 - k * 0.12); oval(x, 112 + k * 9, 72 + k * 5, 11, 36, 0.2 + k * 0.55); oval(x, 118, 160, 26, 18, 0.4); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff3d6'; oval(x, 82, 118, 4.5, 5.5); },
  passarinho: (x, k) => { oval(x, 96, 106, 13, 24); oval(x, 96, 76, 12, 12); for (const s of [-1, 1]) { oval(x, 96 + s * 33, 98 - k * 20, 32, 11, s * (0.2 - k * 0.75)); oval(x, 96 + s * 56, 104 - k * 42, 18, 7, s * (0.6 - k * 1.1)); } oval(x, 88, 134, 6, 15, 0.3); oval(x, 104, 134, 6, 15, -0.3); },
  cachorro: (x, k) => { oval(x, 104, 104, 36, 28); oval(x, 66, 112 - k * 2, 30, 11, 0.08); oval(x, 68, 126 + k * 9, 25, 7, -0.1 - k * 0.3); oval(x, 124, 74, 10, 24, 0.35 + k * 0.12); oval(x, 122, 148, 20, 26, -0.2); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff3d6'; oval(x, 95, 94, 4.5, 5.5); },
};
const NAMES = Object.keys(SHAPES);

// O teatro: uma roda de luz na parede da esquerda e uma lanterninha no chão. É montado na primeira vez que ele brinca.
export const createShadows = still => {
  const film = NAMES.map(n => [0, 1].map(k => sheet(192, x => {
    const g = x.createRadialGradient(96, 96, 20, 96, 96, 94); g.addColorStop(0, '#fff3d6'); g.addColorStop(0.82, '#ffe2ab'); g.addColorStop(0.93, '#ffcf8a90'); g.addColorStop(1, '#ffcf8a00');
    x.fillStyle = g; x.fillRect(0, 0, 192, 192); x.globalCompositeOperation = 'destination-out'; x.filter = 'blur(1.2px)'; x.fillStyle = '#000'; SHAPES[n](x, k);
  })));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.118, 40), new THREE.MeshBasicMaterial({ map: film[0][0], ...GLOW })); disc.rotation.y = Math.PI / 2; disc.position.set(-0.4962, 0.335, 0.362); disc.renderOrder = 2;
  const spark = new THREE.Mesh(ball(0.02, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe9b8' })), halo = new THREE.Mesh(ball(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffc46b', opacity: 0.22, ...GLOW })); halo.renderOrder = 3;
  const torch = group(spark, halo); torch.position.set(0.13, 0.034, 0.27);
  const root = group(disc, torch); root.visible = false;
  let k = 0, age = 0;
  return { root, update(dt, on) {
    k = still ? Number(on) : Math.max(0, Math.min(1, k + (on ? dt / 0.5 : -dt / 0.35))); root.visible = k > 0.01; if (!root.visible) { age = 0; return; }
    age += dt; const turn = still ? 0 : Math.floor(age / 4.8) % NAMES.length, u = still ? 1 : age % 4.8, open = smooth(0, 0.35, u) * smooth(4.8, 4.45, u);
    disc.material.map = film[turn][!still && Math.sin(age * 5.2) > 0.1 ? 1 : 0]; disc.material.opacity = 0.62 * k * (0.55 + 0.45 * open); disc.scale.setScalar(smooth(0, 1, k) * (0.94 + 0.06 * open)); torch.scale.setScalar(Math.max(0.01, k)); halo.material.opacity = 0.22 + (still ? 0 : Math.sin(age * 9) * 0.02);
  }, free() { for (const m of film.flat()) m.dispose(); } };
};
