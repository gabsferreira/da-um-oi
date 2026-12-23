// As peças do planeta: casa, objetos, plantas e o morador. Tudo feito de formas simples, com a base em y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const { BoxGeometry, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, SphereGeometry, TorusGeometry } = THREE;
const box = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (top, bottom, h, n = 20) => new CylinderGeometry(top, bottom, h, n);
const ball = (r, w = 14, h = 10) => new SphereGeometry(r, w, h);

const matrix = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), vec = new THREE.Vector3(), size = new THREE.Vector3();
// Pinta uma forma e a põe no lugar; várias formas pintadas viram uma peça só.
const part = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.applyMatrix4(matrix.compose(vec.set(...pos), quat.setFromEuler(euler.set(...rot)), Array.isArray(scale) ? size.set(...scale) : size.setScalar(scale)));
  const c = new THREE.Color(color), n = g.attributes.position.count, data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
};
const join = parts => mergeGeometries(parts);

export const paint = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
const solid = (material, ...parts) => {
  const mesh = new THREE.Mesh(join(parts), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
const group = (...items) => new THREE.Group().add(...items.filter(Boolean));

const prism = (w, h, d) => {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  return new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }).translate(0, 0, -d / 2);
};

// ---------- casa ----------
export const house = (mat, tone) => {
  const roof = '#0d5c44';
  const body = solid(mat,
    part(box(0.32, 0.25, 0.27, 0.02), '#fff6e6', [0, 0.125, 0]),
    part(prism(0.3, 0.15, 0.255), '#fff6e6', [0, 0.235, 0]),
    part(box(0.255, 0.032, 0.36, 0.014), roof, [-0.1, 0.318, 0], [0, 0, 0.76]),
    part(box(0.255, 0.032, 0.36, 0.014), roof, [0.1, 0.318, 0], [0, 0, -0.76]),
    part(cyl(0.021, 0.021, 0.362, 14), roof, [0, 0.4, 0], [Math.PI / 2, 0, 0]),
    part(box(0.062, 0.15, 0.062), '#d9798a', [0.095, 0.4, -0.06]),
    part(box(0.078, 0.022, 0.078), '#fff6e6', [0.095, 0.48, -0.06]),
    part(box(0.1, 0.155, 0.02), tone, [-0.055, 0.078, 0.136]),
    part(ball(0.0085), '#ffc83d', [-0.024, 0.075, 0.15]),
    part(box(0.13, 0.02, 0.07), '#d8cbb4', [-0.055, 0.01, 0.165]),
    part(box(0.098, 0.1, 0.014), '#ffffff', [0.08, 0.135, 0.135]),
    part(box(0.014, 0.1, 0.098), '#ffffff', [0.16, 0.135, 0.0]),
    part(box(0.014, 0.1, 0.098), '#ffffff', [-0.16, 0.135, 0.0]),
    part(box(0.11, 0.028, 0.035), '#d9798a', [0.08, 0.078, 0.152]),
  );
  const windows = new THREE.Mesh(join([
    part(box(0.034, 0.036, 0.008, 0.003), '#ffffff', [0.06, 0.157, 0.143]), part(box(0.034, 0.036, 0.008, 0.003), '#ffffff', [0.1, 0.157, 0.143]),
    part(box(0.034, 0.036, 0.008, 0.003), '#ffffff', [0.06, 0.114, 0.143]), part(box(0.034, 0.036, 0.008, 0.003), '#ffffff', [0.1, 0.114, 0.143]),
    ...[-1, 1].flatMap(s => [part(box(0.008, 0.08, 0.036, 0.003), '#ffffff', [0.168 * s, 0.135, 0.021]), part(box(0.008, 0.08, 0.036, 0.003), '#ffffff', [0.168 * s, 0.135, -0.021])]),
    part(cyl(0.026, 0.026, 0.01, 18), '#ffffff', [0, 0.3, 0.139], [Math.PI / 2, 0, 0]),
  ]), new THREE.MeshBasicMaterial());
  // Trepadeira: toma conta da casa quando ninguém aparece.
  const leaf = (x, y, z, s) => part(new IcosahedronGeometry(0.036, 1), (x * 97 + y * 71) % 0.02 > 0.01 ? '#5f7a3a' : '#7a8a42', [x, y, z], [x * 9, y * 7, 0], [s, s, s * 0.6]);
  const vines = solid(mat,
    leaf(-0.145, 0.03, 0.14, 1.3), leaf(-0.15, 0.09, 0.14, 1.1), leaf(-0.14, 0.15, 0.142, 0.95), leaf(-0.15, 0.205, 0.142, 0.8), leaf(-0.115, 0.24, 0.146, 0.7),
    leaf(0.145, 0.03, 0.14, 1.4), leaf(0.15, 0.085, 0.142, 1), leaf(0.022, 0.04, 0.145, 0.9), leaf(0.075, 0.03, 0.155, 1.2),
    leaf(-0.17, 0.05, 0.07, 1.3), leaf(-0.17, 0.12, 0.09, 1), leaf(0.17, 0.05, 0.08, 1.3), leaf(0.17, 0.05, -0.08, 1.4), leaf(0.172, 0.13, -0.1, 1),
    leaf(-0.17, 0.05, -0.08, 1.4), leaf(0, 0.04, -0.145, 1.5), leaf(0.09, 0.1, -0.142, 1.2), leaf(-0.09, 0.07, -0.142, 1.3),
    leaf(0.17, 0.262, 0.14, 0.9), leaf(0.13, 0.31, 0.15, 0.8), leaf(-0.18, 0.258, 0.1, 0.9));
  const g = group(body, windows, vines);
  return Object.assign(g, { windows, vines });
};

