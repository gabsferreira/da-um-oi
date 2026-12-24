// Carona: em dia de festa, alguém cruza o céu do Hoje e deixa um presente. Dentro vem uma lembrança que você mesmo anotou.
const Carona = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi), feasts = () => (typeof Festas === 'undefined' ? require('./festas.js') : Festas);
  // O trenó é da semana do Natal. Nas outras festas passa um balão com a cara da data.
  const of = now => {
    const md = now.slice(5), key = feasts().of(now);
    if (md >= '12-20' && md <= '12-25') return { key: 'treno', feast: 'natal', icon: '🛷', name: 'Presente do trenó', title: 'O trenó deixou um presente' };
    return key && key !== 'natal' ? { key: 'balao', feast: key, icon: '🎈', name: 'Presente do balão', title: 'O balão deixou um presente' } : null;
  };
  const REST = 14;
  // Um presente por dia, sempre o mesmo, passando por todo mundo antes de repetir alguém.
  const gift = (people, now) => {
    const R = rules(), old = d => d && d <= R.addDays(now, -REST), n = Math.max(0, R.diffDays('2024-01-01', now));
    const boxes = [...people].sort((a, b) => (a.id < b.id ? -1 : 1)).map(p => ({ person: p, items: [
      ...p.talks.filter(t => t.note && old(t.date)).map(t => ({ kind: 'papo', date: t.date, text: t.note })),
      ...p.gifts.filter(g => g.done && old(g.doneAt)).map(g => ({ kind: 'presente', date: g.doneAt, text: g.text })),
    ].sort((a, b) => (a.date < b.date ? -1 : 1)) })).filter(b => b.items.length);
    if (boxes.length) { const b = boxes[n % boxes.length]; return { person: b.person, ...b.items[Math.floor(n / boxes.length) % b.items.length] }; }
    // Sem nada anotado ainda: o presente é um abraço pra quem espera há mais tempo.
    const quiet = [...people].sort((a, b) => ((R.lastTalk(a)?.date || '') < (R.lastTalk(b)?.date || '') ? -1 : 1))[0];
    return quiet ? { person: quiet, kind: 'abraco', date: null, text: '' } : null;
  };
  return { of, gift };
})();
if (typeof module !== 'undefined') module.exports = Carona;
