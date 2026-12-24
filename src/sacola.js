// Sacola de presentes: tudo que você anotou pra dar, de todo mundo, num lugar só. Quem faz aniversário antes vem primeiro.
const Sacola = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi), tastes = () => (typeof Gostos === 'undefined' ? require('./gostos.js') : Gostos);
  // picked: quem já tem ideia guardada. bare: quem ainda não tem, com duas sugestões. given: o que já foi dado, do mais novo pro mais antigo.
  const of = (people, now) => {
    const O = rules(), far = r => (r.b ? r.b.inDays : 999);
    const rows = people.map(p => ({ p, b: p.birthday ? O.nextBirthday(p.birthday, now) : null, items: p.gifts.filter(g => !g.done) }))
      .sort((a, b) => far(a) - far(b) || a.p.name.localeCompare(b.p.name, 'pt-BR'));
    return {
      picked: rows.filter(r => r.items.length),
      bare: rows.filter(r => !r.items.length).map(r => ({ ...r, ideas: tastes().gifts(r.p.likes, r.p.gifts.map(g => g.text)).slice(0, 2) })),
      given: people.flatMap(p => p.gifts.filter(g => g.done).map(g => ({ p, g }))).sort((a, b) => ((a.g.doneAt || '') < (b.g.doneAt || '') ? 1 : -1)),
      total: rows.reduce((n, r) => n + r.items.length, 0),
    };
  };
  // Pra levar na rua: uma linha por pessoa.
  const text = picked => ['Presentes', ...picked.map(r => `${r.p.name}: ${r.items.map(g => g.text).join(', ')}`)].join('\n');
  return { of, text };
})();
if (typeof module !== 'undefined') module.exports = Sacola;