export const mailbox = mat => {
  const flag = solid(mat, part(box(0.012, 0.07, 0.012, 0.004), '#a3272f', [0, 0.035, 0]), part(box(0.012, 0.03, 0.045, 0.004), '#a3272f', [0, 0.06, 0.02]));
  flag.position.set(0.04, 0.17, 0.005);
  const base = solid(mat,
    part(box(0.022, 0.15, 0.022, 0.006), '#8a6242', [0, 0.075, 0]),
    part(box(0.07, 0.05, 0.11), '#ffc83d', [0, 0.17, 0]),
    part(cyl(0.035, 0.035, 0.11, 18), '#ffc83d', [0, 0.194, 0], [Math.PI / 2, 0, 0]),
    part(box(0.046, 0.034, 0.006, 0.002), '#8a5a12', [0, 0.18, 0.055]));
  return Object.assign(group(base, flag), { flag });
};

export const cake = mat => {
  const g = solid(mat,
    part(cyl(0.1, 0.1, 0.012, 28), '#ffffff', [0, 0.006, 0]),
    part(cyl(0.078, 0.078, 0.06, 28), '#ffb3bf', [0, 0.042, 0]),
    part(cyl(0.08, 0.08, 0.016, 28), '#fff6e6', [0, 0.078, 0]),
    part(cyl(0.05, 0.05, 0.045, 24), '#d9798a', [0, 0.106, 0]),
    part(cyl(0.052, 0.052, 0.014, 24), '#fff6e6', [0, 0.133, 0]),
    ...[-0.024, 0, 0.024].map(x => part(cyl(0.005, 0.005, 0.045, 8), '#0d5c44', [x, 0.16, 0])));
  const flames = new THREE.Mesh(join([-0.024, 0, 0.024].map(x => part(ball(0.009, 8, 6), '#ffb52e', [x, 0.193, 0], [0, 0, 0], [1, 1.6, 1]))), new THREE.MeshBasicMaterial({ vertexColors: true }));
  return group(g, flames);
};

export const balloons = () => {
  const g = new THREE.Group(), string = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 });
  const spots = [[-0.13, 0.42, 0.02, '#d9364f'], [0.02, 0.54, -0.02, '#ffc83d'], [0.15, 0.4, 0.03, '#0d8a64'], [-0.05, 0.36, 0.1, '#ffffff'], [0.09, 0.32, -0.08, '#7a5cd6']];
  for (const [x, y, z, color] of spots) {
    const b = new THREE.Mesh(join([part(ball(0.072, 20, 16), color, [0, 0, 0], [0, 0, 0], [1, 1.18, 1]), part(new ConeGeometry(0.016, 0.022, 8), color, [0, -0.09, 0])]),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }));
    b.castShadow = true;
    b.position.set(x, y, z);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(x * 0.6, y * 0.45, z * 0.6), new THREE.Vector3(x, y - 0.1, z)]), string);
    g.add(b, line);
  }
  return g;
};

