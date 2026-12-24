// O dia de quem mora no planeta: o que combina com cada hora e com os gostos do amigo.
// Aqui fica só a escolha e o texto. Os gestos estão em ator.js e os objetos de cena em afazeres.js.

// pose: o gesto. prop: o que segura. set: o que aparece em volta. at: onde fica no quintal, [x, z]. held: o instante que vale com o movimento reduzido.
// calm: combina também com saudade. fan: gostos que fazem ele escolher isso mais vezes.
export const CHORES = {
  alongar: { hours: ['manha'], pose: 'stretch', icon: '☀️', at: [-0.12, 0.27], held: 1.2, dur: 8, fan: ['treino', 'chegada', 'bike', 'bola'], text: 'se espreguiçando' },
  cafe: { hours: ['manha', 'tarde'], pose: 'sip', prop: 'caneca', icon: '☕', at: [-0.16, 0.2], held: 0.2, dur: 13, calm: true, fan: ['caneca', 'doce'], text: { manha: 'tomando o primeiro café', tarde: 'tomando o cafezinho da tarde' } },
  varrer: { hours: ['manha'], pose: 'sweep', prop: 'vassoura', icon: '🍃', at: [0.03, 0.2], held: 0.5, dur: 10, fan: ['planta'], text: 'varrendo as folhinhas da porta' },
  regar: { hours: ['manha', 'dia'], pose: 'water', prop: 'planta', icon: '🌱', at: [-0.3, 0.14], held: 0, dur: 9, calm: true, fan: ['planta', 'vaso'], text: 'regando as flores' },
  pipa: { hours: ['dia', 'tarde'], pose: 'kite', set: 'pipa', icon: '🪁', at: [0.17, 0.27], held: 0.6, dur: 17, fan: ['praia', 'viagem', 'bola', 'bike', 'videogame'], text: 'soltando pipa' },
  bolhas: { hours: ['dia', 'tarde'], pose: 'blow', prop: 'argola', set: 'bolhas', icon: '🫧', at: [-0.1, 0.28], held: 1.3, dur: 14, fan: ['danca', 'cachorro', 'gato', 'teatro'], text: 'soprando bolhas de sabão' },
  lanche: { hours: ['dia'], pose: 'sip', prop: 'comida', icon: '🍕', at: [0.02, 0.26], held: 0.2, dur: 12, calm: true, fan: ['comida', 'boteco', 'doce'], text: 'fazendo um lanchinho' },
  carta: { hours: ['dia', 'tarde'], pose: 'write', prop: 'carta', icon: '✏️', at: [-0.18, 0.22], held: 0.3, dur: 13, calm: true, fan: ['livro', 'arte', 'costura', 'computador'], text: 'escrevendo uma carta pra você' },
  poente: { hours: ['tarde'], pose: 'sit', icon: '🌇', at: [-0.24, 0.2], held: 0, dur: 11, calm: true, fan: ['foto', 'praia', 'violao'], text: 'vendo a tarde cair' },
  fogueira: { hours: ['noite'], pose: 'toast', prop: 'espeto', set: 'fogueira', icon: '🔥', at: [-0.06, 0.22], held: 0.4, dur: 19, fan: ['barraca', 'violao', 'comida', 'doce', 'boteco'], text: 'assando marshmallow na fogueira' },
  lampiao: { hours: ['noite'], pose: 'carry', prop: 'lampiao', icon: '🌙', at: [0.02, 0.27], held: 0, dur: 7, fan: ['foto', 'teatro', 'viagem', 'claquete'], text: 'passeando de lampião' },
  leitura: { hours: ['noite'], pose: 'read', prop: 'livro', set: 'vela', icon: '📖', at: [-0.17, 0.2], held: 0, dur: 14, calm: true, fan: ['livro', 'claquete', 'soneca'], text: 'lendo antes de dormir' },
  // Só com a toalha do rolê estendida: senta na beirada, com a caneca.
  toalha: { hours: ['manha', 'dia', 'tarde', 'noite'], when: 'spread', pose: 'sip', prop: 'caneca', icon: '🧺', at: [0.03, 0.31], held: 0.2, dur: 15, calm: true, fan: [], text: 'na toalha, pensando no rolê de vocês' },
  ceu: { hours: ['noite'], pose: 'gaze', icon: '⭐', at: [0.0, 0.27], held: 0.4, dur: 12, calm: true, fan: ['estrelas', 'viagem', 'barraca'], text: 'contando estrelas' },
};
// O dia dentro de casa. at: os lugares do quarto (PLACES, em casa.js).
export const ROOM = {
  cama: { hours: ['manha'], pose: 'pat', icon: '🛏️', at: ['beirada'], held: 0.4, dur: 8, fan: ['soneca'], text: 'arrumando a cama' },
  dentes: { hours: ['manha', 'noite'], pose: 'brush', prop: 'escova', icon: '🪥', at: ['tapete', 'frente'], held: 0.3, dur: 9, fan: [], text: 'escovando os dentes' },
  cafe: { hours: ['manha', 'tarde'], pose: 'sip', prop: 'caneca', icon: '☕', at: ['sofa', 'mesa'], held: 0.2, dur: 13, calm: true, fan: ['caneca', 'doce'], text: { manha: 'tomando o primeiro café', tarde: 'tomando o cafezinho da tarde' } },
  faxina: { hours: ['manha', 'dia'], pose: 'sweep', prop: 'vassoura', icon: '🧹', at: ['frente', 'tapete'], held: 0.5, dur: 10, fan: ['planta'], text: 'dando uma varrida na sala' },
  mesinha: { hours: ['manha', 'dia'], pose: 'water', prop: 'planta', icon: '💐', at: ['mesa'], held: 0, dur: 9, calm: true, fan: ['planta', 'vaso'], text: 'regando as flores da mesa' },
  meia: { hours: ['dia', 'tarde'], pose: 'dance', icon: '🧦', at: ['tapete'], held: 0.3, dur: 10, fan: ['danca', 'disco', 'pandeiro', 'violao'], text: 'dançando de meia no tapete' },
  quadros: { hours: ['dia', 'tarde', 'noite'], pose: 'admire', icon: '🖼️', at: ['parede'], held: 0.8, dur: 10, calm: true, fan: ['foto', 'arte'], text: 'olhando as lembranças de vocês' },
  carta: { hours: ['dia', 'tarde'], pose: 'write', prop: 'carta', icon: '✏️', at: ['sofa', 'tapete'], held: 0.3, dur: 13, calm: true, fan: ['livro', 'arte', 'costura', 'computador'], text: 'escrevendo uma carta pra você' },
  janela: { hours: ['tarde', 'noite'], pose: 'gaze', icon: '🪟', at: ['janela'], held: 0.4, dur: 11, calm: true, fan: ['estrelas', 'viagem'], text: { tarde: 'vendo o sol cair pela janela', noite: 'contando estrelas pela janela' } },
  leitura: { hours: ['noite'], pose: 'read', prop: 'livro', icon: '📖', at: ['sofa'], held: 0, dur: 14, calm: true, fan: ['livro', 'claquete', 'soneca'], text: 'lendo antes de dormir' },
  chocolate: { hours: ['noite'], pose: 'sip', prop: 'caneca', icon: '🍫', at: ['sofa', 'tapete'], held: 0.2, dur: 13, calm: true, fan: ['doce', 'caneca', 'comida'], text: 'tomando chocolate quente' },
  sombra: { hours: ['noite'], pose: 'puppet', set: 'sombra', icon: '🐰', at: ['sombra'], held: 0.3, dur: 19, fan: ['teatro', 'claquete', 'cachorro', 'gato'], text: 'fazendo bichinho de sombra na parede' },
};
// A que horas cada cantinho chama mais. Fora da hora ele ainda pode ir, só que menos.
const SUITS = {
  manha: ['caneca', 'planta', 'bike', 'chegada', 'treino', 'pesca', 'cachorro'],
  dia: ['bola', 'praia', 'comida', 'carro', 'computador', 'vaso', 'arte', 'costura', 'foto', 'cachorro', 'dados', 'viagem', 'bike', 'pesca'],
  tarde: ['violao', 'pandeiro', 'livro', 'gato', 'doce', 'arte', 'costura', 'disco', 'foto', 'caneca', 'teatro', 'soneca', 'praia'],
  noite: ['estrelas', 'disco', 'danca', 'claquete', 'boteco', 'videogame', 'barraca', 'dados', 'livro', 'violao', 'teatro', 'pandeiro'],
};
export const suits = (kind, hour) => !!SUITS[hour]?.includes(kind);

