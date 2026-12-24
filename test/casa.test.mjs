import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as Deco from '../planeta/src/decoracao.js';
import { LAMPS, roomLine } from '../planeta/src/falas.js';
const Visual = createRequire(import.meta.url)('../src/visual.js');

const each = key => Visual.HOME.find(p => p.key === key).options.map(o => o[0]);
const size = pieces => pieces.flat(Infinity).filter(Boolean).length;

test('todo móvel da lista tem um modelo no 3D', () => {
  for (const v of each('sofa')) assert.ok(size([Deco.seat(v || 'sofa', '#ff8fa3')]) > 0, `sofá ${v}`);
  for (const v of each('tapete')) if (v !== 'nenhum') assert.ok(size([Deco.rug(v || 'redondo', '#ff8fa3')]) > 0, `tapete ${v}`);
  for (const v of each('luz')) { const l = Deco.lamp(v || 'abajur'); assert.ok(l.base && l.bulb && l.on && l.off, `luz ${v}`); }
});

test('cada escolha da casa rende uma fala que não quebra', () => {
  for (const v of each('luz').slice(1)) assert.ok(LAMPS[v], v);
  for (const part of ['sofa', 'tapete']) for (const v of each(part)) for (let i = 0; i < 4; i++) {
    const line = roomLine(part, i < 2 ? 0.9 : 0.2, i, v ? { [part]: v } : null);
    assert.ok(line?.length === 2 && line.every(t => typeof t === 'string' && t.length > 2 && !/undefined|—|–/.test(t)), `${part} ${v}: ${line}`);
  }
});
