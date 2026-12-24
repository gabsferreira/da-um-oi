import test from 'node:test';
import assert from 'node:assert/strict';
import Gostos from '../src/gostos.js';
import { COMET, caption, decor, feast, guestLine, homeCaption, line, petHello, petLine, roomLine } from '../planeta/src/falas.js';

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
  for (const kind of ['coelho', 'pintinho', 'raposa', 'tartaruga', 'urso', 'sapo', 'cachorro', 'gato', 'passarinho', 'hamster', 'peixe', 'inventado']) for (const fresh of [0, 1]) for (let i = 0; i < 4; i++) { const says = petLine(kind, fresh, i); assert.ok(says.length > 3 && says.length <= 40 && !says.includes('—'), says); assert.ok(petHello(kind).length <= 40); }
  for (const s of ['natal', 'pascoa', 'junina', 'bruxas', 'outra']) for (let i = 0; i < 3; i++) assert.equal(decor(s, i).length, 2);
});

test('dentro de casa tudo que dá pra tocar tem o que contar', () => {
  for (const key of ['cama', 'sofa', 'flores', 'capacho', 'bolo']) for (const fresh of [0, 0.3, 0.6, 1]) for (let turn = 0; turn < 4; turn++) {
    const said = roomLine(key, fresh, turn);
    assert.equal(said.length, 2);
    for (const s of said) assert.ok(s.length > 2 && s.length < 40 && !s.includes('—'), s);
  }
  assert.match(roomLine('flores', 0).join(' '), /Um oi resolve/);
  assert.equal(roomLine('quadro:0', 1), null);
  assert.match(homeCaption(1, false, 'Ana'), /Ana/);
  assert.match(homeCaption(1, false, 'Ana', true), /Noite/);
  assert.match(homeCaption(1, false, 'Ana', false, true), /bolo/);
  assert.match(homeCaption(0.1, false, 'Ana', true, true), /Um oi acende/);
  assert.match(homeCaption(1, true, 'Ana'), /primeiro papo/);
});

test('no dia do papo o céu ganha presente e ninguém cobra nada', () => {
  assert.match(caption(1, false, 'Ana', false, null, true), /Arco-íris.*Ana/);
  assert.match(caption(1, false, 'Ana', true, null, true), /Aurora.*Ana/);
  assert.match(caption(1, false, 'Ana', false, 0, true), /festa/);
  assert.ok(COMET.length < 40 && !COMET.includes('—'));
  for (const today of ['dia', 'noite']) for (let turn = 0; turn < 12; turn++) for (const kind of ['caneca', 'inventado', null]) {
    const said = line({ kind, asleep: false, low: false, fresh: 1, birthday: false, today }, turn);
    assert.ok(said.length > 3 && said.length < 40 && !said.includes('—'), said);
  }
});

test('a visita sempre conta por que veio', () => {
  for (const why of ['festa', 'encontro', 'role', 'forca', 'gosto', 'passeio', 'inventado']) for (const night of [true, false]) for (const text of ['', 'café coado']) for (let turn = 0; turn < 6; turn++) {
    const said = guestLine({ why, text, night }, turn);
    assert.ok(said.length > 3 && said.length < 40 && !said.includes('—'), said);
  }
  assert.equal(guestLine({ why: 'gosto', text: 'café coado' }), 'veio falar de café coado');
});

test('com carta na caixa, ele conta numa conversa sim e em outras não', () => {
  const said = Array.from({ length: 9 }, (_, i) => line({ kind: null, fresh: 1, post: true }, i)), plain = Array.from({ length: 9 }, (_, i) => line({ kind: null, fresh: 1 }, i));
  const about = said.filter((t, i) => t !== plain[i]);
  assert.equal(about.length, 3); assert.equal(new Set(about).size, 3); assert.ok(about.every(t => t.length < 40));
  assert.equal(line({ kind: null, low: true, fresh: 0.2, post: true }, 1), line({ kind: null, low: true, fresh: 0.2 }, 1));
});

