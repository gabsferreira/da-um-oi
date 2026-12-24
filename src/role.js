// Rolê marcado: um encontro com dia, pra "vamos marcar" virar marcado. O app monta o convite, lembra no dia e pergunta depois se rolou.
const Role = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  const tastes = () => (typeof Gostos !== 'undefined' ? Gostos : require('./gostos.js'));
  // chave, figurinha, nome e os gostos (gostos.js) que puxam essa ideia pra frente.
  const KINDS = [
    ['cafe', '☕', 'Um café', ['caneca', 'doce']],
    ['comer', '🍕', 'Uma comida boa', ['comida']],
    ['bar', '🍻', 'Um barzinho', ['boteco']],
    ['filme', '🎬', 'Um filme', ['claquete', 'teatro']],
    ['som', '🎶', 'Um som ao vivo', ['violao', 'pandeiro', 'danca', 'disco']],
    ['jogo', '🎲', 'Uma jogatina', ['videogame', 'dados']],
    ['passeio', '🌳', 'Um passeio', ['cachorro', 'barraca', 'foto', 'planta', 'bike', 'pesca']],
    ['treino', '👟', 'Um treino', ['treino', 'chegada', 'bola']],
    ['praia', '🏖️', 'Uma praia', ['praia']],
    ['arte', '🎨', 'Uma exposição', ['arte', 'vaso', 'costura', 'livro']],
    ['casa', '🛋️', 'Um dia em casa', ['gato', 'soneca']],
  ].map(([key, icon, name, likes]) => ({ key, icon, name, likes }));
  const MAX = 60, ASK = 21, DAY = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  const kindOf = key => KINDS.find(k => k.key === key) || KINDS[0];

  const clean = raw => {
    if (!raw || typeof raw !== 'object' || !rules().isDate(raw.date)) return null;
    const what = typeof raw.what === 'string' ? raw.what.replace(/\s+/g, ' ').trim().slice(0, MAX) : '';
    return { id: typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : rules().uid(), kind: kindOf(raw.kind).key, date: raw.date, made: rules().isDate(raw.made) ? raw.made : raw.date, ...(what && { what }), ...(TIME.test(raw.time) && { time: raw.time }) };
  };

  // As ideias que combinam com a pessoa vêm na frente.
  const ideas = p => { const has = new Set(p.likes.map(l => tastes().of(l).kind)); return [...KINDS].sort((a, b) => b.likes.some(k => has.has(k)) - a.likes.some(k => has.has(k))); };
  const name = plan => (plan.what ? plan.what[0].toUpperCase() + plan.what.slice(1) : kindOf(plan.kind).name);
  const icon = plan => kindOf(plan.kind).icon;

  // O plano em pé, ou null. Já se viram no dia, ou passou tempo demais: ninguém pergunta mais nada.
  const of = (p, now) => {
    if (!p.plan) return null;
    const days = rules().diffDays(now, p.plan.date);
    if (days < -ASK || (days <= 0 && p.talks.some(t => t.via === 'Pessoalmente' && t.date >= p.plan.date))) return null;
    return { ...p.plan, days, name: name(p.plan), icon: icon(p.plan) };
  };

  // Quem mais vai: o mesmo rolê, guardado em cada um com a mesma chave.
  const mates = (p, people) => (p.plan ? people.filter(q => q !== p && q.plan && q.plan.id === p.plan.id) : []);

  // Todos os que vêm por aí, um por rolê, do mais perto pro mais longe: [{ plan, crew }].
  const all = (people, now) => {
    const out = new Map();
    for (const p of people) { const plan = of(p, now); if (plan && plan.days >= 0) { if (out.has(plan.id)) out.get(plan.id).crew.push(p); else out.set(plan.id, { plan, crew: [p] }); } }
    return [...out.values()].sort((a, b) => a.plan.days - b.plan.days || ((a.plan.time || '99') < (b.plan.time || '99') ? -1 : 1));
  };

  const weekday = iso => { const [y, m, d] = iso.split('-').map(Number); return DAY[new Date(y, m - 1, d).getDay()]; };
  const day = (plan, now) => {
    const days = rules().diffDays(now, plan.date), n = Number(plan.date.slice(8));
    return days === 0 ? 'hoje' : days === 1 ? 'amanhã' : `${weekday(plan.date)}, dia ${n}${plan.date.slice(0, 7) === now.slice(0, 7) ? '' : ` de ${rules().MONTHS[Number(plan.date.slice(5, 7)) - 1]}`}`;
  };
  const when = (plan, now) => `${day(plan, now)}${plan.time ? `, às ${plan.time}` : ''}`;

  // O convite, e perto do dia a confirmação. Marcado hoje ainda é convite, mesmo que seja pra já. rest: os nomes de quem mais foi chamado, já numa frase.
  const lines = (p, now, rest = '') => {
    const plan = p.plan, who = rules().firstName(p.name), full = name(plan), low = full[0].toLowerCase() + full.slice(1), at = when(plan, now), too = rest ? ` Tô chamando ${rest} também.` : '', near = rules().diffDays(now, plan.date) <= 1;
    const ask = [`Oi, ${who}! Bora se ver? Pensei em ${low}, ${at}.${too} Topa?`, `${who}, tá livre ${at}? A ideia é ${low}.${too}`, `Chega de "vamos marcar", ${who}: ${low}, ${at}.${too} Fechou?`];
    const sure = [`Oi, ${who}! Tá de pé: ${low}, ${at}?`, `${who}, tô na contagem: ${low}, ${at}. Tudo certo por aí?`];
    return near && plan.made < now ? [...sure, ask[1]] : [...ask, sure[0]];
  };

  // As frases do postal que vira convite. Cabem no campo do postal, e a última cabe sempre.
  const CARD = 70;
  const cards = (plan, now) => {
    const full = name(plan), low = full[0].toLowerCase() + full.slice(1), at = when(plan, now), cap = at[0].toUpperCase() + at.slice(1), near = rules().diffDays(now, plan.date) <= 1 && plan.made < now;
    return [...(near ? [`Tá de pé: ${low}, ${at}!`] : []), `Bora? ${full}, ${at}`, `${cap}: ${low}. Topa?`, `Bora se ver ${at}?`].filter(t => t.length <= CARD);
  };

  // Os dias que mais se marcam, sem repetir o mesmo dia com dois nomes.
  const days = now => {
    const [y, m, d] = now.split('-').map(Number), w = new Date(y, m - 1, d).getDay(), sat = (6 - w + 7) % 7, sun = (7 - w) % 7, out = [[0, 'Hoje'], [1, 'Amanhã'], [sat, 'Sábado'], [sun, 'Domingo']];
    return out.filter(([n], i) => out.findIndex(q => q[0] === n) === i).sort((a, b) => a[0] - b[0]).map(([n, text]) => [`${n}`, text]);
  };
  return { KINDS, MAX, clean, ideas, of, mates, all, name, icon, day, when, lines, cards, days };
})();
if (typeof module !== 'undefined') module.exports = Role;
