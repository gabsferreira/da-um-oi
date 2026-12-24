import test from 'node:test';
import assert from 'node:assert/strict';
import Gostos from '../src/gostos.js';
import { caption, decor, line, petLine } from '../planeta/src/falas.js';

test('o morador sempre tem o que dizer, em qualquer humor', () => {
  for (const kind of [...Gostos.all.map(g => g.kind), 'presente', 'placa', 'inventado', null])
    for (const fresh of [0, 0.3, 0.6, 1])
      for (const asleep of [true, false])
        for (const birthday of [true, false])
          for (let turn = 0; turn < 9; turn++) {
            const said = line({ kind, asleep, low: fresh < 0.42, fresh, birthday }, turn);
            assert.equal(typeof said, 'string');
            assert.ok(said.length > 3 && said.length < 40 && !said.includes('—'), said);
          }
});

test('a legenda acompanha o humor e nunca cobra', () => {
  assert.match(caption(1, false, 'Ana'), /lindo/);
  assert.match(caption(1, false, 'Ana', true), /Noite linda/);
  assert.match(caption(0.6, false, 'Ana'), /saudade/);
  assert.match(caption(0, false, 'Ana'), /Um oi resolve/);
  assert.match(caption(1, true, 'Ana'), /primeiro oi/);
});

test('bichinho e enfeites sempre têm legenda', () => {
  for (const kind of ['coelho', 'pintinho', 'raposa', 'tartaruga', 'urso', 'sapo', 'inventado']) for (const fresh of [0, 1]) for (let i = 0; i < 4; i++) assert.ok(petLine(kind, fresh, i).length > 3);
  for (const s of ['natal', 'pascoa', 'junina', 'bruxas', 'outra']) for (let i = 0; i < 3; i++) assert.equal(decor(s, i).length, 2);
});
