// Potinhos: do que é feita a amizade de vocês, em quatro vidrinhos coloridos. Papo, voz, abraço e memória.
// Eles descem devagar, nunca secam e enchem inteiros de uma vez. É um convite, não uma nota.
const Potinhos = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  const HEARD = ['Ligação', 'Pessoalmente'], LOW = 0.16;
  // span: em quantos dias ele chega no fundinho. Quem combina de falar pouco tem potinhos mais demorados.
  const KINDS = [
    { key: 'papo', icon: '💬', name: 'Papo', of: () => true, span: q => Math.max(14, rules().paceOf(q) * 2), how: 'Enche com qualquer conversa.',
      last: ago => `Vocês se falaram ${ago}.`, low: 'Um oi pequeno já enche ele inteiro.', never: 'Ele está esperando o primeiro oi.' },
    { key: 'voz', icon: '📞', name: 'Voz', of: t => HEARD.includes(t.via), span: q => Math.max(60, rules().paceOf(q) * 4), how: 'Enche com ligação ou encontro ao vivo.',
      last: ago => `Vocês se ouviram ${ago}.`, low: 'Dois minutinhos de ligação enchem ele inteiro.', never: 'Nenhuma ligação anotada ainda. Dois minutinhos já enchem.' },
    { key: 'abraco', icon: '🤝', name: 'Abraço', of: t => t.via === 'Pessoalmente', span: (q, far) => Math.max(120, rules().paceOf(q) * 8) * (far ? 3 : 1), how: 'Enche quando vocês se veem ao vivo.',
      last: ago => `Vocês se viram ${ago}.`, low: 'Um café qualquer dia desses enche ele inteiro.', never: 'Nenhum encontro anotado ainda. Quando rolar, ele enche na hora.', apart: 'Com essa distância ele desce bem mais devagar. Fica pra próxima viagem.' },
    { key: 'memoria', icon: '🌼', name: 'Memória', of: t => !!t.note, span: q => Math.max(60, rules().paceOf(q) * 5), how: 'Enche quando você anota o que rolou num papo.',
      last: ago => `A última lembrança é de ${ago}.`, low: 'Uma linha sobre o próximo papo enche ele inteiro.', never: 'Conte em uma linha como foi um papo e ele enche.' },
  ];

  // Cheio nos primeiros dias, desce manso, e sempre sobra um fundinho.
  const level = (days, span) => (days === null ? LOW : Math.max(LOW, Math.min(1, 1 - (Math.max(0, days) / span) ** 1.3)));
  const mood = v => (v >= 0.66 ? 'cheio' : v >= 0.36 ? 'metade' : 'fundinho');

  // [{ key, icon, name, how, date, days, level, mood, far }] na ordem dos vidrinhos. far: mora em outra hora.
  const of = (p, now, far = false) => {
    const O = rules(), talks = p.talks.filter(t => t.date <= now);
    return KINDS.map(k => {
      const date = talks.filter(k.of).reduce((m, t) => (t.date > m ? t.date : m), '') || null, days = date && O.diffDays(date, now), v = level(days, k.span(p, far));
      return { key: k.key, icon: k.icon, name: k.name, how: k.how, date, days, level: v, mood: mood(v), far };
    });
  };
  const full = list => list.every(q => q.mood === 'cheio');
  // O que dizer de um vidrinho aberto. ago: como a página escreve "há tantos dias".
  const tell = (it, ago) => {
    const k = KINDS.find(q => q.key === it.key), nod = { cheio: it.level > 0.9 ? 'Cheinho!' : 'Bem servido.', metade: 'Pela metade.', fundinho: 'No fundinho.' }[it.mood];
    if (it.days === null) return it.far && k.apart ? `${k.never} ${k.apart}` : k.never;
    // "de hoje", "de ontem" e "de há 3 dias": só o último precisa de outro jeito.
    const when = it.key === 'memoria' && it.days > 1 ? `A última lembrança foi ${ago}.` : k.last(ago);
    return [nod, when, it.mood === 'cheio' ? '' : it.far && k.apart ? k.apart : it.mood === 'fundinho' ? k.low : ''].filter(Boolean).join(' ');
  };
  // Uma linha só pra todos: o que está mais embaixo, ou a festa de estar tudo cheio.
  const sum = list => {
    const it = [...list].filter(q => !(q.far && q.key === 'abraco')).sort((a, b) => a.level - b.level)[0];
    return it.mood === 'cheio' ? (it.level > 0.9 ? 'Tudo cheinho por aqui.' : 'Tudo bem servido por aqui.') : `O de ${it.name.toLowerCase()} aceita um pouquinho.`;
  };
  return { KINDS, of, full, tell, sum, LOW };
})();
if (typeof module !== 'undefined') module.exports = Potinhos;
