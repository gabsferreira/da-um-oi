// O tutorial monta uma Bia nova a cada passo. Não precisa da agenda, dos rascunhos nem das cópias do aparelho.
const Tutorial = (() => {
  const rules = () => typeof Oi !== 'undefined' ? Oi : require('./logic.js');
  const steps = ['nome', 'gosto', 'ritmo', 'mensagem', 'papo', 'flor'];
  const examples = [
    { like: 'café', note: 'Sábado tem café com a Bia no jardim!' },
    { like: 'livros', note: 'A Bia começou a escrever um livro de mistério.' },
    { like: 'praia', note: 'A Bia viu tartarugas na praia pela primeira vez!' },
  ];
  const start = () => ({ at: 0, taste: 0, every: 30, idea: 0, message: null, note: null });
  const move = (t, by) => ({ ...t, at: Math.max(0, Math.min(steps.length - 1, t.at + by)) });
  const choose = (t, taste) => taste === t.taste || !examples[taste] ? t : { ...t, taste, idea: 0, message: null, note: null };
  const frame = (t, now) => {
    const R = rules(), step = steps[t.at], { like, note } = examples[t.taste];
    const early = step === 'nome' || step === 'gosto', done = step === 'flor';
    const person = R.cleanPerson({
      id: 'tutorial-bia', name: 'Bia', sample: true, likes: step === 'nome' ? [] : [like], every: t.every,
      talks: early ? [] : [{ id: 'antes', date: R.addDays(now, -60), via: 'WhatsApp' }],
    });
    const before = R.status(person, now);
    // Mesmo em dia de festa, a sugestão mostra o gosto que a pessoa acabou de escolher.
    let message = t.message;
    if (step === 'mensagem' && message === null) {
      const lines = R.subjects(person, 'overdue', now).find(s => s.key === `gosto-${like}`).lines;
      message = lines[t.idea % lines.length];
    }
    const memory = t.note ?? note;
    if (done) person.talks.push({ id: 'flor-bia', date: now, via: 'WhatsApp', note: memory.trim() });
    return { step, person, done, memory, message,
      due: before.due, before: before.ratio, ratio: early ? 0.3 : R.status(person, now).ratio };
  };
  return { steps, examples, start, move, choose, frame };
})();
if (typeof module !== 'undefined') module.exports = Tutorial;
