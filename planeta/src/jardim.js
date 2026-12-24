// O jardim das lembranças: um canteiro de coração na frente da casa, com uma flor pra cada conversa anotada.
// A espécie e a cor de cada uma vêm de src/jardim.js, iguais às da página. Na saudade elas se curvam e desbotam, mas nenhuma some.
import * as THREE from 'three';
import { clamp01, mix, smooth } from './receita.js';
import { ball, cyl, paint, part, solid } from './pecas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i));
export const GARDEN = [-0.29, 0.41];

// O contorno do coração no chão, com a ponta virada pra quem olha.
const edge = a => [0.0078 * 16 * Math.sin(a) ** 3, -0.0078 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
// Doze lugares, do fundo pra frente, pra ninguém tapar ninguém. As primeiras flores pegam os melhores.
const PLACES = [[0, 0.012], [-0.046, -0.03], [0.046, -0.03], [0, 0.062], [-0.082, -0.058], [0.082, -0.058], [-0.05, 0.022], [0.05, 0.022], [-0.034, -0.078], [0.034, -0.078], [-0.09, -0.012], [0.09, -0.012]];

const petals = (n, r, w, long, c, tip = 0.25, from = 0, y = 0) => list(n, i => { const a = from + i * TAU / n; return part(ball(1, 8, 6), c, [Math.cos(a) * r, y, Math.sin(a) * r], [0, -a, tip], [long, 0.0042, w]); });
// A flor aberta olha pra cima; quem inclina pra frente é o cabo.
const HEADS = {
  margarida: c => [...petals(8, 0.0175, 0.0082, 0.0125, c), part(ball(0.0098, 10, 8), '#ffd24a', [0, 0.003, 0], [0, 0, 0], [1, 0.65, 1])],
  tulipa: c => [...list(5, i => { const a = i * TAU / 5; return part(ball(1, 10, 8), c, [Math.cos(a) * 0.0085, 0.012, Math.sin(a) * 0.0085], [0, -a, -0.16], [0.0085, 0.0205, 0.0115]); }), part(ball(0.0105, 10, 8), c, [0, 0.002, 0])],
  girassol: c => [...petals(13, 0.0225, 0.0068, 0.0125, c, 0.2), ...petals(13, 0.0185, 0.0055, 0.011, '#ffdc6b', 0.34, 0.24, 0.003), part(ball(0.0145, 14, 9), '#7a4526', [0, 0.0035, 0], [0, 0, 0], [1, 0.5, 1]), part(ball(0.0085, 12, 8), '#9a5c36', [0, 0.0085, 0], [0, 0, 0], [1, 0.45, 1])],
  pompom: c => { const light = `#${new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.34).getHexString()}`; return [part(ball(0.0215, 16, 12), c, [0, 0.009, 0]), ...list(26, i => { const u = 1 - (i + 0.5) / 19, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - u * u)); return part(ball(0.0062, 7, 5), i % 2 ? light : c, [Math.cos(a) * q * 0.0195, 0.009 + u * 0.0195, Math.sin(a) * q * 0.0195]); })]; },
  lavanda: c => { const light = `#${new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.3).getHexString()}`; return list(17, i => { const u = i / 16, a = i * 2.2, r = mix(0.0105, 0.001, u ** 1.6); return part(ball(mix(0.0074, 0.0042, u), 7, 5), i % 3 ? c : light, [Math.cos(a) * r, -0.014 + u * 0.055, Math.sin(a) * r]); }); },
};
const TALL = { margarida: 0.062, tulipa: 0.056, girassol: 0.082, pompom: 0.058, lavanda: 0.054 }, LEAN = { margarida: 0.62, tulipa: 0.14, girassol: 0.78, pompom: 0.2, lavanda: 0.1 };

const plant = (mat, { kind, tint }, i) => {
  const h = TALL[kind] * (1 + (i % 3) * 0.05), head = solid(mat, ...HEADS[kind](tint)), stalk = new THREE.Group(), g = new THREE.Group();
  head.position.set(0, h, 0.002); head.rotation.x = LEAN[kind];
  stalk.add(solid(mat, part(cyl(0.0027, 0.0036, h + 0.004, 7), '#4f9f5c', [0, h / 2, 0]), ...[-1, 1].map(s => part(ball(1, 8, 6), s > 0 ? '#63b56d' : '#55a862', [s * 0.0135, h * (s > 0 ? 0.36 : 0.24), 0.002], [0.2, 0, s * 0.62], [0.0145, 0.0026, 0.0062]))), head);
  g.add(stalk); g.rotation.y = Math.sin(i * 2.7) * 0.35;
  return Object.assign(g, { stalk, head, lean: LEAN[kind], pop: 0, grow: 1 });
};

