import test from 'node:test';
import assert from 'node:assert/strict';
import Gostos from '../src/gostos.js';
import { caption, decor, feast, line, petLine } from '../planeta/src/falas.js';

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

test('na semana da festa o morador conta os dias', () => {
  for (const soon of [1, 2, 7]) for (let turn = 0; turn < 6; turn++) for (const low of [true, false]) assert.ok(line({ kind: 'caneca', asleep: false, low, fresh: low ? 0.2 : 1, birthday: false, soon }, turn).length > 3);
  assert.match(caption(1, false, 'Ana', false, 3), /Faltam 3 dias/);
  assert.match(caption(1, false, 'Ana', false, 1), /Amanhã/);
  assert.match(caption(1, false, 'Ana', false, 0), /Hoje tem festa/);
  assert.match(caption(0, false, 'Ana', false, 3), /Um oi resolve/);
  assert.match(caption(0, false, 'Ana', false, 0), /Um oi e tudo floresce/);
  for (const key of ['contagem', 'festa', 'bolo']) for (const soon of [0, 1, 7]) assert.equal(feast(key, soon).length, 2);
  assert.equal(feast('contagem', 1)[0], 'É amanhã!');
});

test('bichinho e enfeites sempre têm legenda', () => {
  for (const kind of ['coelho', 'pintinho', 'raposa', 'tartaruga', 'urso', 'sapo', 'inventado']) for (const fresh of [0, 1]) for (let i = 0; i < 4; i++) assert.ok(petLine(kind, fresh, i).length > 3);
  for (const s of ['natal', 'pascoa', 'junina', 'bruxas', 'outra']) for (let i = 0; i < 3; i++) assert.equal(decor(s, i).length, 2);
});
