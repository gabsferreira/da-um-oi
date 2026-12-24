// O guarda-roupa: tudo que dá pra escolher no morador de um mundim. Aqui só ficam nomes e regras; o desenho mora em planeta/src/roupas.js.
const Visual = (() => {
  // A primeira opção de cada lista é o jeito de fábrica e nunca é guardada.
  const PARTS = [
    { key: 'cor', name: 'Cor', icon: '🎨', swatch: true, options: [['', 'De nascença'], ['#a9dcc3', 'Menta'], ['#ffd977', 'Sol'], ['#bcd3ff', 'Céu'], ['#ffc4a3', 'Pêssego'], ['#dcc8f5', 'Lilás'], ['#ffb3c6', 'Chiclete'], ['#9fdcec', 'Piscina'], ['#fff1df', 'Baunilha'], ['#f0c8a0', 'Mel'], ['#c98f62', 'Caramelo'], ['#8a5a3f', 'Cacau']] },
    { key: 'cabelo', name: 'Cabelo', icon: '💇', options: [['', 'Só o broto'], ['curto', 'Curtinho'], ['franja', 'Franja'], ['cacheado', 'Cacheado'], ['black', 'Black'], ['longo', 'Comprido'], ['coque', 'Coque'], ['chiquinhas', 'Chiquinhas'], ['trancas', 'Tranças'], ['moicano', 'Moicano']] },
    { key: 'tinta', name: 'Cor do cabelo', of: 'cabelo', options: [['', 'Castanho', '#6b4030'], ['preto', 'Preto', '#33262f'], ['ruivo', 'Ruivo', '#d9663a'], ['loiro', 'Loiro', '#f2c766'], ['grisalho', 'Grisalho', '#d9d6e0'], ['rosa', 'Rosa', '#ff8fb5'], ['azul', 'Azul', '#6f9df0'], ['verde', 'Verde', '#58b98a']] },
    { key: 'rosto', name: 'Rosto', icon: '👓', options: [['', 'Limpo'], ['limpo', 'Limpo'], ['oculos', 'Óculos'], ['quadrados', 'Quadrados'], ['escuros', 'Escuros'], ['cilios', 'Cílios'], ['sardas', 'Sardas']] },
    { key: 'barba', name: 'Barba', of: 'rosto', options: [['', 'Sem barba'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['cheia', 'Barba'], ['barbao', 'Barbão']] },
    { key: 'cabeca', name: 'Cabeça', icon: '🎩', options: [['', 'Nada'], ['bone', 'Boné'], ['gorro', 'Gorro'], ['palha', 'Chapéu'], ['laco', 'Laço'], ['flor', 'Flor'], ['lenco', 'Lenço'], ['fone', 'Fone']] },
    { key: 'roupa', name: 'Roupa', icon: '👕', options: [['', 'Pelo gosto'], ['nada', 'Sem roupa'], ['listrada', 'Listrada'], ['jardineira', 'Jardineira'], ['canarinho', 'Canarinho'], ['saia', 'Saia'], ['cachecol', 'Cachecol'], ['gravata', 'Gravatinha'], ['avental', 'Avental']] },
  ];
  // Sem escolha, ele se veste conforme o primeiro gosto.
  const BY_LIKE = {
    disco: 'fone', pandeiro: 'fone', violao: 'fone', videogame: 'fone', chegada: 'faixa', bola: 'faixa', treino: 'faixa', bike: 'faixa', livro: 'oculos', computador: 'oculos', costura: 'oculos', foto: 'oculos',
    claquete: 'gravata', dados: 'gravata', danca: 'gravata', teatro: 'gravata', boteco: 'gravata', praia: 'escuros', carro: 'escuros', viagem: 'escuros', comida: 'avental', doce: 'avental', caneca: 'avental', vaso: 'avental', arte: 'avental', planta: 'avental',
  };
  const wear = kind => BY_LIKE[kind] || 'cachecol';
  // As opções de uma lista pra quem tem este primeiro gosto. Se o gosto já põe óculos, dá pra tirar.
  const options = (key, kind) => {
    const list = part(key).options, glasses = key === 'rosto' && ['oculos', 'escuros'].includes(wear(kind));
    return key !== 'rosto' ? list : glasses ? list.map(o => o[0] ? o : ['', 'Pelo gosto']) : list.filter(o => o[0] !== 'limpo');
  };
  const part = key => PARTS.find(p => p.key === key);
  const dye = look => (part('tinta').options.find(o => o[0] === (look?.tinta || '')) || part('tinta').options[0])[2];
  // Guarda só o que é conhecido e diferente do jeito de fábrica. Nada escolhido: null.
  const clean = raw => {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    for (const { key, options } of PARTS) if (raw[key] && options.some(o => o[0] === raw[key])) out[key] = raw[key];
    // Barba também usa a cor do cabelo.
    if (out.tinta && !hasHair(out)) delete out.tinta;
    return Object.keys(out).length ? out : null;
  };
  const hasHair = look => !!(look?.cabelo || look?.barba);
  // Sorteio: um pouco de cada coisa, sem encher demais.
  const chance = { cor: 0.6, cabelo: 0.92, tinta: 0.7, rosto: 0.45, barba: 0.25, cabeca: 0.35, roupa: 0.7 };
  const surprise = (rnd = Math.random) => {
    const out = {};
    for (const { key, options } of PARTS) if (rnd() < chance[key]) out[key] = options[1 + Math.floor(rnd() * (options.length - 1))][0];
    if (out.roupa === 'nada') delete out.roupa;
    if (out.rosto === 'limpo') delete out.rosto;
    return clean(out);
  };
  return { PARTS, clean, dye, hasHair, options, surprise, wear };
})();
if (typeof module !== 'undefined') module.exports = Visual;
