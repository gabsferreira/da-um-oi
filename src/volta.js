// Voltar depois de um tempo longe: em vez de um céu cheio de cobrança, uma pergunta só. O que aconteceu fora do app conta, e o resto espera a vez.
const Volta = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  // Três semanas sem abrir, e pelo menos três pessoas esperando. Menos que isso a lista normal dá conta.
  const AWAY = 21, LEAST = 3;

  // last: o último dia em que o app foi aberto. Sem ele, vale a última conversa anotada.
  const due = (people, now) => people.filter(p => { const s = rules().status(p, now); return s.due && !(p.snooze && p.snooze > now) && !(p.plan && p.plan.date >= now); });
  const check = ({ people, last }, now) => {
    const R = rules(), real = people.filter(p => !p.sample);
    const seen = R.isDate(last) ? last : real.flatMap(p => p.talks.map(t => t.date)).filter(d => d <= now).sort().at(-1);
    if (!seen || R.diffDays(seen, now) < AWAY) return null;
    const who = due(real, now);
    return who.length < LEAST ? null : who.sort(R.byName);
  };
  // Quem não foi marcado pede oi aos poucos, três por dia, começando por quem espera há mais tempo.
  const spread = (who, now) => {
    const R = rules();
    return [...who].sort((a, b) => R.status(b, now).ratio - R.status(a, now).ratio || R.byName(a, b)).map((p, i) => ({ id: p.id, snooze: i < 3 ? null : R.addDays(now, Math.min(14, Math.floor(i / 3))) }));
  };
  return { AWAY, LEAST, check, spread };
})();
if (typeof module !== 'undefined') module.exports = Volta;
