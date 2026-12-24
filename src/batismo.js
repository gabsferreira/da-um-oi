// Batismo: o nome que você dá pro mundim de alguém. As ideias nascem do que a pessoa gosta, dos bichos dela e do próprio nome.
const Batismo = (() => {
  const MAX = 28;
  // Cada gosto vira o sobrenome do lugar: "Serra do Café", "Vila do Samba".
  const OF = {
    violao: 'do Violão', pandeiro: 'do Samba', danca: 'da Dança', carro: 'do Motor', videogame: 'do Joystick', dados: 'dos Dados', computador: 'dos Robôs', caneca: 'do Café',
    doce: 'do Brigadeiro', boteco: 'do Boteco', comida: 'do Piquenique', cachorro: 'dos Cachorros', gato: 'dos Gatos', praia: 'da Maré', pesca: 'do Peixe', viagem: 'das Malas',
    barraca: 'da Trilha', teatro: 'do Teatro', claquete: 'do Cinema', livro: 'dos Livros', foto: 'do Retrato', estrelas: 'da Lua', costura: 'do Crochê', vaso: 'do Barro',
    arte: 'das Tintas', bike: 'da Bicicleta', treino: 'do Suor', chegada: 'da Chegada', bola: 'da Bola', planta: 'das Plantas', soneca: 'da Soneca', disco: 'do Vinil', placa: 'do Coração',
  };
  const LAND = ['Vila', 'Serra', 'Ilha', 'Porto', 'Vale', 'Morro', 'Recanto', 'Baía'];
  const clean = v => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, MAX).join('').trim() : '');
  // Mistura fixa por pessoa: a lista não dança a cada visita.
  const dice = text => { let n = 7; for (const c of text) n = (n * 31 + c.codePointAt(0)) % 2147483647; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; };
  // Tudo que combina com a pessoa, já na ordem de mostrar: um do nome, um do gosto, um do bicho, e assim por diante.
  const ideas = ({ id = '', nick = '', kinds = [], pets = [] }) => {
    const roll = dice(id + nick), spin = Math.floor(roll() * LAND.length), land = i => LAND[(spin + i) % LAND.length], some = [...new Set(kinds)].filter(k => OF[k]);
    const own = nick ? [`${nick.normalize('NFD').replace(/[\u0301\u0302]/g, '').normalize('NFC').replace(/[lrsz]$/i, '')}lândia`, `Nova ${nick}`, `Vila ${nick}`, `Planeta ${nick}`] : [], fur = pets.filter(Boolean).flatMap(n => [`Reino de ${n}`, `Terra de ${n}`]);
    const taste = Array.from({ length: LAND.length }, (_, i) => some.map((k, j) => `${land(i * 3 + j)} ${OF[k]}`)).flat(), free = ['Vila do Abraço', 'Porto Saudade', 'Vale do Riso', 'Morro da Boa Prosa'];
    const out = [], piles = [own, taste, fur, taste.slice(some.length || 1), free].map(q => [...q]);
    while (piles.some(q => q.length)) for (const q of piles) if (q.length) out.push(q.shift());
    return [...new Set(out)].filter(t => [...t].length <= MAX);
  };
  // Quatro por vez. Chegou no fim, volta pro começo.
  const page = (list, at, size = 4) => Array.from({ length: Math.min(size, list.length) }, (_, i) => list[(at * size + i) % list.length]);
  // A assinatura do postal e do modo sonho.
  const sign = (world, name) => (world ? `${world}, mundim de ${name}` : `mundim de ${name}`);
  return { MAX, OF, clean, ideas, page, sign };
})();
if (typeof module !== 'undefined') module.exports = Batismo;
