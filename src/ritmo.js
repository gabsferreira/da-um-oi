// Ritmo de verdade: de quanto em quanto tempo vocês se falam mesmo. Quando o combinado não combina, o app sugere outro, e só uma vez por estação.
const Ritmo = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  const STEPS = [7, 14, 30, 60, 90, 180, 365];
  // Olha os últimos seis intervalos, precisa de quatro, e depois de uma decisão fica 90 dias quieto.
  const LAST = 6, LEAST = 4, REST = 90;
  const near = n => STEPS.reduce((a, b) => (Math.abs(Math.log(b / n)) < Math.abs(Math.log(a / n)) ? b : a));

  // O intervalo do meio, que uma sumida só (ou uma semana de muito papo) não consegue mudar.
  const real = (p, today) => {
    const R = rules(), days = [...new Set(p.talks.filter(t => t.date <= today).map(t => t.date))].sort();
    const gaps = days.slice(1).map((d, i) => R.diffDays(days[i], d)).slice(-LAST);
    if (gaps.length < LEAST) return null;
    const middle = list => { const s = [...list].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
    // O silêncio de agora só conta quando já passou do costume.
    const open = R.diffDays(days.at(-1), today), all = open > middle(gaps) ? [...gaps, open].slice(-LAST) : gaps;
    return { days: Math.max(1, Math.round(middle(all))), gaps: all, open };
  };

  const offer = (p, today) => {
    const it = real(p, today);
    if (!it || p.every === 0 || (p.pace && rules().diffDays(p.pace, today) < REST)) return null;
    const to = near(it.days), most = test => it.gaps.filter(test).length * 3 >= it.gaps.length * 2;
    if (it.days >= p.every * 1.6 && to > p.every && most(g => g > p.every * 1.2)) return { ...it, to, calm: true };
    if (it.days <= p.every * 0.6 && to < p.every && it.open <= to && most(g => g < p.every * 0.8)) return { ...it, to, calm: false };
    return null;
  };

  const said = n => (n < 2 ? 'quase todo dia' : n < 14 ? `a cada ${n} dias` : n < 60 ? `a cada ${Math.round(n / 7)} semanas` : n < 350 ? `a cada ${Math.round(n / 30)} meses` : 'uma vez por ano');
  return { REST, real, offer, said };
})();
if (typeof module !== 'undefined') module.exports = Ritmo;
