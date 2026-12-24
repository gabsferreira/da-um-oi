// Terreninho: um pedaço de chão vazio em cada mundim, esperando uma coisa que você ainda não sabe sobre a pessoa.
// Pergunte, conte a resposta, e nasce um cantinho ali. Nunca cobra: quando não falta nada, ele vira jardim.
const Terreno = (() => {
  const tastes = () => (typeof Gostos === 'undefined' ? require('./gostos.js') : Gostos), rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  // kinds: quais cantinhos já respondem a pergunta. pre: entra na frente quando a resposta é um nome que o Mundim não conhece.
  const ASKS = [
    { key: 'comida', icon: '🍝', name: 'A comida do coração', ask: 'qual comida deixa você feliz na hora?', pre: 'comer ', kinds: ['comida', 'doce', 'caneca', 'boteco'], hint: 'Ex.: lasanha', picks: ['comida', 'doces', 'café', 'boteco'] },
    { key: 'musica', icon: '🎵', name: 'A trilha sonora', ask: 'que música não sai da sua cabeça esses dias?', pre: 'músicas tipo ', kinds: ['violao', 'pandeiro', 'danca', 'disco'], hint: 'Ex.: samba', picks: ['música', 'samba', 'rock', 'dança'] },
    { key: 'tela', icon: '🍿', name: 'O que roda na tela', ask: 'qual filme ou série você indica pra todo mundo?', pre: 'filmes e séries tipo ', kinds: ['claquete', 'teatro', 'videogame'], hint: 'Ex.: filmes de terror', picks: ['cinema', 'séries', 'animes', 'videogame'] },
    { key: 'lugar', icon: '🗺️', name: 'O lugar dos sonhos', ask: 'se desse pra viajar amanhã, você ia pra onde?', pre: 'viajar pra ', kinds: ['viagem', 'praia', 'barraca', 'pesca'], hint: 'Ex.: Japão', picks: ['praia', 'trilhas', 'viagem', 'cachoeira'] },
    { key: 'corpo', icon: '👟', name: 'O jeito de se mexer', ask: 'tem algum esporte que você curte, nem que seja só torcendo?', pre: 'esportes tipo ', kinds: ['bike', 'treino', 'chegada', 'bola'], hint: 'Ex.: futebol', picks: ['futebol', 'corrida', 'bike', 'yoga'] },
    { key: 'maos', icon: '✂️', name: 'O que faz com as mãos', ask: 'o que você gosta de fazer com as mãos, só por gosto?', pre: 'artesanato tipo ', kinds: ['costura', 'vaso', 'arte', 'planta', 'foto', 'computador'], hint: 'Ex.: crochê', picks: ['plantas', 'arte', 'crochê', 'fotografia'] },
    { key: 'historia', icon: '📚', name: 'A história preferida', ask: 'qual livro ou história você nunca esqueceu?', pre: 'livros tipo ', kinds: ['livro', 'estrelas'], hint: 'Ex.: contos de mistério', picks: ['livros', 'quadrinhos', 'poesia', 'astrologia'] },
    { key: 'bicho', icon: '🐾', name: 'O bicho do coração', ask: 'você é mais de gato, de cachorro ou de outro bicho?', pre: 'bichos tipo ', kinds: ['cachorro', 'gato', 'pesca'], hint: 'Ex.: gatos', picks: ['gatos', 'cachorros', 'cavalos', 'peixes'] },
  ];
  const known = (it, p, has) => it.kinds.some(k => has.has(k)) || (it.key === 'bicho' && !!p.pets?.length);
  // O que ainda não se sabe, sempre na mesma ordem pra cada pessoa e diferente entre elas.
  const open = p => {
    const has = new Set(p.likes.map(l => tastes().of(l).kind)), from = [...p.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % ASKS.length;
    return [...ASKS.slice(from), ...ASKS.slice(0, from)].filter(it => !known(it, p, has));
  };
  // A pergunta da vez. Se você já perguntou alguma (asked), ela fica até ter resposta. turn: quantas vezes pediu outra.
  const of = (p, asked = null, turn = 0) => {
    const list = open(p), at = Math.max(0, list.findIndex(it => it.key === asked?.key));
    return list.length ? { ...list[(at + turn) % list.length], left: list.length, total: ASKS.length, asked: turn % list.length === 0 && list[at].key === asked?.key ? asked.date : null } : null;
  };
  const lines = (it, name) => [`Oi, ${name}! Me bateu uma curiosidade: ${it.ask}`, `${name}, pergunta importantíssima: ${it.ask}`, `Oi, ${name}! Tô te devendo essa pergunta faz tempo: ${it.ask}`];
  // A resposta como gosto. "Feijoada" sozinha não diz nada ao planeta, "comer feijoada" ganha o piquenique.
  const answer = (it, text) => text.split(',').map(s => s.trim()).filter(Boolean).map(s => (it.kinds.includes(tastes().of(s).kind) ? s : `${it.pre}${s}`.slice(0, 80)));
  const clean = raw => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([, v]) => ASKS.some(it => it.key === v?.key) && rules().isDate(v.date)).map(([id, v]) => [id, { key: v.key, date: v.date }]));
  return { ASKS, open, of, lines, answer, clean };
})();
if (typeof module !== 'undefined') module.exports = Terreno;
