// Cápsula do tempo: um recado escrito hoje que só abre numa data lá na frente. Até o dia, ninguém lê, nem quem escreveu.
const Capsula = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  // Quantas cabem fechadas ao mesmo tempo no quintal de cada pessoa.
  const MAX = 12;
  const pad = n => String(n).padStart(2, '0');
  // Mesmo dia, meses depois. 31 de agosto mais seis meses cai no último dia de fevereiro.
  const addMonths = (iso, n) => {
    const [y, m, d] = iso.split('-').map(Number), t = y * 12 + m - 1 + n, year = Math.floor(t / 12), month = t % 12;
    return `${year}-${pad(month + 1)}-${pad(Math.min(d, new Date(year, month + 1, 0).getDate()))}`;
  };
  // Datas prontas pra escolher: [chave, nome, dia].
  const dates = (p, now) => {
    const next = p.birthday && rules().nextBirthday(p.birthday, rules().addDays(now, 1));
    return [...(next ? [['niver', 'No aniversário', next.date]] : []), ['meses', 'Em 6 meses', addMonths(now, 6)], ['ano', 'Em 1 ano', addMonths(now, 12)]].filter((d, i, list) => list.findIndex(q => q[2] === d[2]) === i);
  };
  const stateOf = (c, now) => (c.opened ? 'aberta' : c.open <= now ? 'pronta' : 'fechada');
  // Prontas primeiro, depois as que abrem antes, e no fim as já lidas, da mais nova pra mais antiga.
  const ORDER = { pronta: 0, fechada: 1, aberta: 2 };
  const all = (p, now) => (p.capsules || []).map(c => ({ ...c, state: stateOf(c, now), inDays: rules().diffDays(now, c.open) }))
    .sort((a, b) => ORDER[a.state] - ORDER[b.state] || (a.state === 'aberta' ? (a.opened < b.opened ? 1 : -1) : a.open < b.open ? -1 : 1));
  // A que aparece enterrada no quintal: a pronta ou a próxima.
  const shown = (p, now) => { const list = all(p, now).filter(c => c.state !== 'aberta'); return list.length ? { ...list[0], more: list.length - 1 } : null; };
  const full = p => (p.capsules || []).filter(c => !c.opened).length >= MAX;
  // O que aconteceu entre fechar e abrir.
  const since = (p, c) => {
    const until = c.opened || rules().today(), talks = p.talks.filter(t => t.date > c.made && t.date <= until);
    return { days: rules().diffDays(c.made, until), talks: talks.length, notes: talks.filter(t => t.note).length, gifts: p.gifts.filter(g => g.done && g.doneAt > c.made && g.doneAt <= until).length };
  };
  // Pra quem trava na folha em branco.
  const STARTERS = [
    ['💛', 'Admiro em você', 'O que eu mais admiro em você hoje é '],
    ['🔮', 'Um palpite', 'Meu palpite pra quando você ler isto: '],
    ['📸', 'A gente agora', 'Se alguém tirasse uma foto da gente hoje, ia aparecer '],
    ['🤫', 'Nunca te contei', 'Nunca te contei, mas '],
  ];
  // Como o recado chega na conversa: contando de quando ele é.
  const letter = c => { const [y, m, d] = c.made.split('-').map(Number); return `Em ${d} de ${rules().MONTHS[m - 1]} de ${y} eu guardei este recado pra você:\n\n${c.text}`; };
  return { MAX, STARTERS, addMonths, dates, stateOf, all, shown, full, since, letter };
})();
if (typeof module !== 'undefined') module.exports = Capsula;
