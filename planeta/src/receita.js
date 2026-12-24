// A receita do planeta: transforma os dados de um amigo em números. Sem nada de tela nem de 3D.
import Gostos from '../../src/gostos.js';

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

// Gosto escrito pela pessoa -> cantinho no planeta. O que ninguém reconhece vira uma pracinha com o texto na placa.
export const thingFor = text => Gostos.of(text).kind;

export const MAX_THINGS = 8;
export const recipe = person => {
  const seed = hash(person.id), r = random(seed);
  const pick = list => list[Math.floor(r() * list.length)];
  // As ideias de presente dividem um cantinho só, pra sobrar chão pros gostos.
  const ideas = person.gifts.filter(g => !g.done).map(g => g.text), gifts = ideas.length ? [{ kind: 'presente', place: 'Cantinho dos presentes', text: ideas[0], all: ideas, gift: true }] : [];
  // Dois gostos do mesmo tipo (vinil e rock) dividem o mesmo cantinho.
  const likes = [];
  for (const text of person.likes) {
    const { kind, place } = Gostos.of(text), same = kind !== 'placa' && likes.find(t => t.kind === kind);
    if (same) same.all.push(text);
    else if (likes.length < MAX_THINGS - gifts.length) likes.push({ kind, place, text, all: [text], gift: false });
  }
  return {
    seed,
    sea: mix(-0.1, 0.12, r()),
    tree: pick(['redonda', 'pinheiro', 'florida']),
    trees: 11 + Math.floor(r() * 6),
    petals: pick([['#ffffff', '#ffc83d', '#ff8fa3'], ['#ffffff', '#ff9f6b', '#fff0a8'], ['#ffffff', '#c9a2ff', '#ffd1dc']]),
    things: [...likes, ...gifts],
  };
};
