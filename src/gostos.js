// Os gostos que o Mundim conhece. Cada um vira um cantinho no planeta, com nome, figurinha e assuntos pra puxar conversa.
// A ordem importa: o primeiro que combina com o texto ganha. O que ninguém reconhece vira uma pracinha com placa.
const Gostos = (() => {
  const LIST = [
    ['violao', '🎸', 'Palquinho', /\b(viol(ao|oes|ino)|guitarras?|ukulele|cavaquinho|baixo|bateria|piano|teclado|cantar|canto|karaoke|bandas?|tocar)\b/, ['Tá tocando alguma música nova?', 'Quando sai o próximo show? Quero lugar na primeira fila!']],
    ['pandeiro', '🪘', 'Roda de samba', /\b(sambas?|pagodes?|pandeiro|carnaval|forro|choro|chorinho|roda)\b/, ['Tem roda boa pra ir esses dias?', 'Qual samba não sai da sua cabeça?']],
    ['danca', '🪩', 'Pistinha', /\b(danca|dancar|baladas?|festas?|festival|funk|zouk|salsa|tango|bale|ballet)\b/, ['Quando a gente vai dançar?', 'Qual música faz você levantar da cadeira na hora?']],
    ['carro', '🚗', 'Oficina', /\b(carros?|motos?|motocicletas?|formula ?1|f1|kart|automobilismo|corridas? de (carro|kart|moto))\b/, ['Viu a última corrida?', 'Se desse pra pegar a estrada agora, você iria pra onde?']],
    ['videogame', '🎮', 'Fliperama', /\b(videogames?|video game|games?|gamer|jogos? (online|eletronicos?|de pc)|nintendo|playstation|xbox|switch|zelda|mario|pokemon|minecraft|fortnite|valorant|lol|league of legends|fliperama|arcade)\b/, ['Tá jogando o quê agora?', 'Bora uma partida essa semana?']],
    ['dados', '🎲', 'Tabuleirão', /\b(jogos?|tabuleiros?|rpg|catan|xadrez|baralho|cartas|poker|truco|domino|quebra.?cabecas?|sinuca)\b/, ['Quando sai a próxima noite de jogos?', 'Qual jogo tá valendo a pena aprender?']],
    ['computador', '💻', 'Laboratório', /\b(programa(cao|r)|codigos?|computador(es)?|tecnologia|robos?|robotica|ia|inteligencia artificial|startups?|design|internet|eletronica)\b/, ['No que você anda mexendo ultimamente?', 'Tem algum projeto novo saindo do forno?']],
    ['caneca', '☕', 'Cafeteria', /\b(cafe|cafes|cafezinho|cafeterias?|cappuccino|cha|chas|matcha|chocolate quente|caneca|padaria|brunch)\b/, ['Bora tomar um café?', 'Descobriu alguma cafeteria boa?']],
    ['doce', '🍦', 'Doceria', /\b(doces?|chocolates?|sorvetes?|brigadeiros?|bolos?|confeitaria|sobremesas?|acai|brownie|cookies?)\b/, ['Qual foi o último doce que valeu cada caloria?', 'Tô te devendo um sorvete. Quando?']],
    ['boteco', '🍻', 'Boteco', /\b(cerveja|cervejas|bar|bares|boteco|vinhos?|drinks?|coquetel|coqueteis|gin|happy hour|chopp?|cachaca)\b/, ['Quando a gente senta num boteco pra botar o papo em dia?', 'Descobriu algum lugar novo pra gente ir?']],
    ['comida', '🧺', 'Piquenique', /\b(comidas?|comer|cozinh(a|ar)|culinaria|gastronomia|receitas?|pizzas?|hamburguer(es)?|churrascos?|sushi|japones(a)?|massas?|macarrao|lasanha|taco|tacos|restaurantes?|cachorro.quente|pao|paes|queijos?|piquenique)\b/, ['O que você cozinhou de bom esses dias?', 'Me indica um lugar bom pra comer?']],
    ['cachorro', '🐶', 'Cantinho dos bichos', /\b(cachorr(o|a|os|as|inho|inha)|dogs?|caes|cao|pets?|animais|bichos?|cavalos?)\b/, ['Como tá o dog? Manda foto!', 'Bora levar o cachorro pra passear?']],
    ['gato', '🐱', 'Reino do gato', /\b(gat(o|a|os|as|inho|inha|inhos|inhas)|felinos?|cats?)\b/, ['Manda foto do gato!', 'O que o gato aprontou essa semana?']],
    ['praia', '🏖️', 'Prainha', /\b(praias?|mar|surf|surfar|nadar|natacao|piscina|mergulho|sol|litoral|ilhas?|stand.?up paddle|vela)\b/, ['Quando foi a última praia?', 'Bora pegar um sol quando der?']],
    ['pesca', '🎣', 'Píer', /\b(pesc(a|ar|aria)|peixes?|aquarios?|lago|rio)\b/, ['Deu peixe da última vez?', 'Me conta uma história de pescador?']],
    ['viagem', '🧳', 'Aeroportinho', /\b(viage(m|ns)|viajar|mochilao|turismo|avi(ao|oes)|intercambio|idiomas?|linguas?|japao|paris|italia|portugal|disney)\b/, ['Qual vai ser a próxima viagem?', 'Se você pudesse embarcar amanhã, iria pra onde?']],
    ['barraca', '⛺', 'Acampamento', /\b(trilhas?|acampar|acampamento|camping|montanhas?|natureza|cachoeiras?|escalada|escalar|mato|sitio|fazenda|escoteiro)\b/, ['Fez alguma trilha boa ultimamente?', 'Bora marcar um mato qualquer dia?']],
    ['teatro', '🎭', 'Teatrinho', /\b(teatros?|musicais|musical|stand.?up|comedia|humor|improviso|circo|opera)\b/, ['Tem peça boa em cartaz?', 'Qual foi a última coisa que fez você chorar de rir?']],
    ['claquete', '🎬', 'Cineminha', /\b(filmes?|cinema|series?|terror|novelas?|netflix|animes?|documentarios?|desenhos? animados?|star wars|marvel|doramas?)\b/, ['Viu alguma coisa boa esses dias?', 'Me indica um filme pra esse fim de semana?']],
    ['livro', '📖', 'Biblioteca', /\b(livros?|ler|leituras?|literatura|poesias?|poemas?|quadrinhos|hqs?|mangas?|escrever|escrita|romances?|historia|filosofia|harry potter)\b/, ['O que você tá lendo?', 'Me indica um livro que não dá pra largar?']],
    ['foto', '📷', 'Estúdio de fotos', /\b(fotos?|fotografias?|fotografar|cameras?|polaroid|videos?|filmar)\b/, ['Tirou alguma foto boa ultimamente? Manda aí!', 'Vamos marcar uma volta só pra tirar foto?']],
    ['estrelas', '🔭', 'Observatório', /\b(estrelas?|astronomia|astrologia|signos?|espaco|planetas?|lua|ceu|universo|foguetes?|taro|ficcao cientifica|ciencias?)\b/, ['Viu a lua ontem?', 'O que os astros andam aprontando por aí?']],
    ['costura', '🧶', 'Ateliê de linhas', /\b(croche|trico|costuras?|costurar|bordados?|bordar|moda|roupas?|brechos?|maquiagem|tecidos?|sapatos?|tenis de marca)\b/, ['Tá fazendo alguma peça nova?', 'Achou alguma coisa boa em brechó?']],
    ['vaso', '🏺', 'Ateliê de cerâmica', /\b(ceramicas?|argila|barro|artesanato|esculturas?|marcenaria)\b/, ['O que saiu do forno por último?', 'Tem peça nova pra eu ver?']],
    ['arte', '🎨', 'Ateliê', /\b(artes?|pintura|pintar|desenhos?|desenhar|aquarela|ilustracao|museus?|exposicao|exposicoes|grafite|tatuage(m|ns)|lettering|decoracao|arquitetura)\b/, ['Tá criando alguma coisa nova?', 'Tem exposição boa pra gente ver?']],
    ['bike', '🚲', 'Ciclovia', /\b(bikes?|bicicletas?|pedal|pedalar|ciclismo|patins|skate|patinete)\b/, ['Pedalou por onde essa semana?', 'Bora dar uma volta no domingo?']],
    ['treino', '🏋️', 'Academia', /\b(academia|musculacao|yoga|ioga|pilates|crossfit|treinos?|treinar|luta|lutas|boxe|jiu.?jitsu|muay thai|judo|karate|ginastica|meditacao)\b/, ['Como andam os treinos?', 'Bateu alguma meta nova?']],
    ['chegada', '🏁', 'Pista de corrida', /\b(corridas?|correr|maratonas?|triatlo|caminhadas?|caminhar|atletismo)\b/, ['Já escolheu a próxima prova?', 'Quantos km essa semana?']],
    ['bola', '⚽', 'Campinho', /\b(futebol|bola|volei|futevolei|basquete|tenis|beach tennis|futsal|handebol|esportes?|copa|flamengo|corinthians|palmeiras|sao paulo fc|vasco|gremio|cruzeiro|atletico|botafogo|fluminense|santos|nba)\b/, ['Viu o jogo?', 'Quando sai um futebolzinho?']],
    ['planta', '🪴', 'Estufa', /\b(plantas?|plantinhas?|jardim|jardinagem|suculentas?|flores|flor|hortas?|orquideas?|cactos?|samambaias?)\b/, ['Como andam as plantinhas?', 'Tem mudinha sobrando aí?']],
    ['soneca', '💤', 'Rede da soneca', /\b(dormir|soneca|cochilo|descansar|descanso|preguica|rede|cama|sossego|ficar em casa)\b/, ['Tá descansando direitinho?', 'Bora marcar um programa bem sossegado?']],
    ['disco', '🎶', 'Cantinho do som', /\b(vinil|vinis|discos?|musicas?|rock|jazz|mpb|pop|rap|hip ?hop|k.?pop|sertanejo|blues|metal|indie|shows?|playlists?|dj|spotify|reggae|trap)\b/, ['O que não sai da sua playlist?', 'Me manda uma música pra eu ouvir hoje?']],
  ];
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const PLACA = { kind: 'placa', icon: '💛', place: 'Pracinha', topics: [] };
  const ALL = LIST.map(([kind, icon, place, re, topics]) => ({ kind, icon, place, re, topics }));
  const of = text => { const t = plain(text); return ALL.find(g => g.re.test(t)) || PLACA; };
  // Ideias de presente por gosto: do feito em casa ao comprado. Nada caro, nada de marca.
  const GIFTS = {
    violao: ['Jogo de cordas novo', 'Ingresso pra um show', 'Palhetas numa latinha', 'Uma música gravada por você'],
    pandeiro: ['Noite numa roda de samba', 'Livro sobre a história do samba', 'Playlist com os sambas de vocês', 'Camiseta de escola de samba'],
    danca: ['Uma aula de dança em dupla', 'Globo espelhado pequeno', 'Playlist pra dançar na sala', 'Ingresso pra uma festa'],
    carro: ['Miniatura do carro dos sonhos', 'Uma lavagem completa', 'Playlist pra pegar a estrada', 'Volta de kart em dupla'],
    videogame: ['Crédito na loja do videogame', 'Camiseta do jogo preferido', 'Suporte pro controle', 'Noite de partidas com pizza'],
    dados: ['Jogo de cartas de bolso', 'Quebra-cabeça de mil peças', 'Noite de jogos com pizza', 'Saquinho pra guardar os dados'],
    computador: ['Luminária pra mesa', 'Suporte pro notebook', 'Adesivos pro computador', 'Um bichinho pra morar na mesa'],
    caneca: ['Pacote de café especial', 'Caneca bonita', 'Café da manhã surpresa', 'Latinha de chá diferente'],
    doce: ['Caixa de brigadeiros', 'Bolo feito por você', 'Vale sorvete sem validade', 'Chocolate de outra cidade'],
    boteco: ['Uma rodada por sua conta', 'Copo bonito', 'Kit de petiscos', 'Rótulo que a pessoa nunca provou'],
    comida: ['Jantar feito por você', 'Molho ou tempero diferente', 'Avental divertido', 'Caderno de receitas da família'],
    cachorro: ['Brinquedo pro bichinho', 'Retrato do bichinho', 'Petisco caprichado pro bichinho', 'Passeio no parque com o bichinho'],
    gato: ['Varinha de brincar com o gato', 'Arranhador novo', 'Caneca com a cara do gato', 'Caixa de papelão com laço, o gato agradece'],
    praia: ['Canga bonita', 'Garrafa que mantém gelado', 'Um dia de praia juntos', 'Bolsa de praia'],
    pesca: ['Caixinha de iscas', 'Chapéu de pescador', 'Garrafa térmica', 'Um dia de pescaria juntos'],
    viagem: ['Caderno de viagem', 'Mapa pra marcar os lugares', 'Etiqueta de mala divertida', 'Um bate e volta juntos'],
    barraca: ['Lanterna de cabeça', 'Uma trilha com lanche pronto', 'Rede de pendurar no mato', 'Caneca de acampamento'],
    teatro: ['Ingresso pra uma peça', 'Noite de comédia ao vivo', 'Cartaz da peça preferida', 'Livro com a peça preferida'],
    claquete: ['Par de ingressos de cinema', 'Cartaz do filme preferido', 'Noite de filme com cobertor e pipoca', 'Balde de pipoca com doces'],
    livro: ['Um livro seu, com dedicatória', 'Vale de livraria', 'Marcador de página bonito', 'Luminária de leitura'],
    foto: ['Álbum com fotos de vocês', 'Foto boa num porta-retrato', 'Filme pra câmera', 'Passeio só pra fotografar'],
    estrelas: ['Mapa do céu do dia em que nasceu', 'Visita ao planetário', 'Luminária de lua', 'Uma noite vendo estrelas'],
    costura: ['Novelos de uma cor linda', 'Tecido bonito por metro', 'Caixinha de costura', 'Tarde de garimpo no brechó'],
    vaso: ['Kit de argila', 'Peça de uma feira de artesanato', 'Avental de ateliê', 'Uma aula de cerâmica em dupla'],
    arte: ['Caderno de desenho', 'Lápis de cor dos bons', 'Tarde numa exposição', 'Moldura pro desenho preferido'],
    bike: ['Luzinha pra bike', 'Buzina engraçada', 'Garrafinha com suporte', 'Passeio de bike no domingo'],
    treino: ['Garrafa que mantém gelado', 'Toalha de treino', 'Meias das boas', 'Uma massagem'],
    chegada: ['Inscrição numa corrida', 'Meias de corrida', 'Porta-medalhas', 'Torcida com cartaz na chegada'],
    bola: ['Camisa do time', 'Ingresso pra um jogo', 'Jogo na TV com petisco', 'Copo do time'],
    planta: ['Uma muda sua num vasinho', 'Vaso bonito', 'Regador charmoso', 'Kit de sementes'],
    soneca: ['Manta bem macia', 'Máscara de dormir', 'Travesseiro dos bons', 'Chá calmante numa latinha'],
    disco: ['Um vinil garimpado', 'Ingresso pra um show', 'Playlist feita por você', 'Camiseta da banda preferida'],
  };
  const FOR_ALL = ['Carta escrita à mão', 'Foto de vocês num porta-retrato', 'Um almoço por sua conta', 'Uma tarde inteira juntos'];
  // Uma ideia de cada gosto por vez, sem repetir o que já está na lista. As que servem pra todo mundo entram no fim.
  const gifts = (likes, have = []) => {
    const used = new Set(have.map(t => plain(t))), out = [], kinds = [...new Set(likes.map(l => of(l).kind))].filter(k => GIFTS[k]);
    const add = (icon, text) => { const k = plain(text); if (!used.has(k)) { used.add(k); out.push({ icon, text }); } };
    for (let i = 0; i < 4; i++) { for (const k of kinds) add(ALL.find(g => g.kind === k).icon, GIFTS[k][i]); if (i % 2 || !kinds.length) add('💛', FOR_ALL[kinds.length ? (i - 1) / 2 : i]); }
    for (const t of FOR_ALL) add('💛', t);
    return out;
  };
  // Ideias pra tocar em vez de escrever.
  const IDEAS = ['café', 'música', 'praia', 'cinema', 'livros', 'gatos', 'cachorros', 'comida', 'viagem', 'futebol', 'plantas', 'videogame', 'trilhas', 'doces', 'arte', 'corrida', 'boteco', 'jogos', 'samba', 'fotografia', 'bike', 'yoga', 'dança', 'dormir'];
  // As que ainda não têm cantinho no planeta da pessoa.
  const fresh = likes => { const has = new Set(likes.map(l => of(l).kind)); return IDEAS.filter(t => !has.has(of(t).kind)); };
  return { of, all: ALL, ideas: IDEAS, fresh, gifts };
})();
if (typeof module !== 'undefined') module.exports = Gostos;
