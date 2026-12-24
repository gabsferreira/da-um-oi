// Cúmplices: quem conhece a mesma pessoa que você. Perto da festa, ajuda na surpresa. Quando o papo sumiu, conta as novas.
const Cumplices = (() => {
  const pick = (own, file) => own || require(file);
  const F = () => pick(typeof Fios !== 'undefined' && Fios, './fios.js'), R = () => pick(typeof Oi !== 'undefined' && Oi, './logic.js'), M = () => pick(typeof Role !== 'undefined' && Role, './role.js');
  // Dias antes da festa em que ainda dá pra aprontar, e quanto do combinado passa antes de valer a pena perguntar por aí.
  const NEAR = 21, LATE = 1.5;

  // { why: 'surpresa' | 'hoje' | 'novas', crew: [pessoas], days }, ou null quando não tem motivo ou ninguém em comum.
  // Vem primeiro o par, depois a família: é quem mais sabe. No resto, quem falou com você há menos tempo: é quem deve responder.
  const of = (p, people, now) => {
    const party = R().nextBirthday(p.birthday, now), s = R().status(p, now), days = party ? party.inDays : null;
    const why = days === 0 ? 'hoje' : days !== null && days <= NEAR ? 'surpresa' : s.days !== null && s.ratio >= LATE ? 'novas' : null;
    if (!why) return null;
    const last = q => R().status(q, now).days ?? 1e6, mine = F().know(people).get(p.id) || new Map(), rank = q => ({ casal: 2, familia: 1 })[mine.get(q.id).kin] || 0;
    const crew = [...mine.keys()].map(id => people.find(q => q.id === id)).filter(Boolean).sort((a, b) => rank(b) - rank(a) || last(a) - last(b) || a.name.localeCompare(b.name, 'pt-BR'));
    return crew.length ? { why, crew, days } : null;
  };

  // A próxima festa que dá pra aprontar em bando.
  const next = (people, now) => people.map(p => ({ p, ...of(p, people, now) })).filter(it => it.why === 'surpresa').sort((a, b) => a.days - b.days || a.p.name.localeCompare(b.p.name, 'pt-BR'))[0] || null;

  // O que escrever. to: quem recebe. about: de quem é o assunto. gift: uma ideia que você já anotou.
  const lines = (why, to, about, { date, now, gift = '' } = {}) => {
    if (why === 'novas') return [`Oi, ${to}! Tem falado com ${about}? Bateu uma saudade aqui.`, `${to}, faz tempo que não falo com ${about}. Sabe como andam as coisas por lá?`, `Oi, ${to}! Bora juntar a gente com ${about} qualquer dia desses?`];
    if (why === 'hoje') return [`Oi, ${to}! Hoje é aniversário de ${about}. Já mandou os parabéns? 🎉`, `${to}, bora ligar juntos pra ${about} hoje? Dia de festa pede bagunça.`];
    const when = M().when({ date }, now);
    return [`Oi, ${to}! O aniversário de ${about} é ${when}. Bora aprontar uma surpresa?`, `${to}, tô pensando no presente de ${about}.${gift ? ` Minha ideia: ${gift}.` : ''} Quer dar junto comigo?`, `Oi, ${to}! O aniversário de ${about} tá chegando, é ${when}. E se a gente juntasse a turma pra comemorar?`];
  };
  return { NEAR, of, next, lines };
})();
if (typeof module !== 'undefined') module.exports = Cumplices;
