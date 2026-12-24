// Convite: o amigo monta o próprio mundim. Tudo vai e volta dentro do link, depois do #, então nada passa por servidor nenhum.
// Ida: { v, i: cadastro, n: primeiro nome }. Volta: { v, i, n, b: [dia, mês, ano], l: gostos, k: visual, c: bichos, w: nome do mundim, r: recado }.
const Convite = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  const names = () => (typeof Contatos !== 'undefined' ? Contatos : require('./contatos.js'));
  const zoo = () => (typeof Bichos !== 'undefined' ? Bichos : require('./bichos.js'));
  const LIKES = 24, NOTE = 240, LONG = 6000, MARK = 'Montou o próprio mundim';

  // Só letras, números e hífen: _ e * viram negrito e itálico nos aplicativos de mensagem, e ponto no fim se perde.
  const SAFE = { '+': '-p', '/': '-b', '=': '' }, BACK = { '-p': '+', '-b': '/' };
  const wrap = data => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data)))).replace(/[+/=]/g, c => SAFE[c]);
  const unwrap = code => {
    if (typeof code !== 'string' || !code || code.length > LONG) return null;
    try {
      const bytes = Uint8Array.from(atob(code.replace(/-[pb]/g, c => BACK[c])), c => c.charCodeAt(0)), data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      return data && typeof data === 'object' && data.v === 1 ? data : null;
    } catch { return null; }
  };

  const ask = p => wrap({ v: 1, ...(p && { i: p.id, n: rules().firstName(p.name) }) });
  // Quem abre o convite recebe um rascunho em branco, com o primeiro nome já escrito.
  const asked = code => {
    const d = unwrap(code);
    if (!d) return null;
    const name = typeof d.n === 'string' ? d.n.trim().slice(0, 40) : '';
    return { name, person: rules().cleanPerson({ id: d.i, name: name || 'Você' }) };
  };

  const give = (p, note = '') => {
    const b = p.birthday, text = note.trim().slice(0, NOTE);
    return wrap({ v: 1, i: p.id, n: p.name, ...(b && { b: [b.d, b.m, ...(b.y ? [b.y] : [])] }), ...(p.likes.length && { l: p.likes.slice(0, LIKES) }), ...(p.look && { k: p.look }), ...(p.pets?.length && { c: p.pets.map(b => [b.kind, b.name, ...(b.cor ? [b.cor] : [])]) }), ...(p.world && { w: p.world }), ...(text && { r: text }) });
  };
  const given = code => {
    const d = unwrap(code);
    if (!d) return null;
    const [day, m, y = null] = Array.isArray(d.b) ? d.b : [], likes = [...new Set((Array.isArray(d.l) ? d.l : []).filter(l => typeof l === 'string').map(l => l.trim().slice(0, 60)))].slice(0, LIKES);
    const person = rules().cleanPerson({ id: d.i, name: typeof d.n === 'string' ? d.n.slice(0, 40) : '', birthday: day ? { d: day, m, y } : null, likes, look: d.k, world: d.w, pets: (Array.isArray(d.c) ? d.c : []).filter(Array.isArray).map(([kind, name, cor]) => ({ kind, name, cor })) });
    return person && { person, note: typeof d.r === 'string' ? d.r.trim().slice(0, NOTE) : '' };
  };
  // O link pode vir no meio de uma mensagem inteira.
  const spot = text => String(text).match(/#\/chegou\/([\w-]+)/)?.[1] || null;

  // De quem é: o mesmo cadastro ou, se não achar, o mesmo nome.
  const target = (people, guest) => people.find(p => p.id === guest.id) || people.find(p => names().plain(p.name) === names().plain(guest.name)) || null;
  // O que o amigo contou que ainda não está aqui.
  const gains = (p, guest) => {
    const low = (p?.likes || []).map(l => names().plain(l)), b = guest.birthday, old = p?.birthday;
    return {
      likes: guest.likes.filter(l => !low.includes(names().plain(l))),
      pets: (guest.pets || []).filter(b => !(p?.pets || []).some(q => zoo().same(q, b))),
      look: !!guest.look && JSON.stringify(Object.entries(guest.look).sort()) !== JSON.stringify(Object.entries(p?.look || {}).sort()),
      birthday: b && (b.d !== old?.d || b.m !== old?.m || (b.y && b.y !== old?.y)) ? b : null,
      world: guest.world && guest.world !== p?.world ? guest.world : '',
    };
  };
  // Junta sem apagar: gostos somam, o visual, o aniversário e o nome do mundim valem os que o próprio amigo escolheu, e o apelido que você usa fica.
  const join = (p, guest) => {
    const g = gains(p, guest);
    p.likes.push(...g.likes);
    // Os bichos que o próprio amigo contou vêm primeiro, se não couber todo mundo.
    if (g.pets.length) p.pets = zoo().clean([...g.pets, ...(p.pets || [])]);
    if (g.look) p.look = { ...guest.look };
    if (g.birthday) p.birthday = { ...g.birthday, y: g.birthday.y || (p.birthday?.d === g.birthday.d && p.birthday?.m === g.birthday.m ? p.birthday.y : null) };
    if (g.world) p.world = g.world;
    return p;
  };
  const story = note => (note ? `${MARK} e mandou um recado: “${note}”` : MARK);
  const came = p => !!p?.talks.some(t => t.note.startsWith(MARK));

  return { NOTE, ask, asked, give, given, spot, target, gains, join, story, came };
})();
if (typeof module !== 'undefined') module.exports = Convite;