export const createGarden = ({ flowers, near, height, stand, still, was = null }) => {
  const mats = { nook: paint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) }, dir = near(...GARDEN), root = new THREE.Group();
  root.position.copy(dir).multiplyScalar(1 + height(dir) - 0.002); root.quaternion.copy(stand(dir, -0.2));
  // O chão é redondo: cada coisa desce um tiquinho conforme se afasta do meio.
  const drop = (x, z) => -(x * x + z * z) * 0.5;
  const soil = new THREE.Shape(list(40, i => { const [x, z] = edge(i / 40 * TAU); return new THREE.Vector2(x * 0.96, -z * 0.96); }));
  root.add(solid(mats.nook, part(new THREE.ExtrudeGeometry(soil, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), '#7a4a34', [0, -0.008, 0], [-Math.PI / 2, 0, 0]),
    ...list(30, i => { const [x, z] = edge((i + 0.5) / 30 * TAU), r = 0.0105 + (i * 7 % 4) * 0.0011; return part(ball(r, 9, 7), ['#fff6e6', '#ffe3d6', '#f4ecff'][i % 3], [x * 1.06, 0.004 + drop(x, z), z * 1.06], [0, i, 0], [1.15, 0.8, 0.95]); }),
    ...list(9, i => { const a = i * 2.4, r = 0.02 + i * 0.0075; return part(ball(0.0042, 6, 5), i % 2 ? '#8f5a40' : '#693d2b', [Math.cos(a) * r, 0.0085, Math.sin(a) * r - 0.02]); })));
  // Um regador esquecido do lado, pronto pro próximo papo.
  const can = solid(mats.nook, part(cyl(0.021, 0.024, 0.036, 18), '#7fc4e8', [0, 0.019, 0]), part(new THREE.TorusGeometry(0.0215, 0.0026, 6, 20), '#5aa9d6', [0, 0.037, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.0165, 0.0028, 6, 16, Math.PI * 1.15), '#5aa9d6', [-0.02, 0.024, 0], [0, 0, 1.25]), part(cyl(0.0034, 0.005, 0.042, 8), '#5aa9d6', [0.034, 0.03, 0], [0, 0, -0.95]), part(cyl(0.0095, 0.0055, 0.008, 12), '#ffd66b', [0.053, 0.0435, 0], [0, 0, -0.95]));
  can.position.set(-0.118, -0.006, 0.072); can.rotation.y = 0.5; root.add(can);

  const spots = {}, beds = flowers.map((f, i) => {
    const [x, z] = PLACES[f.at], o = plant(mats.nook, f, f.at);
    o.position.set(x, 0.006 + drop(x, z), z); root.add(o); spots[`flor:${f.id}`] = [o, 0.155];
    return Object.assign(o, { memory: f.id });
  });
  const out = { root, own: [root], mats, dir, spots, beds,
    // Acabou de ser anotada: brota do chão.
    born(id) { const o = beds.find(b => b.memory === id); if (o && !still) o.grow = -0.35; },
    poke(key) { const o = spots[key]?.[0]; if (o) o.pop = 1; },
    update(dt, t, fresh) {
      const sad = 1 - smooth(0.16, 0.66, fresh);
      beds.forEach((o, i) => {
        o.pop = Math.max(0, o.pop - dt / 0.9); if (o.grow < 1) o.grow = Math.min(1, o.grow + dt / 1.1);
        const u = clamp01(o.grow), up = u < 1 ? u * (1 + Math.sin(u * Math.PI) * 0.45) : 1, p = still ? 0 : Math.sin((1 - o.pop) * Math.PI * 3) * o.pop * 0.18;
        o.scale.set(Math.max(1e-3, up * (1 - p * 0.5)), Math.max(1e-3, up * (1 + p)), Math.max(1e-3, up * (1 - p * 0.5)));
        o.stalk.rotation.set(sad * (0.42 + (i % 3) * 0.08), 0, still ? 0 : Math.sin(t * 1.15 + i * 1.3) * mix(0.065, 0.02, sad));
        o.head.rotation.x = o.lean + sad * 0.75;
      });
    } };
  if (was) for (const o of beds) { const old = was.beds.find(b => b.memory === o.memory); if (old) { o.grow = old.grow; o.pop = old.pop; } }
  return out;
};
