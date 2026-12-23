// A receita do planeta: transforma os dados de um amigo em números. Sem nada de tela nem de 3D.
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

// 1 = florido (falou há pouco), 0 = mato alto e noite. ratio vem de Oi.status: 1 é a hora combinada.
export const freshness = ratio => 1 - smooth(0.35, 2, ratio);

export const hash = text => [...text].reduce((n, c) => Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
export const random = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Gosto escrito pela pessoa -> objeto no chão. O que ninguém reconhece vira uma placa com o texto.
const THINGS = [
  ['disco', /\b(vinil|vinis|discos?|musicas?|rock|jazz|mpb|shows?)\b/],
  ['pandeiro', /\b(samba|pagode|pandeiro|carnaval|forro|choro)\b/],
  ['caneca', /\b(cafe|cafes|cha|chas|chocolate quente|caneca)\b/],
  ['vaso', /\b(ceramica|argila|artesanato|escultura)\b/],
  ['dados', /\b(jogos?|tabuleiro|rpg|catan|xadrez|baralho)\b/],
  ['barraca', /\b(trilhas?|acampar|acampamento|camping|montanha|natureza|viagem|viagens|viajar)\b/],
  ['claquete', /\b(filmes?|cinema|series?|terror)\b/],
  ['chegada', /\b(corridas?|correr|maratona|bike|pedalar|academia)\b/],
  ['planta', /\b(plantas?|jardim|jardinagem|suculentas?|flores)\b/],
  ['livro', /\b(livros?|ler|leitura|poesia|quadrinhos|mangas?)\b/],
  ['bola', /\b(futebol|bola|volei|basquete|tenis)\b/],
];
const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const thingFor = text => THINGS.find(([, re]) => re.test(plain(text)))?.[0] || 'placa';

export const MAX_THINGS = 5;
export const recipe = person => {
  const seed = hash(person.id), r = random(seed);
  const pick = list => list[Math.floor(r() * list.length)];
  const things = [
    ...person.gifts.filter(g => !g.done).map(g => ({ kind: 'presente', text: g.text, gift: true })).slice(0, 2),
  ];
  const likes = person.likes.slice(0, MAX_THINGS - things.length).map(text => ({ kind: thingFor(text), text, gift: false }));
  return {
    seed,
    sea: mix(-0.1, 0.12, r()),
    tree: pick(['redonda', 'pinheiro', 'florida']),
    trees: 11 + Math.floor(r() * 6),
    petals: pick([['#ffffff', '#ffc83d', '#ff8fa3'], ['#ffffff', '#ff9f6b', '#fff0a8'], ['#ffffff', '#c9a2ff', '#ffd1dc']]),
    things: [...likes, ...things],
  };
};
