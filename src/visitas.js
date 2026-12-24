// Visitas: amigos que se conhecem passam o dia juntos, no mundim de um e no do outro. Muda todo dia, sai da data e dos ids,
// não é guardado em lugar nenhum e não conta como conversa.
const Visitas = (() => {
  const knots = () => (typeof Fios === 'undefined' ? require('./fios.js') : Fios), tastes = () => (typeof Gostos === 'undefined' ? require('./gostos.js') : Gostos), rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const party = (p, day) => rules().nextBirthday(p.birthday, day)?.inDays === 0;

  // Todas as duplas de um dia: Map de id pra id. Cada pessoa sai com uma só.
  const pairs = (people, day) => {
    const mate = new Map(), apart = new Set(people.flatMap(p => (p.apart || []).map(id => knots().key(p.id, id)))), loose = new Set(people.filter(p => p.group && p.loose).map(p => p.group)), order = new Map(people.map(p => [p.id, (party(p, day) ? -1 : 0) + dice(`${day}|${p.id}`)]));
    // quiet: a chance de a dupla ficar cada um no seu canto hoje. Em dia de festa ninguém falta.
    const match = (list, quiet = 0) => {
      const free = list.filter(p => !mate.has(p.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
      for (let i = 0; i + 1 < free.length; i += 2) {
        const [a, b] = [free[i].id, free[i + 1].id];
        if (apart.has(knots().key(a, b))) continue;
        if (order.get(a) > 0 && dice(`${day}|${[a, b].sort().join('|')}`) < quiet) continue;
        mate.set(a, b); mate.set(b, a);
      }
    };
    const gangs = new Map(), groups = new Map(), plans = new Map(), put = (map, key, p) => { if (!map.has(key)) map.set(key, new Set()); map.get(key).add(p); };
    for (const p of people) { if (p.group && !loose.has(p.group)) put(groups, p.group, p); if (p.plan?.date === day) put(plans, p.plan.id, p); for (const t of p.talks) if (t.gang) put(gangs, t.gang, p); }
    // Quem tem rolê marcado pra hoje já chega junto. Quem se encontrou com você hoje ainda está junto. Depois vêm as constelações quem você ligou com um fio e, por fim, quem já se viu alguma vez.
    const today = new Set(people.flatMap(p => p.talks.filter(t => t.gang && t.date === day).map(t => t.gang)));
    for (const set of plans.values()) match([...set]);
    for (const g of today) match([...gangs.get(g)]);
    for (const set of groups.values()) match([...set], 0.3);
    const byId = new Map(people.map(p => [p.id, p])), tied = people.flatMap(p => [...(p.by ? [p.by] : []), ...(p.ties || []), ...Object.keys(p.kin || {})].filter(id => byId.has(id) && id !== p.id).map(id => [p, byId.get(id)])).map(([a, b]) => [a, b, dice(`${day}|${knots().key(a.id, b.id)}`)]).sort((a, b) => a[2] - b[2]);
    for (const [a, b] of tied) match([a, b], 0.4);
    for (const [g, set] of gangs) if (!today.has(g)) match([...set], 0.5);
    return { mate, today };
  };

  // O que os dois gostam: o primeiro gosto de quem recebe que combina com um de quem visita.
  const common = (host, guest) => {
    const { of } = tastes(), plain = s => s.trim().toLowerCase(), theirs = guest.likes.map(text => ({ text: plain(text), ...of(text) }));
    return host.likes.map(text => ({ text, ...of(text) })).filter(l => theirs.some(o => o.text === plain(l.text) || (o.kind === l.kind && l.topics.length)));
  };

  // Quem está de visita no mundim de host hoje: { person, why, text, kinds }, ou null.
  const of = (host, people, day) => {
    const { mate, today } = pairs(people, day), person = people.find(p => p.id === mate.get(host.id));
    if (!person) return null;
    const both = common(host, person), met = host.talks.some(t => t.date === day && today.has(t.gang) && person.talks.some(o => o.gang === t.gang));
    const why = party(host, day) ? 'festa' : met ? 'encontro' : host.plan?.date === day && person.plan?.id === host.plan.id ? 'role' : rules().status(host, day).ratio >= 1.6 ? 'forca' : both.length ? 'gosto' : 'passeio', text = both[0]?.text || '';
    return { person, why, text: text.length <= 22 ? text : '', kinds: [...new Set(both.map(l => l.kind))] };
  };
  return { of, pairs: (people, day) => pairs(people, day).mate, common };
})();
if (typeof module !== 'undefined') module.exports = Visitas;