test('quem tem lugar com nome fala dele de vez em quando, e nunca no dia triste', () => {
  const at = named => Array.from({ length: 16 }, (_, i) => line({ kind: null, fresh: 1, named }, i)), plain = at(false), about = at(true).filter((t, i) => t !== plain[i]);
  assert.equal(about.length, 3); assert.equal(new Set(about).size, 3); assert.ok(about.every(t => t.length < 40));
  assert.equal(line({ kind: null, low: true, fresh: 0.2, named: true }, 3), line({ kind: null, low: true, fresh: 0.2 }, 3));
});

test('de vez em quando o morador fala da vizinhança, e nunca no dia triste nem na festa', () => {
  const near = [{ name: 'Lua', mood: '' }, { name: 'Sol', mood: 'quieto' }, { name: 'Nina', mood: 'festa' }], at = near => Array.from({ length: 40 }, (_, i) => line({ kind: null, fresh: 1, near }, i));
  const plain = at(null), about = at(near).filter((t, i) => t !== plain[i]);
  assert.equal(about.length, 8); assert.ok(new Set(about).size >= 5); assert.ok(about.every(t => /Lua|Sol|Nina/.test(t) && t.length < 44 && !t.includes('—')), about.join(' | '));
  assert.ok(about.some(t => t === 'Hoje tem bolo no mundim de Nina!') && !about.some(t => /bolo.*(Lua|Sol)/.test(t)));
  assert.deepEqual(at([]), plain);
  for (const is of [{ low: true, fresh: 0.2 }, { asleep: true, fresh: 1 }, { birthday: true, fresh: 1 }]) for (let i = 0; i < 12; i++) assert.equal(line({ kind: null, ...is, near }, i), line({ kind: null, ...is }, i));
});

test('com rolê marcado o morador fica animado, e a legenda conta', () => {
  for (const picnic of ['hoje', 'logo']) for (const low of [true, false]) for (let turn = 0; turn < 24; turn++) { const said = line({ kind: 'caneca', asleep: false, low, fresh: low ? 0.2 : 1, birthday: false, picnic }, turn); assert.ok(typeof said === 'string' && said.length > 3 && said.length < 40, `${picnic} ${turn}: ${said}`); }
  assert.match(line({ kind: null, fresh: 1, picnic: 'hoje' }, 0), /É hoje/);
  assert.match(line({ kind: null, fresh: 1, picnic: 'logo' }, 4), /canecas/);
  assert.equal(caption(1, false, 'Ana', false, null, true, 0), 'Hoje tem rolê com Ana!');
  assert.equal(caption(0.2, false, 'Ana', false, null, false, 1), 'Amanhã tem rolê com Ana!');
  assert.match(caption(1, false, 'Ana', false, 0, false, 0), /Hoje tem festa/, 'a festa vem primeiro');
  assert.match(caption(1, false, 'Ana', false, null, false, 5), /Dia lindo/);
});

test('cada tipo de rolê tem o que pôr em cima da toalha', async () => {
  const { default: Role } = await import('../src/role.js'), code = (await import('node:fs')).readFileSync(new URL('../planeta/src/pique.js', import.meta.url), 'utf8');
  for (const { key } of Role.KINDS) assert.match(code, new RegExp(`^  ${key}: `, 'm'), key);
});
test('com laço contado, o morador tem assunto próprio; no dia quieto ou de festa, vale o recado de sempre', () => {
  const said = near => new Set(Array.from({ length: 60 }, (_, i) => line({ kind: null, fresh: 1, near: [near] }, i))), base = said({ name: 'Lua', mood: '' });
  for (const kin of ['casal', 'familia', 'amizade', 'trabalho', 'estudo']) { const more = [...said({ name: 'Lua', mood: '', kin })].filter(t => !base.has(t)); assert.ok(more.length, kin); for (const t of more) { assert.match(t, /Lua/); assert.ok(t.length < 50, t); } }
  for (const mood of ['quieto', 'festa']) assert.deepEqual(said({ name: 'Lua', mood, kin: 'casal' }), said({ name: 'Lua', mood }));
});