// ---------- objetos: o que a pessoa gosta ----------
const signTexture = text => {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 288 }), x = c.getContext('2d');
  x.fillStyle = '#fff6e6'; x.fillRect(0, 0, 512, 288);
  x.fillStyle = '#14241d'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let px = 84, lines;
  do {
    px -= 4; x.font = `700 ${px}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    lines = text.split(/\s+/).reduce((ls, w) => { const last = ls.at(-1); if (last && x.measureText(`${last} ${w}`).width < 440) ls[ls.length - 1] = `${last} ${w}`; else ls.push(w); return ls; }, []);
  } while (px > 24 && (lines.length * px * 1.1 > 240 || lines.some(l => x.measureText(l).width > 450)));
  lines.forEach((l, i) => x.fillText(l, 256, 144 + (i - (lines.length - 1) / 2) * px * 1.1, 470));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

const THINGS = {
  disco: mat => {
    const record = solid(mat,
      part(cyl(0.1, 0.1, 0.008, 36), '#1c1a20'), part(cyl(0.075, 0.075, 0.0095, 36), '#34303a'), part(cyl(0.07, 0.07, 0.0105, 36), '#1c1a20'),
      part(cyl(0.036, 0.036, 0.012, 24), '#ff7a59'), part(box(0.03, 0.002, 0.008, 0.001), '#ffffff', [0.016, 0.007, 0]));
    record.position.set(-0.025, 0.098, 0);
    const base = solid(mat, part(box(0.31, 0.075, 0.25, 0.016), '#a8683c', [0, 0.045, 0]), part(box(0.29, 0.012, 0.23, 0.005), '#f3dcb8', [0, 0.084, 0]),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => part(cyl(0.014, 0.012, 0.016, 10), '#3a2b22', [a * 0.12, 0.006, b * 0.095])),
      part(cyl(0.02, 0.02, 0.03, 16), '#e9e4da', [0.118, 0.1, -0.075]), part(box(0.012, 0.01, 0.13, 0.004), '#ffffff', [0.092, 0.118, -0.02], [0, 0.42, 0]),
      part(cyl(0.011, 0.011, 0.016, 12), '#ffc83d', [0.118, 0.097, 0.07]));
    return Object.assign(group(base, record), { spin: record });
  },
  pandeiro: mat => {
    const g = solid(mat,
      part(new TorusGeometry(0.115, 0.019, 10, 36), '#c0392f'), part(cyl(0.112, 0.112, 0.012, 32), '#fdf3df', [0, 0, 0.004], [Math.PI / 2, 0, 0]),
      part(cyl(0.05, 0.05, 0.014, 28), '#f0dcb4', [0, 0, 0.005], [Math.PI / 2, 0, 0]),
      ...Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.5; return part(cyl(0.022, 0.022, 0.012, 14), '#ffc83d', [Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0], [Math.PI / 2 - 0.0, 0, a]); }));
    g.position.y = 0.128; g.rotation.x = -0.28;
    return group(g);
  },
  caneca: mat => group(solid(mat,
    part(cyl(0.135, 0.12, 0.014, 32), '#ffffff', [0, 0.008, 0]), part(new LatheGeometry([[0.0, 0.015], [0.07, 0.015], [0.085, 0.04], [0.09, 0.15], [0.096, 0.155], [0.1, 0.15], [0.098, 0.145]].map(([x, y]) => new THREE.Vector2(x, y)), 32), '#e8604c'),
    part(cyl(0.089, 0.089, 0.004, 28), '#5b351f', [0, 0.142, 0]), part(new TorusGeometry(0.04, 0.012, 10, 20), '#e8604c', [0.105, 0.09, 0]))),
  vaso: mat => group(solid(mat, part(new LatheGeometry([[0, 0], [0.055, 0], [0.095, 0.06], [0.1, 0.11], [0.055, 0.175], [0.046, 0.2], [0.066, 0.225], [0.054, 0.222], [0.034, 0.19]].map(([x, y]) => new THREE.Vector2(x, y)), 32), '#cf7046'),
    part(new TorusGeometry(0.0985, 0.007, 8, 32), '#fff6e6', [0, 0.095, 0], [Math.PI / 2, 0, 0]), part(new TorusGeometry(0.092, 0.007, 8, 32), '#2f6f8f', [0, 0.125, 0], [Math.PI / 2, 0, 0]))),
  dados: mat => {
    const pip = (x, y, z) => part(ball(0.0115, 8, 6), '#14241d', [x, y, z]);
    const die = (color, dots, at, rot) => { const m = solid(mat, part(box(0.12, 0.12, 0.12, 0.022), color), ...dots); m.position.set(...at); m.rotation.set(...rot); return m; };
    const front = [[0, 0], [-0.03, 0.03], [0.03, -0.03]].map(([x, y]) => pip(x, y, 0.058)), top = [[-0.028, -0.028], [0.028, 0.028], [-0.028, 0.028], [0.028, -0.028]].map(([x, z]) => pip(x, 0.058, z)), side = [pip(0.058, 0.02, -0.02), pip(0.058, -0.02, 0.02)];
    return group(die('#ffffff', [...front, ...top, ...side], [-0.055, 0.06, 0.02], [0, 0.4, 0]), die('#ffc83d', [pip(0, 0, 0.058), ...[[-0.028, 0], [0.028, 0]].map(([x, z]) => pip(x, 0.058, z)), pip(0.058, 0, 0)], [0.09, 0.06, -0.035], [0, -0.35, 0]),
      solid(mat, part(cyl(0.032, 0.036, 0.016, 18), '#d9364f', [0.06, 0.01, 0.1]), part(cyl(0.012, 0.026, 0.055, 16), '#d9364f', [0.06, 0.04, 0.1]), part(ball(0.022), '#d9364f', [0.06, 0.08, 0.1])));
  },
  barraca: mat => group(solid(mat, part(prism(0.3, 0.2, 0.28), '#f08a3c', [0, 0.008, 0]), part(prism(0.13, 0.125, 0.008), '#5a2f1c', [0, 0.01, 0.15]),
    part(cyl(0.007, 0.007, 0.05, 8), '#fff6e6', [0, 0.225, 0.145]), part(box(0.05, 0.028, 0.006, 0.002), '#0d5c44', [0.026, 0.238, 0.145]),
    part(new ConeGeometry(0.028, 0.055, 8), '#ffb52e', [0.13, 0.04, 0.2]), ...[0, 1, 2].map(i => part(cyl(0.01, 0.01, 0.08, 8), '#8a6242', [0.13, 0.012, 0.2], [Math.PI / 2, 0, i * 1.05])))),
  claquete: mat => {
    const stripes = tilt => [0, 1, 2, 3].map(i => part(box(0.034, 0.036, 0.021, 0.002), '#ffffff', [-0.09 + i * 0.062, 0, 0.001], [0, 0, tilt]));
    const arm = solid(mat, part(box(0.26, 0.034, 0.019, 0.004), '#1c1a20', [0, 0, 0]), ...stripes(0));
    arm.position.set(0.012, 0.236, 0); arm.rotation.z = 0.3;
    const board = solid(mat, part(box(0.26, 0.15, 0.018, 0.008), '#1c1a20', [0, 0.085, 0]), part(box(0.26, 0.034, 0.019, 0.004), '#1c1a20', [0, 0.176, 0]), ...[0, 1, 2, 3].map(i => part(box(0.034, 0.036, 0.021, 0.002), '#ffffff', [-0.09 + i * 0.062, 0.176, 0.001])),
      ...[0.13, 0.09, 0.05].map((y, i) => part(box(i ? 0.21 : 0.15, 0.005, 0.004, 0.001), '#cfcbd6', [i ? 0 : -0.03, y, 0.01])), part(box(0.24, 0.02, 0.09, 0.006), '#8a6242', [0, 0.01, 0]));
    return group(board, arm);
  },
  chegada: mat => group(solid(mat, ...[-1, 1].map(s => part(cyl(0.012, 0.014, 0.28, 12), '#ffffff', [s * 0.15, 0.14, 0])), ...[-1, 1].map(s => part(ball(0.018), '#ffc83d', [s * 0.15, 0.285, 0])),
    ...Array.from({ length: 20 }, (_, i) => part(new BoxGeometry(0.0285, 0.0285, 0.012), (i + Math.floor(i / 10)) % 2 ? '#1c1a20' : '#ffffff', [-0.128 + (i % 10) * 0.0285, 0.225 + Math.floor(i / 10) * 0.0285, 0])),
    part(box(0.3, 0.01, 0.05, 0.004), '#e8604c', [0, 0.006, 0]))),
  planta: mat => group(solid(mat, part(cyl(0.085, 0.062, 0.1, 24), '#cf7046', [0, 0.05, 0]), part(cyl(0.095, 0.095, 0.026, 24), '#b85c36', [0, 0.1, 0]),
    ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, out = 0.028 + (i % 3) * 0.018; return part(ball(0.03, 10, 8), i % 2 ? '#2f9a5f' : '#57b96a', [Math.cos(a) * out, 0.175 + (i % 4) * 0.022, Math.sin(a) * out], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55], [0.75, 2.5, 0.35]); }))),
  livro: mat => { const g = solid(mat, ...[-1, 1].flatMap(s => [part(box(0.15, 0.014, 0.2, 0.005), '#2f6f8f', [s * 0.073, 0.02, 0], [0, 0, s * 0.18]), part(box(0.138, 0.026, 0.185, 0.008), '#fff9ec', [s * 0.07, 0.037, 0], [0, 0, s * 0.18])]),
    ...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => part(box(0.09, 0.002, 0.007, 0.001), '#b9ae98', [s * 0.072, 0.052, -0.055 + i * 0.035], [0, 0, s * 0.18]))), part(box(0.014, 0.004, 0.24, 0.001), '#d9364f', [0, 0.035, 0.02]));
  g.rotation.x = 0.5; g.position.y = 0.05; return group(g, solid(mat, part(box(0.2, 0.07, 0.06), '#8a6242', [0, 0.03, -0.06]))); },
  bola: mat => { const dirs = new IcosahedronGeometry(1, 0).attributes.position, seen = new Set(), dots = [];
    for (let i = 0; i < dirs.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(dirs, i), key = v.toArray().map(n => n.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key); const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v)); dots.push(part(new CircleGeometry(0.034, 5), '#1c1a20', v.multiplyScalar(0.1).toArray(), [q.x, q.y, q.z])); }
    const g = solid(mat, part(ball(0.099, 28, 20), '#ffffff'), ...dots); g.position.y = 0.097; return Object.assign(group(g), {}); },
  presente: mat => group(solid(mat, part(box(0.17, 0.13, 0.17, 0.012), '#ffb3bf', [0, 0.066, 0]), part(box(0.186, 0.04, 0.186, 0.012), '#ff9fb0', [0, 0.142, 0]),
    part(box(0.034, 0.166, 0.19, 0.004), '#a3272f', [0, 0.083, 0]), part(box(0.19, 0.166, 0.034, 0.004), '#a3272f', [0, 0.083, 0]),
    ...[-1, 1].map(s => part(new TorusGeometry(0.03, 0.011, 8, 18), '#a3272f', [s * 0.031, 0.187, 0], [0, 0.35 * s, 0], [1, 0.8, 1])), part(ball(0.015), '#a3272f', [0, 0.175, 0]))),
  placa: (mat, text) => {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.163), new THREE.MeshStandardMaterial({ map: signTexture(text), roughness: 0.8 }));
    face.position.set(0, 0.2, 0.0145);
    return group(solid(mat, part(box(0.024, 0.2, 0.02, 0.005), '#8a6242', [0, 0.09, -0.008]), part(box(0.31, 0.183, 0.022, 0.01), '#a8683c', [0, 0.2, 0])), face);
  },
};
export const thing = (mat, kind, text) => (THINGS[kind] || THINGS.placa)(mat, text);

// ---------- plantas ----------
export const trunk = tree => part(cyl(0.013, 0.022, 0.15, 10), tree === 'florida' ? '#6b4634' : '#8a6242', [0, 0.06, 0]);
export const crown = tree => join(tree === 'pinheiro'
  ? [[0.1, 0.13, 0.14], [0.082, 0.12, 0.205], [0.058, 0.105, 0.268]].map(([r, h, y]) => part(new ConeGeometry(r, h, 14), '#ffffff', [0, y, 0]))
  : [[0, 0.195, 0, 0.088], [0.062, 0.165, 0.025, 0.06], [-0.06, 0.17, 0.018, 0.062], [0.012, 0.165, -0.06, 0.06], [0.01, 0.25, 0.012, 0.058]].map(([x, y, z, r]) => part(new IcosahedronGeometry(r, 3), '#ffffff', [x, y, z])));
export const flower = color => join([
  part(cyl(0.0032, 0.0042, 0.06, 5), '#3f8f4d', [0, 0.03, 0]),
  ...Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 2 / 5; return part(ball(0.0125, 7, 4), color, [Math.cos(a) * 0.0145, 0.062, Math.sin(a) * 0.0145], [0, -a, 0.25], [1, 0.45, 0.8]); }),
  part(ball(0.0095, 8, 6), color === '#ffc83d' ? '#c9742a' : '#ffc83d', [0, 0.066, 0])]);
const TAU_6 = Math.PI / 3;
export const weed = () => join(Array.from({ length: 6 }, (_, i) => {
  // Tufo fofo: folhas largas e arredondadas, abertas em leque.
  const a = i * TAU_6 + 0.3, long = 0.034 + (i % 3) * 0.009, tilt = i % 2 ? 0.75 : 0.4, out = Math.sin(tilt) * long * 0.8;
  return part(ball(1, 7, 5), ['#a9a657', '#8b9a52', '#bfae66'][i % 3], [Math.cos(a) * out, Math.cos(tilt) * long * 0.75, Math.sin(a) * out], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt], [0.0135, long, 0.0135]);
}));
export const lawn = () => join(Array.from({ length: 4 }, (_, i) => {
  const a = i * 1.57 + 0.4;
  return part(new ConeGeometry(0.006, 0.034, 4).translate(0, 0.017, 0), '#4fae5a', [Math.cos(a) * 0.007, -0.002, Math.sin(a) * 0.007], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]);
}));
export const mushroom = () => join([part(cyl(0.009, 0.012, 0.035, 10), '#f6ead2', [0, 0.017, 0]), part(new SphereGeometry(0.027, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#c65a4a', [0, 0.031, 0]), ...[[0.012, 0.052, 0.01], [-0.013, 0.05, 0.008], [0.002, 0.052, -0.014]].map(p => part(ball(0.0045, 6, 5), '#fff6e6', p))]);
export const stone = () => part(new IcosahedronGeometry(0.03, 2), '#e6dcc6', [0, 0, 0], [0, 0, 0], [1, 0.28, 0.85]);
export const cloud = () => join([[0, 0, 0, 0.1], [0.1, -0.015, 0.01, 0.075], [-0.1, -0.018, 0, 0.072], [0.045, 0.045, 0, 0.072], [-0.05, 0.035, 0.01, 0.068]].map(([x, y, z, r]) => part(new IcosahedronGeometry(r, 3), '#ffffff', [x, y, z], [0, 0, 0], [1, 0.8, 0.9])));
export const petal = () => part(ball(0.014, 6, 5), '#ffffff', [0, 0, 0], [0, 0, 0], [1, 0.3, 0.7]);

export const paperPlane = () => {
  const p = [[0, 0, 0.11], [-0.075, 0.018, -0.08], [-0.012, 0.012, -0.08], [0, 0, 0.11], [0.012, 0.012, -0.08], [0.075, 0.018, -0.08], [0, 0, 0.11], [-0.012, 0.012, -0.08], [0, -0.04, -0.08], [0, 0, 0.11], [0, -0.04, -0.08], [0.012, 0.012, -0.08]];
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.25 }));
};

// ---------- morador ----------
export const dweller = (mat, tone) => {
  const dark = '#14241d';
  const body = new THREE.Group();
  const trunkMesh = solid(mat, part(new CapsuleGeometry(0.052, 0.07, 8, 20), tone, [0, 0.092, 0]), ...[-1, 1].map(s => part(ball(0.021), dark, [s * 0.024, 0.014, 0.012], [0, 0, 0], [1, 0.7, 1.35])),
    ...[-1, 1].map(s => part(ball(0.0095, 10, 8), '#ff8fa3', [s * 0.034, 0.113, 0.0415], [0, 0, 0], [1, 0.7, 0.4])), part(new TorusGeometry(0.0085, 0.0024, 6, 12, Math.PI), dark, [0, 0.114, 0.0515], [0.1, 0, Math.PI]));
  const eyes = new THREE.Mesh(join([-1, 1].map(s => part(ball(0.0072, 10, 8), dark, [s * 0.02, 0, 0.0475], [0, 0, 0], [1, 1.25, 0.6]))), mat);
  eyes.position.y = 0.128;
  const arm = s => { const a = solid(mat, part(new CapsuleGeometry(0.0135, 0.04, 6, 10).translate(0, -0.03, 0), tone)); a.position.set(s * 0.05, 0.098, 0); return a; };
  const left = arm(-1), right = arm(1);
  body.add(trunkMesh, eyes, left, right);
  return Object.assign(group(body), { body, eyes, left, right });
};

export const zed = () => {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d');
  x.font = '800 54px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText('z', 32, 30);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return [0, 1, 2].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })));
};
