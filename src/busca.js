// Achar tudo: procura no nome, no gosto, no presente, na anotação, no recado e no que rolou em cada conversa. Entende pergunta solta.
const Busca = (() => {
  const tastes = () => (typeof Gostos === 'undefined' ? require('./gostos.js') : Gostos), rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi), clocks = () => (typeof Fuso === 'undefined' ? require('./fuso.js') : Fuso), outings = () => (typeof Role === 'undefined' ? require('./role.js') : Role);
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  // "Quem gosta de café?" vira só "café".
  const LOOSE = new Set('quem que qual quais como onde quando gosta gostam gostar curte curtem ama amam adora adoram de da do das dos a o as os e em no na nos nas com sem pra para pro por um uma uns umas eu me meu minha meus minhas ele ela eles elas faz fazem fez foi tem ter falei falou falamos falar conversa conversei sobre amigo amigos amiga amigas pessoa pessoas alguem ja mais muito'.split(' '));
  const GIFT = /^(presentes?|presentear)$/, PARTY = /^(aniversarios?|aniversariantes?|niver|parabens|festinha)$/, MEET = /^(roles?|encontros?|marcad[oa]s?)$/, MISS = /^(saudades?|triste|tristes|sumid[oa]s?|esperando)$/;
  // Palavras largas juntam vários gostos: música é samba, violão e vinil.
  const WIDE = [
    [/^(musicas?|som)$/, ['violao', 'pandeiro', 'disco', 'danca']], [/^(bichos?|animal|animais|pets?)$/, ['cachorro', 'gato', 'pesca']], [/^(comidas?|comer|rango)$/, ['comida', 'doce', 'boteco', 'caneca']],
    [/^(esportes?|exercicios?)$/, ['bola', 'chegada', 'treino', 'bike']], [/^(jogos?|jogar)$/, ['dados', 'videogame']], [/^(natureza|ar)$/, ['barraca', 'planta', 'praia', 'pesca']], [/^(artes?|artesanato)$/, ['arte', 'vaso', 'costura', 'foto', 'teatro']],
  ];
  const PET = /^(bichos?|bichinhos?|animal|animais|pets?)$/, zoo = () => (typeof Bichos === 'undefined' ? require('./bichos.js') : Bichos);
  const isPet = (pet, w) => { const k = zoo().of(pet.kind); return w.length > 2 && [k.name, ...k.words].some(t => plain(t).split(' ').some(q => stem(q) === stem(w))); };
  const words = query => { const all = plain(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean), keep = all.filter(w => !LOOSE.has(w)); return [...new Set(keep.length ? keep : all)]; };
  const stem = w => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
  const LETTER = /[\p{L}\p{N}]/u;
  // Onde cada palavra aparece, sempre do começo da palavra: "fé" não acha "café".
  const spots = (text, list) => {
    let flat = ''; const from = [], chars = [...text]; chars.forEach((ch, i) => { const c = plain(ch); flat += c; for (let k = 0; k < c.length; k++) from.push(i); });
    const end = i => { while (i < chars.length && !plain(chars[i])) i++; return i; };
    const found = []; for (const w of list.map(stem)) for (let at = flat.indexOf(w); at >= 0; at = flat.indexOf(w, at + 1)) if (!at || !LETTER.test(flat[at - 1])) found.push([from[at], end(from[at + w.length - 1] + 1)]);
    return found.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  };
  // Pedaços do texto, com o que combinou marcado: [["Roda de ", false], ["samba", true]].
  const mark = (text, query) => {
    const chars = [...text], out = []; let at = 0;
    for (const [a, b] of spots(text, words(query))) { if (a < at) continue; if (a > at) out.push([chars.slice(at, a).join(''), false]); out.push([chars.slice(a, b).join(''), true]); at = b; }
    if (at < chars.length) out.push([chars.slice(at).join(''), false]);
    return out;
  };
  // Texto comprido: mostra o pedaço em volta do que combinou.
  const snip = (text, query, size = 90) => {
    const chars = [...text]; if (chars.length <= size) return text;
    const at = spots(text, words(query))[0]?.[0] || 0; let from = at < size * 0.6 ? 0 : at - Math.round(size * 0.3);
    if (from) { const gap = chars.indexOf(' ', from); if (gap >= 0 && gap < at) from = gap + 1; }
    return (from ? '…' : '') + chars.slice(from, from + size).join('').trimEnd() + (from + size < chars.length ? '…' : '');
  };
  const kindsOf = w => { const wide = WIDE.find(([re]) => re.test(w)); if (wide) return wide[1]; const k = tastes().of(w).kind; return k === 'placa' ? [] : [k]; };

  // Tudo que dá pra achar sobre alguém.
  const planOf = (p, now) => { const plan = outings().of(p, now); return plan && plan.days >= 0 ? [{ kind: 'role', text: plan.name, plan }] : []; };
  const things = (p, now) => [
    { kind: 'nome', text: p.name }, ...(p.world ? [{ kind: 'lugar', text: p.world }] : []), ...(p.group ? [{ kind: 'turma', text: p.group }] : []), ...(p.fuso ? [{ kind: 'cidade', text: clocks().place(p), now: clocks().at(p) }] : []), ...planOf(p, now), ...p.likes.map(text => ({ kind: 'gosto', text })), ...(p.pets || []).map(b => ({ kind: 'bicho', text: b.name, pet: b })), ...(p.moons || []).map(m => ({ kind: 'lua', text: m.what ? `${m.name}, ${m.what}` : m.name, moon: m })),
    ...p.gifts.map(g => ({ kind: 'presente', text: g.text, done: !!g.done })), ...(p.notes || []).map(n => ({ kind: 'nota', text: n.text })),
    ...(p.reminders || []).filter(r => !r.done).map(r => ({ kind: 'recado', text: r.text, date: r.date })), ...(p.capsules || []).filter(c => c.opened).map(c => ({ kind: 'capsula', text: c.text, date: c.made })), ...p.talks.filter(t => t.note).map(t => ({ kind: 'conversa', text: t.note, date: t.date, id: t.id })).sort((a, b) => (a.date < b.date ? 1 : -1)),
  ];
  const find = (people, query, now) => {
    const list = words(query); if (!list.length) return [];
    const { MONTHS, status } = rules(), months = MONTHS.map(plain);
    // Nome de mês só vale inteiro ou com três letras: "jan" acha janeiro, "mar" continua sendo praia também.
    const asks = list.map(w => ({ w, kinds: kindsOf(w), gift: GIFT.test(w), party: PARTY.test(w), pet: PET.test(w), miss: MISS.test(w), meet: MEET.test(w), month: w.length >= 3 ? months.findIndex(m => m === w || m.slice(0, 3) === w) : -1 }));
    return people.map(p => {
      const all = things(p, now), hits = new Map(), add = (h, near) => { const was = hits.get(h); if (was) { was.n++; was.near &&= near; } else hits.set(h, { ...h, n: 1, near }); };
      const day = p.birthday && { kind: 'aniversario', text: `${p.birthday.d} de ${MONTHS[p.birthday.m - 1]}` }, late = { kind: 'saudade', text: '' }, ratio = status(p, now).ratio;
      const every = asks.every(a => {
        let any = false; const hit = (h, near) => { any = true; add(h, near); };
        for (const h of all) if (spots(h.text, [a.w]).length) hit(h, false); else if (h.kind === 'gosto' && a.kinds.includes(tastes().of(h.text).kind)) hit(h, true); else if (h.kind === 'presente' && a.gift) hit(h, false); else if (h.kind === 'role' && a.meet) hit(h, false); else if (h.kind === 'bicho' && (a.pet || isPet(h.pet, a.w))) hit(h, false);
        if (day && (a.party || a.month === p.birthday.m - 1)) hit(day, false);
        if (a.miss && ratio >= 1) hit(late, false);
        return any;
      });
      if (!every) return null;
      // Quem combina com mais palavras vem antes; o que só tem a ver fica por último.
      const found = [...hits.values()], name = found.some(h => h.kind === 'nome'), rest = found.filter(h => h.kind !== 'nome'), most = Math.max(0, ...rest.map(h => h.n));
      return { person: p, name, near: !name && rest.every(h => h.near), hits: rest.filter(h => h.n === most || !h.near).sort((a, b) => b.n - a.n || a.near - b.near) };
    }).filter(Boolean).sort((a, b) => b.name - a.name || a.near - b.near || a.person.name.localeCompare(b.person.name, 'pt-BR'));
  };
  // Buscas que dão certo com quem já está no céu.
  const ideas = (people, now) => {
    const { MONTHS, nextBirthday, status } = rules(), out = [], tally = new Map();
    for (const p of people) for (const l of new Set(p.likes.map(l => l.toLowerCase()))) tally.set(l, (tally.get(l) || 0) + 1);
    const top = [...tally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))[0];
    if (top) out.push(`Quem gosta de ${top[0]}?`);
    const next = people.map(p => nextBirthday(p.birthday, now)).filter(Boolean).sort((a, b) => a.inDays - b.inDays).find(b => b.inDays > 0);
    if (next) out.push(`Aniversário em ${MONTHS[Number(next.date.slice(5, 7)) - 1]}`);
    if (people.some(p => planOf(p, now).length)) out.push('Rolê marcado');
    if (people.some(p => p.gifts.length)) out.push('Presente');
    if (people.some(p => status(p, now).ratio >= 1)) out.push('Com saudade');
    return out;
  };
  return { words, mark, snip, find, ideas };
})();
if (typeof module !== 'undefined') module.exports = Busca;
