import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../planeta/node_modules/three/build/three.module.js';
import { createMoons, seat } from '../planeta/src/luas.js';

const at = new THREE.Vector3(), other = new THREE.Vector3();

test('com movimento reduzido, as oito luas ficam paradas, do lado de cá e sem se encostar', () => {
  const seats = Array.from({ length: 8 }, (_, i) => seat(i, 0, true, new THREE.Vector3()));
  for (const [i, s] of seats.entries()) {
    assert.ok(s.z > 0 && Math.hypot(s.x, s.y) > 1.25 && Math.abs(s.x) < 1.4 && s.y < 1.5, `lua ${i} aparece`);
    assert.ok(seat(i, 500, true, at).equals(s), `lua ${i} não anda`);
    for (const o of seats.slice(0, i)) assert.ok(Math.hypot(o.x - s.x, o.y - s.y) > 0.35, `lua ${i} não esconde outra`);
  }
});

test('girando, nenhuma lua bate no planeta nem passa na frente da casa', () => {
  for (let i = 0; i < 8; i++) for (let t = 0; t < 420; t += 2) {
    seat(i, t, false, at);
    assert.ok(at.length() > 1.28 && at.length() < 1.6, `lua ${i} na altura certa`);
    // A casa e quem mora nela ficam no alto, de frente: x perto do meio, y de 0,5 pra cima, z de 0,3 pra cima.
    assert.ok(!(at.z > 0.3 && at.y > 0.45 && Math.abs(at.x) < 0.5), `lua ${i} aos ${t}s: ${at.toArray()}`);
  }
});

test('luas da mesma volta nunca se encostam', () => {
  for (let t = 0; t < 300; t += 5) for (const [a, b] of [[0, 2], [2, 5], [0, 5], [1, 3], [3, 6], [1, 6], [4, 7]]) assert.ok(seat(a, t, false, at).distanceTo(seat(b, t, false, other)) > 0.5);
});

test('lua nova nasce do lado de cá, crescendo, e no máximo oito giram', () => {
  const m = createMoons({ still: false }), list = Array.from({ length: 9 }, (_, i) => ({ hue: i * 40, small: i === 1 }));
  m.set(list); assert.equal(m.count, 8);
  for (let born = 0; born < 8; born++) { m.set(list.slice(0, born + 1), born); m.update(0.03, 0, 0); assert.ok(m.where(born, at).z > 0.1, `lua ${born} nasce na frente`); }
  m.set(null); assert.equal(m.count, 0); m.update(0.03, 0, 1);
});
