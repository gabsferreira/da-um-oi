// Pontes: amigos seus que ainda não se conhecem e já têm assunto. O Mundim só dá a ideia; quem apresenta é você.
const Pontes = (() => {
  const pick = (own, file) => own || require(file);
  const F = () => pick(typeof Fios !== 'undefined' && Fios, './fios.js'), T = () => pick(typeof Gostos !== 'undefined' && Gostos, './gostos.js'), R = () => pick(typeof Oi !== 'undefined' && Oi, './logic.js');
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const LIMIT = 200, MOST = 3;
  // As duplas que você disse que não combinam. Ficam só neste aparelho.
  const clean = (raw, most = LIMIT) => [...new Set((Array.isArray(raw) ? raw : []).filter(k => typeof k === 'string' && /^[\w-]{1,40}\|[\w-]{1,40}$/.test(k)))].slice(-most);

  const tastes = p => p.likes.map(text => { const g = T().of(text); return { text, plain: text.trim().toLowerCase(), kind: g.kind, icon: g.icon, known: !!g.topics.length }; });
  const match = (mine, theirs) => { const seen = new Set(); return mine.flatMap(l => { const o = theirs.find(o => o.plain === l.plain) || (l.known && theirs.find(o => o.kind === l.kind)), key = l.known ? l.kind : l.plain; if (!o || seen.has(key)) return []; seen.add(key); return [{ kind: l.kind, icon: l.icon, a: l.text, b: o.text, text: o.text.length < l.text.length ? o.text : l.text }]; }); };
  // O que os dois têm em comum, cada um do jeito que você anotou: [{ kind, icon, a, b, text }]. text é o jeito mais curto dos dois.
  const shared = (a, b) => match(tastes(a), tastes(b));

  // As duplas da semana: { a, b, key, both, via }. via: quem já conhece os dois. Cada pessoa aparece numa dupla só.
  const of = (people, day, skip = []) => {
    const map = F().know(people), not = new Set(skip), known = new Map(people.map(p => [p.id, tastes(p)])), week = Math.floor(R().diffDays('2024-01-01', day) / 7), all = [];
    people.forEach((a, i) => { for (const b of people.slice(i + 1)) {
      const key = F().key(a.id, b.id); if (map.get(a.id).has(b.id) || not.has(key)) continue;
      const both = match(known.get(a.id), known.get(b.id)); if (!both.length) continue;
      const via = [...map.get(a.id).keys()].filter(id => map.get(b.id).has(id));
      all.push({ a, b, key, both, via, worth: Math.min(3, both.length) * 2 + (via.length ? 1 : 0) + dice(`${week}|${key}`) * 2.5 });
    } });
    const out = [], busy = new Set();
    for (const it of all.sort((x, y) => y.worth - x.worth || (x.key < y.key ? -1 : 1))) { if (out.length >= MOST) break; if (busy.has(it.a.id) || busy.has(it.b.id)) continue; busy.add(it.a.id); busy.add(it.b.id); out.push(it); }
    return out;
  };

  // O que o céu tem em comum: cada gosto com quem gosta dele, do mais popular pro menos. [{ key, icon, label, ids }].
  // label: o jeito que você escreveu, quando é um só; se cada um tem o seu, o nome do cantinho que isso vira no planeta.
  const themes = (people, most = 10) => {
    const all = new Map();
    for (const p of people) for (const l of tastes(p)) {
      const key = l.known ? l.kind : l.plain; if (!all.has(key)) all.set(key, { key, icon: l.icon, place: T().of(l.text).place, texts: new Map(), ids: new Set() });
      const it = all.get(key); it.ids.add(p.id); it.texts.set(l.plain, l.text.trim());
    }
    const big = s => s[0].toUpperCase() + s.slice(1);
    return [...all.values()].filter(it => it.ids.size > 1).map(({ key, icon, place, texts, ids }) => ({ key, icon, label: big(texts.size === 1 ? [...texts.values()][0] : place), ids: [...ids] })).sort((a, b) => b.ids.length - a.ids.length || a.label.localeCompare(b.label, 'pt-BR')).slice(0, most);
  };

  // Quem mais gosta do que essa pessoa gosta: os mesmos gostos do céu, sem ela na lista.
  const alike = (people, p, most = 3) => themes(people, Infinity).filter(it => it.ids.includes(p.id)).map(it => ({ ...it, ids: it.ids.filter(id => id !== p.id) })).slice(0, most);

  // O que escrever pra uma pessoa antes de apresentar a outra. taste: um gosto dela que as duas têm, ou nada.
  const lines = (name, other, taste) => (taste ? [
    `Oi, ${name}! Lembrei de você: ${other} também curte ${taste}. Posso apresentar vocês?`,
    `${name}, acho que você e ${other} iam se dar muito bem. O assunto já tem: ${taste}. Topa conhecer?`,
    `Oi, ${name}! E se a gente marcasse alguma coisa com ${other}? Vocês nem se conhecem ainda e já têm ${taste} em comum.`,
  ] : [
    `Oi, ${name}! Tenho um palpite: você e ${other} iam se dar muito bem. Posso apresentar vocês?`,
    `${name}, quero que você conheça ${other}. Acho que rende assunto pra uma tarde inteira. Topa?`,
    `Oi, ${name}! Bora marcar alguma coisa com ${other}? Vocês ainda não se conhecem, e já passou da hora.`,
  ]);
  return { clean, shared, of, themes, alike, lines };
})();
if (typeof module !== 'undefined') module.exports = Pontes;
