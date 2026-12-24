// As luas: gente da vida de cada amigo que ainda não mora no seu céu. Namoro, cria, mãe, colega. Giram em volta do planeta dele,
// só com nome, laço e, se quiser, o dia da festa. Quando a amizade cresce, a lua vira planeta.
const Luas = (() => {
  const MAX = 8;
  // Cada laço com o jeito dele de puxar papo. m: a lua. n: seu amigo.
  const KINDS = [
    { key: 'amor', name: 'Amor', icon: '💛', hue: 345, lines: [(m, n) => `Oi, ${n}! Como vocês estão, você e ${m}?`, (m, n) => `${n}, bora marcar uma coisa, você, ${m} e eu?`, (m, n) => `Oi, ${n}! Manda um abraço pra ${m}. E você, como tá?`] },
    { key: 'cria', name: 'Filho ou filha', icon: '🧸', hue: 40, lines: [(m, n) => `Oi, ${n}! Me conta a última de ${m}!`, (m, n) => `${n}, ${m} já deve estar enorme. Manda foto!`, (m, n) => `Oi, ${n}! Como vai a vida aí com ${m}?`] },
    { key: 'familia', name: 'Família', icon: '🏡', hue: 25, lines: [(m, n) => `Oi, ${n}! Como vai ${m}? Tudo bem em casa?`, (m, n) => `${n}, lembrei de ${m} hoje. Manda um abraço meu!`, (m, n) => `Oi, ${n}! E a família, e ${m}? E você?`] },
    { key: 'amizade', name: 'Amizade', icon: '✨', hue: 265, lines: [(m, n) => `Oi, ${n}! Tem visto ${m}? E você, como tá?`, (m, n) => `${n}, um dia você me apresenta ${m} direito!`] },
    { key: 'trabalho', name: 'Trabalho', icon: '💼', hue: 205, lines: [(m, n) => `Oi, ${n}! Como anda o trabalho? E ${m}?`, (m, n) => `${n}, qual foi a última com ${m} no trabalho?`] },
  ];
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  const of = key => KINDS.find(k => k.key === key) || KINDS[3];
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const day = b => (b && Number.isInteger(b.d) && Number.isInteger(b.m) && b.m >= 1 && b.m <= 12 && b.d >= 1 && b.d <= new Date(2024, b.m, 0).getDate() ? { d: b.d, m: b.m, y: Number.isInteger(b.y) && b.y > 1900 && b.y < 2200 ? b.y : null } : null);
  const clean = raw => {
    const out = [];
    for (const m of Array.isArray(raw) ? raw : []) {
      const name = str(m?.name, 40), what = str(m?.what, 40), birthday = day(m?.birthday);
      if (!name || out.length >= MAX || out.some(o => plain(o.name) === plain(name))) continue;
      const id = typeof m.id === 'string' && /^[\w-]{1,40}$/.test(m.id) && !out.some(o => o.id === m.id) ? m.id : `l${Math.random().toString(36).slice(2, 10)}`;
      out.push({ id, name, kind: of(m.kind).key, ...(what && { what }), ...(birthday && { birthday }) });
    }
    return out;
  };
  // A cor da lua nasce do laço e do nome: Duda e Ivo nunca ficam iguais.
  const hue = m => { let h = 0; for (const c of m.name) h = (h * 31 + c.codePointAt(0)) % 997; return (of(m.kind).hue + h % 50 - 25 + 360) % 360; };
  const label = m => m.what || (m.kind === 'cria' ? '' : of(m.kind).name.toLowerCase());
  const lines = (m, n) => of(m.kind).lines.map(f => f(m.name, n));
  // As festas das luas, da mais perto pra mais longe.
  const parties = (people, now) => people.flatMap(p => (p.moons || []).filter(m => m.birthday).map(m => ({ person: p, moon: m, ...rules().nextBirthday(m.birthday, now) }))).sort((a, b) => a.inDays - b.inDays || a.moon.name.localeCompare(b.moon.name, 'pt-BR'));
  const cheer = (m, n) => [`Oi, ${n}! Hoje é o dia de ${m.name}, né? Dá um abraço de parabéns por mim! 🎉`, `${n}, parabéns pra ${m.name}! 🎂 Vai ter bolo aí?`];
  return { MAX, KINDS, of, clean, hue, label, lines, parties, cheer };
})();
if (typeof module !== 'undefined') module.exports = Luas;
