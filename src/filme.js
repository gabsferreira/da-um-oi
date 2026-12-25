// Filme da amizade: o mundim de alguém, do primeiro papo até hoje, em poucos segundos. Aqui mora o roteiro; quem projeta é o app.
const Filme = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js')), bonds = () => (typeof Amizade !== 'undefined' ? Amizade : require('./amizade.js'));
  const beds = () => (typeof Jardim !== 'undefined' ? Jardim : require('./jardim.js')), wishes = () => (typeof Vontades !== 'undefined' ? Vontades : require('./vontades.js'));
  // Só dá filme com alguma história: três dias de papo e duas semanas desde o primeiro.
  const LEAST = 3, SPAN = 14;
  // Em milissegundos: a cena de abertura, o fôlego no fim e quanto uma frase fica na tela.
  const OPEN = 1700, REST = 1500, HOLD = 1900;
  const LONG = 45;

  // quiet: sem o que foi anotado nos papos, pra poder mandar pra própria pessoa.
  const of = (p, today, { quiet = false } = {}) => {
    const R = rules(), talks = p.talks.filter(t => t.date <= today), days = [...new Set(talks.map(t => t.date))].sort();
    if (days.length < LEAST || R.diffDays(days[0], today) < SPAN) return null;
    // Saudade comprida dura mais na tela, mas não o filme inteiro: conta a raiz dos dias.
    const gaps = days.map((d, i) => R.diffDays(d, days[i + 1] || today)), sum = gaps.reduce((n, g) => n + Math.sqrt(g), 0);
    const body = Math.max(8000, Math.min(15000, 5500 + days.length * 420)), length = Math.round(OPEN + body + REST);
    let at = OPEN;
    const beats = days.map((date, i) => {
      const then = { ...p, talks: talks.filter(t => t.date <= date) }, from = i ? at : 0, lasts = Math.sqrt(gaps[i]) / sum * body, now = talks.filter(t => t.date === date);
      at += lasts;
      return { at: from, until: at, date, gap: gaps[i], bond: bonds().of(then), garden: beds().bed(then).map(({ id, kind, tint, at }) => ({ id, kind, tint, at })), born: now.findLast(t => t.note)?.id || null, note: now.findLast(t => t.note)?.note || '', wish: now.find(t => t.wish)?.wish || '',
        stars: wishes().granted(then).map(g => ({ text: g.text, when: '' })), party: !!p.birthday && Number(date.slice(8)) === p.birthday.d && Number(date.slice(5, 7)) === p.birthday.m };
    });
    for (const [i, b] of beats.entries()) { const before = beats[i - 1]?.bond.level || 0; b.step = b.bond.level > before ? bonds().STEPS[b.bond.level - 1] : null; }

    // As frases: as mais importantes escolhem lugar primeiro, e nenhuma atropela a outra.
    const far = beats.slice(0, -1).reduce((a, b) => (b.gap > (a?.gap || 0) ? b : a), null), wide = b => b.gap >= Math.max(LONG, R.paceOf(p) * 1.5), all = [];
    const add = (at, weight, kind, more = {}) => all.push({ at, weight, kind, ...more });
    for (const [i, b] of beats.entries()) {
      if (i && b.party) add(b.at, 5, 'festa');
      if (i && b.step) add(b.at, 4, 'degrau', { step: b.step.key });
      if (i && b.wish && !quiet) add(b.at, 3, 'vontade', { text: b.wish });
      if (i && b.note && !quiet) add(b.at, 2, 'nota', { text: b.note });
      if (wide(b) && b.until - b.at > HOLD * 0.7) add(b.at + (b.until - b.at) * 0.3, 3.5, 'saudade', { days: b.gap });
      if (i && far && wide(far) && beats[i - 1] === far) add(b.at, 3.4, 'volta');
    }
    const lines = [{ at: 0, kind: 'comeco' }], end = OPEN + body;
    for (const { weight, ...l } of all.sort((a, b) => b.weight - a.weight || a.at - b.at)) if (l.at <= end - HOLD * 0.6 && lines.every(o => Math.abs(o.at - l.at) >= HOLD)) lines.push(l);
    lines.sort((a, b) => a.at - b.at);

    // Um instante do filme: o dia, quanto tempo sem conversa e a última conversa até ali.
    const shot = ms => {
      let n = beats.length - 1; while (n > 0 && beats[n].at > ms) n--;
      const b = beats[n], start = n ? b.at : OPEN, k = Math.max(0, Math.min(1, (ms - start) / Math.max(1, b.until - start))), gone = b.gap * k;
      return { beat: n, ratio: p.every === 0 ? Math.min(0.3, gone / R.paceOf(p)) : gone / p.every, date: R.addDays(b.date, Math.floor(gone + 1e-6)), line: lines.findLastIndex(l => l.at <= ms) };
    };
    return { beats, lines, length, shot, first: days[0], talked: days.length, span: R.diffDays(days[0], today) };
  };
  return { LEAST, SPAN, HOLD, of };
})();
if (typeof module !== 'undefined') module.exports = Filme;
