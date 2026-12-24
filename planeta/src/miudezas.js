// Miudezas da casa: cada gosto e cada presente em tamanho de estante. Base em y = 0, mais ou menos 0.05 de altura.
import * as THREE from 'three';
import { ball, box, cyl, part, solid } from './pecas.js';
import { HOLD } from './ator.js';
import { heartShape } from './amizade.js';

const H = Math.PI / 2, TAU = Math.PI * 2, DARK = '#2a1c2e', CREAM = '#fff6e6';
const list = (k, f) => Array.from({ length: k }, (_, i) => f(i)), both = f => [-1, 1].flatMap(f);
const { ConeGeometry, TorusGeometry } = THREE;

const MINI = {
  disco: () => [part(box(0.05, 0.05, 0.004, 0.002), '#ff8fa3', [-0.006, 0.027, -0.006], [-0.14, 0, 0]), part(cyl(0.024, 0.024, 0.003, 26), DARK, [0.006, 0.027, 0.004], [H - 0.14, 0, 0]), part(cyl(0.0085, 0.0085, 0.0036, 16), '#ffc83d', [0.006, 0.027, 0.0044], [H - 0.14, 0, 0])],
  pandeiro: () => [part(cyl(0.024, 0.024, 0.012, 24), '#e8604c', [0, 0.026, 0], [H - 0.2, 0, 0]), part(cyl(0.0205, 0.0205, 0.0128, 24), CREAM, [0, 0.026, 0.0004], [H - 0.2, 0, 0]), ...list(7, i => { const a = i * TAU / 7; return part(cyl(0.0042, 0.0042, 0.003, 10), '#ffd76b', [Math.cos(a) * 0.025, 0.026 + Math.sin(a) * 0.025, Math.sin(a) * -0.005], [H - 0.2, 0, 0]); })],
  danca: () => [part(cyl(0.0012, 0.0012, 0.014, 6), DARK, [0, 0.057, 0]), part(cyl(0.013, 0.016, 0.005, 18), '#8f73e0', [0, 0.0025, 0]), part(cyl(0.002, 0.002, 0.02, 6), '#8f73e0', [0, 0.01, 0]), ...list(5, r => { const y = (r - 2) * 0.4, q = Math.cos(y * 1.1), k = 5 + Math.round(q * 6); return list(k, i => { const a = i * TAU / k + r; return part(box(0.0088, 0.0082, 0.003, 0.0008), ['#dfe5ee', '#ffd1dc', '#cfe4ff', '#ffffff'][(i + r) % 4], [Math.cos(a) * 0.0185 * q, 0.034 + Math.sin(y * 1.1) * 0.019, Math.sin(a) * 0.0185 * q], [0, H - a, 0]); }); }).flat(), part(ball(0.0175, 14, 10), '#b9c4d6', [0, 0.034, 0])],
  vaso: () => [part(ball(0.02, 18, 12), '#d98a5f', [0, 0.02, 0], [0, 0, 0], [1, 0.98, 1]), part(cyl(0.012, 0.0145, 0.016, 18), '#d98a5f', [0, 0.041, 0]), part(new TorusGeometry(0.0125, 0.0026, 8, 20), '#fff0df', [0, 0.049, 0], [H, 0, 0]), part(new TorusGeometry(0.0198, 0.0022, 8, 24), '#fff0df', [0, 0.022, 0], [H, 0, 0])],
  barraca: () => [part(new ConeGeometry(0.034, 0.042, 4), '#ff9a5c', [0, 0.021, 0], [0, 0.78, 0]), part(new ConeGeometry(0.011, 0.028, 3), DARK, [0, 0.0145, 0.0185], [-0.42, 0, 0], [1, 1, 0.4]), part(ball(0.004, 8, 6), CREAM, [0, 0.043, 0])],
  chegada: () => [part(box(0.03, 0.01, 0.024, 0.003), '#8a5a34', [0, 0.005, 0]), part(cyl(0.003, 0.006, 0.012, 10), '#ffc83d', [0, 0.015, 0]), part(cyl(0.0165, 0.0085, 0.026, 18), '#ffc83d', [0, 0.034, 0]), ...both(s => [part(new TorusGeometry(0.0085, 0.0022, 6, 14), '#ffc83d', [s * 0.0175, 0.036, 0])])],
  bola: () => [part(ball(0.022, 20, 14), '#ffffff', [0, 0.022, 0]), ...[[0, 1, 0.15], [0.86, 0.35, 0.4], [-0.75, 0.45, 0.5], [0.1, -0.05, 1], [0.55, -0.6, 0.6], [-0.6, -0.55, 0.6]].map(([x, y, z]) => { const n = Math.hypot(x, y, z); return part(ball(0.0068, 8, 6), DARK, [x / n * 0.0172, 0.022 + y / n * 0.0172, z / n * 0.0172]); })],
  bike: () => [...both(s => [part(new TorusGeometry(0.0135, 0.0026, 8, 22), DARK, [s * 0.021, 0.016, 0]), part(ball(0.003, 8, 6), '#dfe5ee', [s * 0.021, 0.016, 0])]), part(cyl(0.0021, 0.0021, 0.03, 8), '#37b38a', [-0.0085, 0.0225, 0], [0, 0, -1.1]), part(cyl(0.0021, 0.0021, 0.026, 8), '#37b38a', [0.012, 0.027, 0], [0, 0, 0.65]), part(cyl(0.0021, 0.0021, 0.027, 8), '#37b38a', [0.002, 0.034, 0], [0, 0, H]), part(cyl(0.0021, 0.0021, 0.03, 8), '#37b38a', [0.017, 0.029, 0], [0, 0, 0.22]), part(box(0.014, 0.004, 0.008, 0.002), '#8a5a34', [-0.01, 0.041, 0]), part(cyl(0.0018, 0.0018, 0.02, 8), '#dfe5ee', [0.0125, 0.045, 0], [H, 0, 0])],
  computador: () => [part(box(0.054, 0.004, 0.036, 0.002), '#dfe5ee', [0, 0.002, 0.006]), part(box(0.054, 0.036, 0.004, 0.002), '#dfe5ee', [0, 0.02, -0.014], [-0.2, 0, 0]), part(box(0.047, 0.029, 0.002, 0.001), '#6aa8f0', [0, 0.0205, -0.0118], [-0.2, 0, 0]), part(box(0.044, 0.001, 0.018, 0.0004), '#8f98ab', [0, 0.0043, 0.001]), part(box(0.014, 0.001, 0.008, 0.0004), '#b9c4d6', [0, 0.0043, 0.017])],
  estrelas: () => [...list(3, i => { const a = i * TAU / 3 + 0.5; return part(cyl(0.0018, 0.0018, 0.033, 6), '#8a6242', [Math.cos(a) * 0.0095, 0.0145, Math.sin(a) * 0.0095], [Math.sin(a) * -0.6, 0, Math.cos(a) * 0.6]); }), part(cyl(0.0085, 0.0058, 0.044, 16), '#5b63c9', [0.002, 0.038, 0.004], [0.9, 0, -0.35]), part(cyl(0.0098, 0.0098, 0.008, 16), '#ffc83d', [0.0088, 0.0495, 0.0185], [0.9, 0, -0.35])],
  viagem: () => [part(cyl(0.0125, 0.015, 0.004, 18), '#8a5a34', [0, 0.002, 0]), part(cyl(0.002, 0.002, 0.01, 6), '#ffc83d', [0, 0.008, 0]), part(ball(0.0195, 20, 14), '#5fb4e8', [0, 0.031, 0]), ...[[0.4, 0.5, 0.8], [-0.6, 0.2, 0.75], [0.1, -0.4, 0.9], [0.9, -0.1, 0.3], [-0.9, -0.3, 0.1]].map(([x, y, z], i) => { const n = Math.hypot(x, y, z); return part(ball(0.0085, 10, 7), i % 2 ? '#6cc06b' : '#8fd06f', [x / n * 0.0145, 0.031 + y / n * 0.0145, z / n * 0.0145], [0, 0, 0], [1, 0.8, 0.9]); }), part(new TorusGeometry(0.0225, 0.0016, 6, 26, Math.PI), '#ffc83d', [0, 0.031, 0], [0, 0, -H - 0.3])],
  carro: () => [part(box(0.056, 0.016, 0.028, 0.006), '#e8604c', [0, 0.0145, 0]), part(box(0.032, 0.015, 0.024, 0.006), '#e8604c', [-0.003, 0.028, 0]), part(box(0.027, 0.0095, 0.0255, 0.003), '#cfe4ff', [-0.003, 0.0285, 0]), ...both(s => both(z => [part(cyl(0.0078, 0.0078, 0.006, 16), DARK, [s * 0.0165, 0.0078, z * 0.0135], [H, 0, 0]), part(cyl(0.0034, 0.0034, 0.0066, 10), '#dfe5ee', [s * 0.0165, 0.0078, z * 0.0136], [H, 0, 0])])), part(ball(0.0032, 8, 6), '#ffe9a8', [0.0275, 0.0165, 0.008]), part(ball(0.0032, 8, 6), '#ffe9a8', [0.0275, 0.0165, -0.008])],
  teatro: () => both(s => { const c = s < 0 ? '#ffd76b' : '#8f73e0', x = s * 0.0135, y = 0.029 - s * 0.004; return [part(ball(0.0185, 18, 12), c, [x, y, s * -0.004], [0, 0, s * -0.16], [0.9, 1.12, 0.36]), ...both(q => [part(ball(0.0032, 8, 6), DARK, [x + q * 0.0062, y + 0.005, s * -0.004 + 0.0058], [0, 0, 0], [1, 1.2, 0.5])]), part(new TorusGeometry(0.0062, 0.0015, 6, 12, Math.PI), DARK, [x, y - (s < 0 ? 0.004 : 0.0085), s * -0.004 + 0.0058], [0, 0, s < 0 ? Math.PI : 0])]; }),
  soneca: () => [part(box(0.058, 0.02, 0.04, 0.01), '#cfe0ff', [0, 0.01, 0]), part(ball(1, 16, 10), '#ffffff', [0, 0.027, 0], [0, 0.2, 0], [0.024, 0.0095, 0.016]), part(ball(0.0065, 10, 8), '#ffe27a', [0.019, 0.045, 0.004]), part(ball(0.0055, 10, 8), '#cfe0ff', [0.0215, 0.0468, 0.0065])],
  placa: () => [part(heartShape(0.024), '#ff8fa3', [0, 0.027, 0]), part(cyl(0.014, 0.017, 0.005, 18), CREAM, [0, 0.0025, 0])],
};
// Caixa aberta com um laço: presente que não cabe em nenhum gosto conhecido.
const BOX = [['#6aa8f0', '#ffd76b'], ['#ff8fa3', CREAM], ['#8f73e0', '#ffffff'], ['#37b38a', '#ffd1dc']];
const gift = i => { const [c, r] = BOX[i % 4]; return [part(box(0.042, 0.034, 0.042, 0.003), c, [0, 0.017, 0]), part(box(0.0435, 0.0345, 0.009, 0.001), r, [0, 0.0172, 0]), part(box(0.009, 0.0345, 0.0435, 0.001), r, [0, 0.0172, 0]), ...both(s => [part(ball(0.0085, 10, 8), r, [s * 0.0078, 0.039, 0], [0, 0, s * 0.5], [1.35, 0.72, 0.8])]), part(ball(0.0042, 8, 6), r, [0, 0.0375, 0])]; };

// Uma peça de estante. HOLD (o que ele segura) já tem dezoito delas; aqui elas ganham chão.
export const trinket = (mat, kind, i = 0) => {
  const own = kind === 'presente' ? gift(i) : MINI[kind]?.() || (HOLD[kind] ? null : MINI.placa());
  const mesh = own ? solid(mat, ...own.flat(Infinity)) : HOLD[kind](mat);
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  mesh.geometry.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
  // Todas mais ou menos do mesmo tamanho, sem esticar as pequenas demais.
  mesh.scale.setScalar(Math.min(1.35, 0.052 / Math.max(max.x - min.x, max.y - min.y)));
  return mesh;
};
// Pra usar em casa: o que falta em HOLD.
export const TOOLS = { ...HOLD, computador: mat => { const m = solid(mat, ...MINI.computador()); m.geometry.rotateY(Math.PI); return m; } };
