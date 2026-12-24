// Os bichos de verdade de cada amigo: moram no mundim com o nome que têm. Aqui ficam nomes e regras; o desenho mora em planeta/src/bichinhos.js.
const Bichos = (() => {
  const MAX = 3;
  // cor: a pelagem de quem não escolheu nenhuma.
  const KINDS = [
    { key: 'cachorro', name: 'Cachorro', icon: '🐶', cor: 'caramelo', words: ['dog', 'doguinho', 'cadela', 'cão', 'cachorrinha'] },
    { key: 'gato', name: 'Gato', icon: '🐱', cor: 'laranja', words: ['gata', 'gatinho', 'gatinha', 'felino'] },
    { key: 'passarinho', name: 'Passarinho', icon: '🐦', cor: 'azul', words: ['pássaro', 'calopsita', 'periquito', 'canário', 'papagaio', 'ave'] },
    { key: 'coelho', name: 'Coelho', icon: '🐰', cor: 'branco', words: ['coelha', 'coelhinho'] },
    { key: 'hamster', name: 'Hamster', icon: '🐹', cor: 'caramelo', words: ['porquinho da índia', 'ratinho', 'roedor'] },
    { key: 'tartaruga', name: 'Tartaruga', icon: '🐢', cor: 'verde', words: ['jabuti', 'cágado'] },
    { key: 'peixe', name: 'Peixe', icon: '🐠', cor: 'laranja', words: ['peixinho', 'aquário', 'betta'] },
  ];
  const COLORS = [['caramelo', 'Caramelo', '#dda15e'], ['laranja', 'Laranja', '#f5924b'], ['marrom', 'Marrom', '#8f5d40'], ['preto', 'Preto', '#4b4353'], ['cinza', 'Cinza', '#aaa6b8'], ['branco', 'Branco', '#fff4e6'], ['amarelo', 'Amarelo', '#ffd95a'], ['verde', 'Verde', '#6cc08a'], ['azul', 'Azul', '#7fb2f2'], ['rosa', 'Rosa', '#ff9fb8']];
  const of = key => KINDS.find(k => k.key === key) || null;
  const hex = pet => (COLORS.find(c => c[0] === pet.cor) || COLORS.find(c => c[0] === of(pet.kind).cor))[2];
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const same = (a, b) => a.kind === b.kind && plain(a.name) === plain(b.name);
  // Só entra bicho conhecido, com nome. Cor de fábrica nem precisa ser guardada.
  const clean = raw => {
    const out = [];
    for (const p of Array.isArray(raw) ? raw : []) {
      const kind = of(p?.kind), name = typeof p?.name === 'string' ? p.name.trim().slice(0, 24) : '';
      if (!kind || !name || out.length >= MAX || out.some(o => same(o, { kind: kind.key, name }))) continue;
      out.push({ kind: kind.key, name, ...(COLORS.some(c => c[0] === p.cor) && p.cor !== kind.cor && { cor: p.cor }) });
    }
    return out;
  };
  const text = pet => `${pet.name}, ${of(pet.kind).name.toLowerCase()}`;
  // Perguntar do bicho é o jeito mais fácil do mundo de puxar papo.
  const lines = (pet, n) => [`Oi, ${n}! Como tá ${pet.name}? Manda foto!`, `${n}, me conta a última arte de ${pet.name}!`, `Oi, ${n}! Lembrei de ${pet.name} hoje. E você, como tá?`];
  return { MAX, KINDS, COLORS, of, hex, same, clean, text, lines };
})();
if (typeof module !== 'undefined') module.exports = Bichos;
