// Neste dia: uma lembrança de outros tempos por vez, e um motivo gentil pra puxar papo. Sai só do que a própria pessoa anotou.
const Lembranca = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  // Quantos dias pra lá ou pra cá ainda contam como "por esses dias".
  const NEAR = 3;
  const words = n => ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'][n] || String(n);
  const back = (now, years, months) => {
    const y = Number(now.slice(0, 4)) - years, m = Number(now.slice(5, 7)) - 1 - months, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(Number(now.slice(8)), last))).toISOString().slice(0, 10);
  };
  // Marcos possíveis: cada ano que passou, depois meio ano, depois três meses.
  const marks = (now, oldest) => {
    const out = [];
    for (let y = 1; y <= 60 && back(now, y, 0) >= rules().addDays(oldest, -NEAR); y++) out.push({ at: back(now, y, 0), years: y, months: 0, worth: 40 + Math.min(y, 10) });
    return [...out, { at: back(now, 0, 6), years: 0, months: 6, worth: 20 }, { at: back(now, 0, 3), years: 0, months: 3, worth: 10 }];
  };
  const span = it => (it.years ? `${words(it.years)} ${it.years > 1 ? 'anos' : 'ano'}` : `${words(it.months)} meses`);

  // A melhor lembrança de hoje, ou null. Data certinha ganha de data por perto; entre iguais, vem de quem está há mais tempo sem um oi.
  const of = (people, now) => {
    const R = rules(), found = [];
    for (const p of people) {
      const items = [...p.talks.filter(t => t.note).map(t => ({ kind: 'papo', id: t.id, date: t.date, text: t.note })), ...p.gifts.filter(g => g.done && g.doneAt).map(g => ({ kind: 'presente', id: g.id, date: g.doneAt, text: g.text }))];
      if (!items.length) continue;
      const list = marks(now, items.reduce((a, b) => (b.date < a ? b.date : a), now)), quiet = R.lastTalk(p) ? Math.min(R.diffDays(R.lastTalk(p).date, now) / p.every, 3) : 0;
      for (const it of items) for (const m of list) {
        const off = Math.abs(R.diffDays(m.at, it.date));
        if (off <= NEAR) { found.push({ ...it, person: p, years: m.years, months: m.months, exact: off === 0, score: m.worth + (off ? 6 - off : 12) + quiet * 2 }); break; }
      }
    }
    return found.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))[0] || null;
  };
  const title = it => `Há ${span(it)}${it.exact ? '' : ', por esses dias'}`;
  // O que você anotou é seu: a mensagem lembra da data, não entrega a anotação.
  const lines = it => {
    const n = rules().firstName(it.person.name), t = span(it);
    return it.kind === 'presente'
      ? [`Oi, ${n}! Lembrei que já faz ${t} que te dei aquele presente. Ainda tá por aí? Como você tá?`, `${n}, há ${t} eu tava te entregando um presente. O tempo voou! Bora se ver?`]
      : [`Oi, ${n}! Hoje lembrei de um papo nosso de ${t} atrás. Como andam as coisas por aí?`, `${n}, acredita que já faz ${t} daquela nossa conversa? Me conta o que mudou de lá pra cá!`, `Oi, ${n}! Bateu uma lembrança boa de ${t} atrás e você tava nela. Saudade! Como você tá?`];
  };
  return { of, title, lines, span };
})();
if (typeof module !== 'undefined') module.exports = Lembranca;
