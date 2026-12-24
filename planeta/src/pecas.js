// As peças do planeta: casa e plantas. Quem mora nele está em morador.js; o que a pessoa gosta, em cantinhos.js. Tudo feito de formas simples, com a base em y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const { CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, SphereGeometry } = THREE;
// Peça miúda gasta menos triângulos.
export const box = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 0.09 ? 1 : 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (top, bottom, h, n = 20) => new CylinderGeometry(top, bottom, h, n);
export const ball = (r, w = 14, h = 10) => new SphereGeometry(r, w, h);

const matrix = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), vec = new THREE.Vector3(), size = new THREE.Vector3();
// Pinta uma forma e a põe no lugar; várias formas pintadas viram uma peça só.
export const part = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.applyMatrix4(matrix.compose(vec.set(...pos), quat.setFromEuler(euler.set(rot[0], rot[1], rot[2], rot[3] || 'XYZ')), Array.isArray(scale) ? size.set(...scale) : size.setScalar(scale)));
  const c = new THREE.Color(color), n = g.attributes.position.count, data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
};
export const join = parts => mergeGeometries(parts);

export const paint = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
export const solid = (material, ...parts) => {
  const mesh = new THREE.Mesh(join(parts), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
export const group = (...items) => new THREE.Group().add(...items.filter(Boolean));

export const prism = (w, h, d) => {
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
  // A carta da semana espia pela portinha, com selo de coração.
  const letter = solid(mat, part(box(0.044, 0.031, 0.005, 0.0015), '#fff6e6'), part(box(0.03, 0.0035, 0.0062, 0.001), '#f1cfa8', [-0.009, 0.009, 0], [0, 0, -0.5]), part(box(0.03, 0.0035, 0.0062, 0.001), '#f1cfa8', [0.009, 0.009, 0], [0, 0, 0.5]), part(ball(0.0062, 12, 8), '#ff5f7e', [0, 0.0015, 0.003], [0, 0, 0], [1, 1, 0.5]));
  letter.position.set(0, 0.196, 0.062); letter.rotation.set(-0.35, 0, 0.16); letter.visible = false;
  return Object.assign(group(base, flag, letter), { flag, letter });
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

// Nuvenzinha de chuva: aparece em cima da casa quando a saudade aperta.
export const RAIN = 26;
export const gloom = () => {
  const puff = new THREE.Mesh(cloud(), new THREE.MeshStandardMaterial({ color: '#8d86b8', roughness: 1 }));
  puff.scale.set(1.15, 0.95, 1.1); puff.castShadow = true;
  const rain = new THREE.InstancedMesh(new CapsuleGeometry(0.0028, 0.026, 3, 6), new THREE.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.85 }), RAIN);
  rain.frustumCulled = false;
  return Object.assign(group(puff, rain), { rain });
};
