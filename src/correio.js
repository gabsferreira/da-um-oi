// Correio de festas: nos dias em que todo mundo manda votos, uma cartinha pronta pra cada amigo. Aqui mora quando ele abre, quem já recebeu e o que vai escrito.
// Sem prazo na tela e sem lista de quem faltou: depois da festa ele fecha, e pronto.
const Correio = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi), feasts = () => (typeof Festas === 'undefined' ? require('./festas.js') : Festas);
  const KINDS = {
    natal: { title: 'Correio de Natal', hail: 'feliz Natal', done: 'Feliz Natal pra você também.' },
    anonovo: { title: 'Correio de Ano-Novo', hail: 'feliz ano novo', done: 'Feliz ano novo pra você também.' },
    pascoa: { title: 'Correio de Páscoa', hail: 'feliz Páscoa', done: 'Boa Páscoa pra você também.' },
    amigo: { title: 'Correio da amizade', hail: 'feliz Dia do Amigo', done: 'Feliz Dia do Amigo pra você também.' },
  };
  // A agência aberta agora e desde quando: { key, icon, from, title, done } ou null.
  const open = now => {
    const key = feasts().wish(now, 'x')?.key;
    if (!KINDS[key]) return null;
    let from = now;
    for (let i = 0; i < 40 && feasts().wish(rules().addDays(from, -1), 'x')?.key === key; i++) from = rules().addDays(from, -1);
    return { key, icon: feasts().ALL[key].icon, from, ...KINDS[key] };
  };
  // Texto do jeito de quem escreve: [nome] vira o nome de cada um.
  const MAX = 600;
  const fill = (text, name) => text.replace(/\[\s*nome\s*\]/gi, () => name);
  const clean = raw => (raw && KINDS[raw.key] && typeof raw.text === 'string' && raw.text.trim() ? { key: raw.key, text: raw.text.trim().slice(0, MAX) } : null);
  // Uma cartinha por pessoa. Quem já falou com você nestes dias já recebeu. Primeiro quem espera há mais tempo; vizinhos de lista não repetem a frase.
  const letters = (people, now, own = null) => {
    const O = rules(), box = open(now);
    if (!box) return [];
    const all = people.map(person => {
      const last = O.lastTalk(person), s = O.status(person, now);
      return { person, sent: last && last.date >= box.from ? last.date : null, ratio: s.ratio };
    }).sort((a, b) => !!a.sent - !!b.sent || (a.sent ? (a.sent < b.sent ? 1 : a.sent > b.sent ? -1 : 0) : b.ratio - a.ratio) || a.person.name.localeCompare(b.person.name, 'pt-BR'));
    // A frase é da pessoa, não do lugar na fila: mandar uma cartinha não troca o texto das outras.
    const order = [...people].sort((a, b) => (a.id < b.id ? -1 : 1)).map(q => q.id);
    return all.map(it => {
      const name = O.firstName(it.person.name), lines = feasts().wish(now, name).lines, turn = order.indexOf(it.person.id) % lines.length;
      const ready = [...lines.slice(turn), ...lines.slice(0, turn)];
      // Aniversário bem no dia da festa ganha uma frase só dele.
      if (O.nextBirthday(it.person.birthday, now)?.inDays === 0) ready.unshift(`Feliz aniversário e ${box.hail}, ${name}! 🎂${box.icon} Hoje a festa é em dobro por aí.`);
      return { ...it, turn, lines: own?.key === box.key ? [fill(own.text, name), ...ready] : ready };
    });
  };
  // As luzinhas do varal: uma por cartinha. Com muita gente, cada luz vale por algumas.
  const LAMPS = 14;
  const lamps = (sent, all) => { const n = Math.min(LAMPS, all); return { n, lit: !sent ? 0 : sent >= all ? n : Math.max(1, Math.min(n - 1, Math.round(sent / all * n))) }; };
  return { open, letters, lamps, fill, clean, MAX };
})();
if (typeof module !== 'undefined') module.exports = Correio;
