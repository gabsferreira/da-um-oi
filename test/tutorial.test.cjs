const test = require('node:test'), assert = require('node:assert/strict');
const Tutorial = require('../src/tutorial.js'), Oi = require('../src/logic.js');
const Jardim = require('../src/jardim.js'), Gostos = require('../src/gostos.js');
const day = '2026-12-25';
const at = (step, edit = {}) => ({ ...Tutorial.start(), at: Tutorial.steps.indexOf(step), ...edit });

test('o passeio começa só com o nome e fica entre o primeiro e o último passo', () => {
  const start = Tutorial.start();
  const first = Tutorial.frame(start, day);
  assert.deepEqual(Tutorial.steps, ['nome', 'gosto', 'ritmo', 'mensagem', 'papo', 'flor']);
  assert.equal(first.step, 'nome');
  assert.deepEqual(first.person.likes, []);
  assert.deepEqual(first.person.talks, []);
  assert.equal(first.message, null);
  assert.deepEqual(Tutorial.move(start, -1), start);
  let last = start;
  for (let i = 0; i < Tutorial.steps.length - 1; i++) last = Tutorial.move(last, 1);
  assert.equal(Tutorial.frame(last, day).done, true);
  assert.deepEqual(Tutorial.move(last, 1), last);
  assert.equal(Tutorial.frame(Tutorial.move(last, -1), day).step, 'papo');
  assert.deepEqual(start, Tutorial.start());
});

test('cada visita usa uma amiga de exemplo nova, sem telefone nem histórico da visita anterior', () => {
  const a = Tutorial.frame(at('flor', { note: 'Uma lembrança' }), day);
  assert.equal(a.person.sample, true);
  assert.equal(a.person.phone, '');
  a.person.name = 'Outro nome';
  a.person.likes.push('dança');
  const b = Tutorial.frame(at('gosto'), day);
  assert.equal(b.person.name, 'Bia');
  assert.deepEqual(b.person.likes, ['café']);
  assert.deepEqual(b.person.talks, []);
});

test('o gosto escolhido dá um cantinho e duas ideias de mensagem, até no Natal', () => {
  const places = ['Cafeteria', 'Biblioteca', 'Prainha'];
  for (const [taste, { like, note }] of Tutorial.examples.entries()) {
    const t = at('mensagem', { taste });
    const f = Tutorial.frame(t, day);
    assert.equal(Gostos.of(f.person.likes[0]).place, places[taste]);
    const lines = Oi.subjects(f.person, 'overdue', day).find(s => s.key === 'gosto-' + like).lines;
    assert.equal(f.message, lines[0]);
    assert.equal(Tutorial.frame({ ...t, idea: 1 }, day).message, lines[1]);
    assert.notEqual(lines[0], lines[1]);
    assert.equal(Tutorial.frame({ ...t, idea: lines.length }, day).message, f.message);
    assert.equal(Tutorial.frame(at('papo', { taste }), day).memory, note);
  }
});

test('o ritmo simula dois meses sem conversar e respeita Sem pressa', () => {
  for (const every of [7, 30, 0]) {
    const f = Tutorial.frame(at('ritmo', { every }), '2027-01-01');
    assert.equal(Oi.status(f.person, '2027-01-01').days, 60);
    assert.equal(f.due, every !== 0);
    assert.equal(f.ratio >= 1, f.due);
  }
});

test('voltar mantém as edições e trocar de gosto traz sugestões novas', () => {
  const t = at('papo', { idea: 1, message: 'Vamos tomar um café?', note: 'Sábado de manhã' });
  const back = Tutorial.move(t, -1);
  assert.equal(Tutorial.frame(back, day).message, t.message);
  assert.equal(Tutorial.frame(Tutorial.move(back, 1), day).memory, t.note);
  assert.deepEqual(Tutorial.choose(t, t.taste), t);
  assert.deepEqual(Tutorial.choose(t, 1), at('papo', { taste: 1 }));
  assert.deepEqual(Tutorial.choose(t, -1), t);
});

test('só nasce uma flor se houver anotação, mas o papo sempre conta como sendo hoje', () => {
  for (const note of ['  Livraria nova!  ', '', '  ']) {
    const t = at('papo', { note });
    const f = Tutorial.frame(Tutorial.move(t, 1), day);
    assert.ok(f.before >= 1);
    assert.equal(f.ratio, 0);
    assert.equal(Oi.status(f.person, day).days, 0);
    assert.deepEqual(Jardim.bed(f.person).map(e => e.note), note.trim() ? [note.trim()] : []);
    assert.equal(Jardim.bed(Tutorial.frame(t, day).person).length, 0);
  }
});