// Sorteio com peso.
export const draw = (list, weight, rnd) => { let left = rnd() * list.reduce((n, it) => n + weight(it), 0); return list.find(it => (left -= weight(it)) < 0) || list.at(-1); };

// O próximo afazer. kinds: os gostos do amigo. low: bateu saudade, só os sossegados. last: o de antes, pra não repetir. from: CHORES, no quintal, ou ROOM, dentro de casa.
// spread: a toalha do rolê. 0 sem toalha, 1 marcado, 2 é hoje.
export const chore = ({ hour = 'dia', kinds = [], low = false, last = null, from = CHORES, spread = 0 }, rnd) => {
  const fit = Object.keys(from).filter(k => from[k].hours.includes(hour) && (!from[k].when || spread) && (!low || from[k].calm)), fresh = fit.filter(k => k !== last);
  return draw(fresh.length ? fresh : fit, k => (from[k].when ? spread * 2 : from[k].fan.some(f => kinds.includes(f)) ? 2.6 : 1) * (low && k === 'carta' ? 2 : 1), rnd);
};
export const doing = (key, name, hour = 'dia') => { const it = CHORES[key] || ROOM[key]; return it ? `${name} tá ${typeof it.text === 'string' ? it.text : it.text[hour] || Object.values(it.text)[0]}.` : ''; };
