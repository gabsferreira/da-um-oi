// O jardim das lembranças: cada conversa anotada é uma flor, sempre a mesma, na página e no planeta. E a história de uma amizade em ordem, pra virar trepadeira.
const Jardim = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js')), bonds = () => (typeof Amizade !== 'undefined' ? Amizade : require('./amizade.js'));
  const KINDS = ['margarida', 'tulipa', 'girassol', 'pompom', 'lavanda'];
  const TINTS = ['#ff8fa3', '#ffb13d', '#8f73e6', '#5aa2f0', '#ff7460', '#f28fd0'];
  // Quantas cabem no canteiro do planeta: as mais novas. at é o lugar de cada uma, e a décima terceira fica com o da primeira.
  const BED = 12;
  const hash = text => [...text].reduce((n, c) => Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
  const flower = id => { const n = hash(`flor ${id}`), kind = KINDS[(n >>> 3) % KINDS.length]; return { kind, tint: kind === 'girassol' ? '#ffc21f' : TINTS[(n >>> 11) % TINTS.length] }; };

  // Da mais antiga pra mais nova. No mesmo dia vale a ordem em que foram contadas.
  const inOrder = p => p.talks.map((t, i) => [t, i]).sort(([a, i], [b, j]) => (a.date < b.date ? -1 : a.date > b.date ? 1 : i - j)).map(([t]) => t);
  const bed = p => inOrder(p).filter(t => t.note).map((t, i) => ({ id: t.id, date: t.date, note: t.note, at: i % BED, ...flower(t.id) })).slice(-BED);

  // Tudo que aconteceu, do mais novo pro mais antigo: talk, step (degrau da amizade), gift (presente dado), capsule (cápsula aberta) e gap (a saudade entre duas conversas).
  const LONG = 45;
  const story = p => {
    const R = rules(), days = new Set(), out = [], born = p.birthday;
    let last = null;
    for (const t of inOrder(p)) {
      const gap = last ? R.diffDays(last, t.date) : 0;
      if (gap >= Math.max(LONG, R.paceOf(p) * 1.5)) out.push({ type: 'gap', date: t.date, days: gap });
      out.push({ type: 'talk', date: t.date, talk: t, flower: t.note ? flower(t.id) : null, party: !!born && Number(t.date.slice(8)) === born.d && Number(t.date.slice(5, 7)) === born.m });
      if (!days.has(t.date)) { days.add(t.date); const step = bonds().STEPS.find(s => s.days === days.size); if (step) out.push({ type: 'step', date: t.date, step }); }
      last = t.date;
    }
    for (const g of p.gifts) if (g.done && g.doneAt) out.push({ type: 'gift', date: g.doneAt, text: g.text });
    for (const c of p.capsules || []) if (c.opened) out.push({ type: 'capsule', date: c.opened, id: c.id, made: c.made });
    // Os presentes entraram por último: no mesmo dia, aparecem depois do papo.
    return out.map((e, i) => [e, i]).sort(([a, i], [b, j]) => (a.date < b.date ? 1 : a.date > b.date ? -1 : j - i)).map(([e]) => e);
  };

  // ---------- desenho ----------
  const ring = (n, one, from = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${from + i * 360 / n})">${one}</g>`).join('');
  const HEADS = {
    margarida: c => `${ring(8, `<ellipse cy="-9.200" rx="3.900" ry="6.600" fill="${c}"/>`)}<circle r="5" fill="#ffd24a"/>`,
    tulipa: c => `<path d="M-9-7.500Q-11 9 0 10.500Q11 9 9-7.500L4.500-2.500 0-10-4.500-2.500Z" fill="${c}"/><path d="M0-10Q-6 1 0 10.500Q6 1 0-10Z" fill="#fff" opacity=".28"/>`,
    girassol: c => `${ring(12, `<ellipse cy="-10.500" rx="2.900" ry="5.200" fill="${c}"/>`)}${ring(12, '<ellipse cy="-9" rx="2.300" ry="4.400" fill="#ffdc6b"/>', 15)}<circle r="6.600" fill="#7a4526"/><circle r="3.600" fill="#9a5c36"/>`,
    pompom: c => `<circle r="12" fill="${c}"/>${ring(9, '<circle cy="-9" r="3.300" fill="#fff" opacity=".24"/>')}${ring(5, '<circle cy="-4.200" r="2.800" fill="#fff" opacity=".34"/>', 20)}`,
    lavanda: c => `<path d="M0 13V-6" stroke="#5fae6d" stroke-width="2.400" stroke-linecap="round"/>${[[0, -12, 2.8], [-3.4, -8, 3.2], [3.4, -7, 3.2], [-4, -2.5, 3.6], [4, -1.5, 3.6], [0, -5, 3.4], [-3.2, 3, 3.2], [3.2, 4, 3.2], [0, 1, 3.4]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 3 ? c : '#fff'}"/>${i % 3 ? '' : `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".72"/>`}`).join('')}`,
  };
  const frame = inside => `<svg viewBox="-18 -18 36 36" aria-hidden="true">${inside}</svg>`;
  const svg = ({ kind, tint }) => frame(`<path d="M-14 9Q-9 3-3 6Q-7 13-14 9ZM14 8Q9 2 3 5Q7 12 14 8Z" fill="#5fae6d"/>${HEADS[kind](tint)}`);
  const LEAF = frame('<path d="M-1 0Q4-10 15-8Q13 3-1 0Z" fill="#6fbf7c"/><path d="M0-.300Q7-5 12-6" stroke="#4d9a5f" stroke-width="1.300" fill="none" stroke-linecap="round"/>');
  const BUD = frame('<path d="M0 14V3" stroke="#5fae6d" stroke-width="3" stroke-linecap="round"/><path d="M0-13Q8-4 5 3Q0 7-5 3Q-8-4 0-13Z" fill="#ffb3c6"/><path d="M-6-1Q-7 7 0 8Q7 7 6-1Q3 4 0 1Q-3 4-6-1Z" fill="#5fae6d"/>');
  return { KINDS, TINTS, BED, flower, bed, story, svg, LEAF, BUD };
})();
if (typeof module !== 'undefined') module.exports = Jardim;
