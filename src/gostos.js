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
  // Ideias pra tocar em vez de escrever.
  const IDEAS = ['café', 'música', 'praia', 'cinema', 'livros', 'gatos', 'cachorros', 'comida', 'viagem', 'futebol', 'plantas', 'videogame', 'trilhas', 'doces', 'arte', 'corrida', 'boteco', 'jogos', 'samba', 'fotografia', 'bike', 'yoga', 'dança', 'dormir'];
  return { of, all: ALL, ideas: IDEAS };
})();
if (typeof module !== 'undefined') module.exports = Gostos;
