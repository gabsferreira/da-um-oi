// O guarda-roupa e a decoração: tudo que dá pra escolher no morador e na casa de um mundim. Aqui só ficam nomes e regras; o desenho mora em planeta/src/roupas.js e planeta/src/decoracao.js.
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
  // A casa. O que fica no jeito de fábrica combina sozinho com a cor do mundim.
  const CLOTH = [['', 'Combinando'], ['#ff8fa3', 'Chiclete'], ['#ff9a6b', 'Pêssego'], ['#ffc94d', 'Sol'], ['#6cc58f', 'Folha'], ['#4fb3bf', 'Piscina'], ['#6f9df0', 'Céu'], ['#9a7fe0', 'Uva'], ['#c98f62', 'Caramelo'], ['#fff1df', 'Baunilha'], ['#5b5470', 'Grafite']];
  const HOME = [
    { key: 'parede', name: 'Parede', icon: '🎨', swatch: true, options: [['', 'De sempre'], ['#ffd3de', 'Rosa'], ['#ffd9bf', 'Pêssego'], ['#ffeab3', 'Sol'], ['#d2ecd6', 'Menta'], ['#c6e8f2', 'Piscina'], ['#cfdcff', 'Céu'], ['#e2d5fa', 'Lilás'], ['#fff4e4', 'Baunilha'], ['#d98a6c', 'Terracota'], ['#8fb392', 'Musgo'], ['#57589c', 'Noite']] },
    { key: 'papel', name: 'Papel de parede', of: 'parede', options: [['', 'De sempre'], ['bolinhas', 'Bolinhas'], ['coracoes', 'Corações'], ['flores', 'Florzinhas'], ['estrelas', 'Estrelas'], ['nuvens', 'Nuvens'], ['folhas', 'Folhas'], ['listras', 'Listras'], ['xadrez', 'Xadrez'], ['liso', 'Lisa']] },
    { key: 'piso', name: 'Piso', icon: '🪵', options: [['', 'De sempre'], ['clara', 'Madeira clara'], ['nogueira', 'Madeira escura'], ['xadrez', 'Xadrez'], ['azulejo', 'Azulejo'], ['carpete', 'Carpete'], ['grama', 'Grama']] },
    { key: 'sofa', name: 'Sofá', icon: '🛋️', options: [['', 'Sofazinho'], ['poltrona', 'Poltrona'], ['rede', 'Rede'], ['pufe', 'Pufe'], ['balanco', 'Balanço']] },
    { key: 'tecido', name: 'Cor do tecido', of: 'sofa', swatch: true, options: CLOTH },
    { key: 'tapete', name: 'Tapete', icon: '🧶', options: [['', 'Redondo'], ['coracao', 'Coração'], ['estrela', 'Estrela'], ['nuvem', 'Nuvem'], ['arcoiris', 'Arco-íris'], ['margarida', 'Margarida'], ['melancia', 'Melancia'], ['nenhum', 'Sem tapete']] },
    { key: 'colcha', name: 'Cama', icon: '🛏️', swatch: true, options: CLOTH },
    { key: 'luz', name: 'Luz', icon: '💡', options: [['', 'Abajur'], ['cogumelo', 'Cogumelo'], ['lua', 'Luazinha'], ['lava', 'Lava'], ['disco', 'Globo de festa']] },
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
  const known = (raw, parts) => { const out = {}; if (raw && typeof raw === 'object') for (const { key, options } of parts) if (raw[key] && options.some(o => o[0] === raw[key])) out[key] = raw[key]; return out; };
  const cleanHome = raw => { const out = known(raw, HOME); return Object.keys(out).length ? out : null; };
  const clean = raw => {
    const out = known(raw, PARTS);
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
  const mood = { parede: 0.8, papel: 0.8, piso: 0.7, sofa: 0.75, tecido: 0.4, tapete: 0.8, colcha: 0.4, luz: 0.7 };
  const surpriseHome = (rnd = Math.random) => {
    const out = {};
    for (const { key, options } of HOME) if (rnd() < mood[key]) out[key] = options[1 + Math.floor(rnd() * (options.length - 1))][0];
    if (out.tapete === 'nenhum') delete out.tapete;
    return cleanHome(out);
  };
  return { HOME, PARTS, clean, cleanHome, dye, hasHair, options, surprise, surpriseHome, wear };
})();
if (typeof module !== 'undefined') module.exports = Visual;
