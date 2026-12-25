// Carta: uma vez por semana quem mora no mundim escreve pra você, contando como andam as coisas por lá. Quem assina é o morador, nunca o amigo de verdade.
// A carta nasce do que já está guardado, é a mesma a semana inteira e não junta: a nova entra no lugar da anterior, lida ou não.
const Carta = (() => {
  const pick = (own, file) => own || require(file);
  const R = () => pick(typeof Oi !== 'undefined' && Oi, './logic.js'), T = () => pick(typeof Gostos !== 'undefined' && Gostos, './gostos.js');
  const M = () => pick(typeof Role !== 'undefined' && Role, './role.js'), F = () => pick(typeof Festas !== 'undefined' && Festas, './festas.js'), A = () => pick(typeof Amizade !== 'undefined' && Amizade, './amizade.js');
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  const HELLO = ['Oi! Aqui é do mundim.', 'Oi, oi! Peguei papel, caneta e coragem.', 'Oi! Sentei no degrau da porta pra te escrever.', 'Oi! Choveu um pouquinho e deu vontade de escrever.', 'Oi! O carteiro passa daqui a pouco, então vou direto ao assunto.', 'Oi! Escrevi três vezes até a letra ficar bonita.', 'Oi! Achei este papel cor de creme e lembrei de você.'];
  // Duas novidades por gosto, sempre do que acontece no planeta.
  const NEWS = {
    violao: ['Teve ensaio no palquinho até as estrelas pedirem bis. Desafinei só duas vezes, e uma foi de propósito.', 'Compus uma música nova. Por enquanto ela só tem refrão, mas é um refrão muito bom.'],
    pandeiro: ['A roda de samba começou com três e terminou com o quintal inteiro batendo palma.', 'Aprendi uma batida nova no pandeiro. Os passarinhos já estão acompanhando.'],
    danca: ['Inventei um passo novo na pistinha. Ainda não tem nome, aceito sugestão.', 'O globo da pistinha girou a noite toda. De manhã ainda tinha brilho no gramado.'],
    carro: ['Dei um trato na oficina. O carrinho agora faz um barulho ótimo e ninguém sabe por quê.', 'Fui dar uma volta de carro e o planeta acabou rapidinho. Dei outra.'],
    videogame: ['Passei daquela fase difícil no fliperama. Contei pra todo mundo, inclusive pras nuvens.', 'Bati o recorde do fliperama. Era meu mesmo, mas valeu a comemoração.'],
    dados: ['A noite de jogos foi longa. Perdi, lavei a louça e quero revanche.', 'Sumiu uma peça do tabuleiro. Colocamos uma pedrinha no lugar e ela está ganhando.'],
    computador: ['Montei um robô que serve chá. Ele serve no lugar errado, mas com muita educação.', 'Consertei o computador do laboratório desligando e ligando. Tecnologia de ponta.'],
    caneca: ['A cafeteria ganhou uma caneca nova e já virou a preferida. As outras fingem que não ligam.', 'Testei um café mais forte. Varri o quintal inteiro em quatro minutos.'],
    doce: ['Saiu uma fornada na doceria e o cheiro deu a volta no planeta.', 'Tentei guardar um doce pra você. Tentei de verdade.'],
    boteco: ['A mesa do boteco continua do mesmo jeito, com uma cadeira sobrando. É a sua.', 'Teve cantoria no boteco. Ninguém sabia a letra e ninguém ligou.'],
    comida: ['Estendi a toalha do piquenique e apareceu gente que eu nem sabia que morava aqui perto.', 'Fiz uma receita nova. Ficou com cara de outra coisa, mas estava uma delícia.'],
    cachorro: ['A bolinha caiu no lago e foi uma operação de resgate com final feliz.', 'O cantinho dos bichos está uma festa. Tem pelo em tudo, até nesta carta.'],
    gato: ['O gato escolheu a caixa e ignorou a casinha nova. Já era esperado.', 'O gato sentou em cima desta carta duas vezes. Se tiver marquinha de pata, é assinatura.'],
    praia: ['A maré trouxe uma conchinha com som de mar dentro. Está guardada na varanda.', 'O castelo de areia aguentou três ondas. Recorde absoluto da prainha.'],
    pesca: ['Passei a tarde no píer e pesquei um silêncio muito bom.', 'O peixe que escapou era enorme. Cada vez que eu conto ele cresce mais um pouco.'],
    viagem: ['O aviãozinho pousou com um carimbo novo. Já abri espaço no mapa.', 'Fiz e desfiz a mala só pra matar a vontade. Continua faltando meia.'],
    barraca: ['Dormi na barraca e acordei com uma nuvem na porta, pedindo pra entrar.', 'A trilha ganhou uma plaquinha nova: "devagar, tem vista bonita".'],
    teatro: ['Estreou peça nova no teatrinho. Fiz todos os papéis, até o da árvore.', 'A cortina do teatrinho emperrou e a plateia achou que era parte da peça. Aplaudiram de pé.'],
    claquete: ['O cineminha passou um filme tão bom que as estrelas chegaram mais perto pra ver.', 'Teve sessão dupla no cineminha. Dormi na segunda, mas acordei pra pipoca.'],
    livro: ['Terminei o livro grosso da biblioteca e fiquei com saudade dos personagens.', 'Emprestei um livro pra lua. Ela devolveu com uma página marcada.'],
    foto: ['Tentei tirar uma foto do pôr do sol e ele piscou. Ficou linda assim mesmo.', 'O varal do estúdio encheu de fotos. A melhor saiu tremida de tanto riso.'],
    estrelas: ['Contei cento e doze estrelas no observatório. Aí espirrei e tive que começar de novo.', 'Achei uma estrelinha nova no telescópio. Pisquei pra ela e ela piscou de volta.'],
    costura: ['O cachecol que comecei já dá a volta no planeta. Preciso aprender a parar.', 'Remendei a almofada da sala com linha colorida. Ficou mais bonita do que antes.'],
    vaso: ['Saiu do forno um vaso meio torto. Já é o favorito da casa.', 'Fiz uma tigela de barro no ateliê e agora todo mundo quer sopa.'],
    arte: ['Pintei a cerca do ateliê de uma cor que ainda não tem nome.', 'O quadro novo está quase pronto. Está quase pronto faz três dias.'],
    bike: ['Dei cinco voltas no planeta de bicicleta. Cinco voltas curtinhas, mas cinco.', 'A bicicleta ganhou uma cestinha. Agora ela passeia com flor.'],
    treino: ['Fiz a série inteira hoje. O último agachamento foi mais um cumprimento.', 'O treino foi ótimo. As pernas discordam, mas elas não escrevem carta.'],
    chegada: ['Corri até o outro lado do planeta e cheguei em primeiro. Também cheguei em último.', 'Teve corrida e quem ganhou foi o vento. Prometi treinar.'],
    bola: ['O jogo terminou empatado porque a bola foi parar numa nuvem.', 'Marquei um golaço no campinho. Não tinha goleiro, mas o gol foi bonito.'],
    planta: ['Nasceu uma folha nova na plantinha da frente. Passei a manhã elogiando.', 'Mudei os vasos de lugar pra pegar mais sol. Eles pareceram gostar.'],
    soneca: ['Testei a rede nova por três horas. Pretendo continuar os testes.', 'Dormi tão bem que sonhei com um cochilo.'],
    disco: ['O disco riscou bem na melhor parte, então ouvi a melhor parte vinte vezes.', 'Pus um disco pra tocar e as flores balançaram no ritmo. Juro.'],
  };
  // Gosto sem cantinho próprio, ou ninguém contou nada ainda.
  const SIGN = [t => `A pracinha de ${t} anda movimentada. Parei lá ontem e fiquei mais do que devia.`, t => `Arrumei a plaquinha de ${t} na praça. Agora dá pra ler de longe.`];
  const PLAIN = ['O quintal amanheceu com orvalho e cada gota tinha um arco-íris dentro.', 'Uma nuvem dormiu em cima do telhado e só saiu depois do café.', 'Arrumei as gavetas e achei três botões, uma chave e um bilhete em branco.', 'O vento mudou de lado e trouxe cheiro de bolo. Ainda não descobri de quem.', 'Passei a tarde ouvindo a chuva. Ela repete bastante, mas conta bem.', 'Troquei a lâmpada da varanda. Os vaga-lumes acharam o máximo.'];
  const PETS = {
    cachorro: [b => `${b} aprendeu a abrir o portão. Agora quem ensina a fechar?`, b => `${b} manda uma lambida. Eu avisei que carta não leva lambida.`],
    gato: [b => `${b} derrubou só um vaso esta semana. Teve até aplauso.`, b => `${b} dormiu dezoito horas ontem e acordou precisando descansar.`],
    passarinho: [b => `${b} aprendeu a imitar a chaleira. Já levantei quatro vezes à toa.`, b => `${b} canta sempre que alguém fala em você. Reparei nisso.`],
    coelho: [b => `${b} comeu metade da lista de compras. A metade das verduras.`, b => `${b} deu um pulo tão alto que cumprimentou uma nuvem.`],
    hamster: [b => `${b} correu a noite inteira na rodinha e diz que está quase chegando.`, b => `${b} guardou uma semente pra você na bochecha. É um gesto bonito, eu acho.`],
    tartaruga: [b => `${b} começou a corrida de terça. Deve terminar na quinta.`, b => `${b} passou o dia no sol e recomenda fazer o mesmo.`],
    peixe: [b => `${b} deu mil voltas no aquário e achou todas interessantes.`, b => `${b} soltou uma bolha em formato de coração. Só eu vi, mas aconteceu.`],
  };
  // Três jeitos de contar cada festa, pra as cartas da mesma semana não saírem iguais.
  const FEAST = {
    natal: ['O quintal está todo enfeitado de Natal. Sobrou luzinha até pra bandeirinha da caixa de correio.', 'Montei a árvore de Natal três vezes. Na terceira a estrela ficou reta.', 'Fiz rabanada demais. É o único jeito certo de fazer rabanada.'],
    anonovo: ['O céu daqui já está ensaiando os fogos. Separei um pedido bom pra virada.', 'Escolhi a roupa da virada e pulei sete poças treinando pras ondas.', 'Escrevi uma promessa de ano novo só: regar tudo com calma.'],
    carnaval: ['É Carnaval por aqui. Tem confete em lugares que nem confete explica.', 'O bloco deu a volta no planeta e encontrou o próprio fim. Seguiram juntos.', 'Minha fantasia de nuvem ficou tão boa que choveu.'],
    pascoa: ['Escondi ovos de Páscoa pelo quintal e já esqueci de metade dos lugares.', 'Tem um coelho no portão perguntando o meu endereço. Achei suspeito e adorei.', 'Provei o chocolate da Páscoa antes da hora, só pra garantir a qualidade.'],
    junina: ['Já tem bandeirinha no varal e milho na panela. Só falta a quadrilha.', 'A fogueira ficou pequena, do tamanho certo pra um planeta pequeno.', 'Treinei o "olha a chuva" da quadrilha e choveu de verdade.'],
    amigo: ['É Dia do Amigo por aqui. Passei a limpo a lista das pessoas boas, e você está nela.', 'No Dia do Amigo eu ponho duas canecas na mesa. A outra é a sua.', 'Dia do Amigo! Pendurei um cartaz no portão. Só diz "oi", mas em letra enorme.'],
    bruxas: ['As abóboras do quintal acenderam sozinhas. Ninguém se assustou, elas são simpáticas.', 'Um fantasma bateu aqui pedindo doce. Era o lençol do varal.', 'Troquei a vassoura da varanda. A antiga saiu voando.'],
  };
  const PS = ['a nuvem da esquerda mandou um abraço.', 'esta carta foi escrita com a janela aberta. Se vier um vento junto, é daqui.', 'colei o selo torto, mas foi com carinho.', 'desenhei uma flor aqui do lado e ela não coube. Imagina ela.', 'se ouvir uma caixinha de música, sou eu tentando assobiar.', 'a lua perguntou de você. Falei que está tudo certo.', 'tem biscoito na lata azul. Não conta pra ninguém.', 'o portão continua só encostado.', 'gastei a tinta boa nesta carta.'];
  // O mundim não está só no céu: os vizinhos são quem a pessoa conhece daqui, e as luas são gente da vida dela.
  const NEAR = [n => `Pendurei uma lanterna no fio que vai até o mundim de ${n}. De noite fica lindo.`, n => `Chegou um aviãozinho de papel do mundim de ${n}. Dobrei outro e mandei de volta.`, n => `Dei tchau da janela pro mundim de ${n}. Alguém de lá balançou um guarda-chuva.`, n => `Pedi uma xícara de açúcar no mundim de ${n}. A xícara voltou com bolo junto.`, n => `O fio que leva ao mundim de ${n} amanheceu cheio de passarinho.`, n => `Ouvi música vindo do mundim de ${n}. Abri a janela e cantei a segunda voz.`];
  const MOONS = [n => `A lua ${n} passou baixinho esta noite. Subi no telhado pra acenar.`, n => `Deixei a janela aberta pra lua ${n} iluminar a cozinha.`, n => `Fiz uma escadinha até a lua ${n}. Faltou um degrau, mas vai dar.`, n => `A lua ${n} deu uma volta inteira cantarolando. Agora não sai da minha cabeça.`];
  // Quando a pessoa não contou nenhum gosto, a pergunta é simples.
  const ASK = ['O que anda te fazendo rir ultimamente?', 'Qual foi a melhor coisa da sua semana?', 'Se você tivesse uma tarde livre amanhã, faria o quê?'];

  const START = '2026-01-05', turn = (list, n) => list[((n % list.length) + list.length) % list.length];
  // A semana de cada mundim vira num dia diferente, pra as cartas não chegarem todas juntas.
  const week = (p, now) => { const O = R(), shift = Math.floor(dice(`${p.id}|carteiro`) * 7), n = Math.floor((O.diffDays(START, now) + shift) / 7); return { n, date: O.addDays(START, n * 7 - shift) }; };
  // Baralho da pessoa: passa por todas as novidades antes de repetir.
  const deck = p => {
    const seen = new Set(), all = [];
    for (const like of p.likes) { if (/https?:\/\//i.test(like)) continue; const t = T().of(like), k = NEWS[t.kind] ? t.kind : like.toLowerCase(); if (seen.has(k)) continue; seen.add(k); (NEWS[t.kind] || SIGN.map(f => f(like))).forEach((text, i) => all.push({ like, icon: t.icon, topics: t.topics, text, lap: i })); }
    if (!all.length) return PLAIN.map((text, i) => ({ like: '', icon: '✉️', topics: [], text, lap: i }));
    return all.sort((a, b) => a.lap - b.lap || dice(`${p.id}|${a.text}`) - dice(`${p.id}|${b.text}`));
  };

  // A carta desta semana, ou null pra quem ainda espera o primeiro oi. around: os nomes de quem a pessoa conhece daqui. { n, date, first, hello, body: [parágrafos], ask, icon, topic, ps }
  const of = (p, now, around = []) => {
    const O = R(), days = p.talks.map(t => t.date).filter(d => d <= now).sort();
    if (!days.length) return null;
    const { n, date: monday } = week(p, now), first = days[0] >= monday, date = first ? days[0] : monday, seed = Math.floor(dice(`${p.id}|carta`) * 997), at = n + seed;
    const news = turn(deck(p), at), body = [news.text], extra = [];
    // Só o que já existia quando a carta foi escrita: ela não muda no meio da semana.
    const notes = p.talks.filter(t => t.note && t.date < date).sort((a, b) => (a.date < b.date ? 1 : -1)), note = notes.length && (O.diffDays(notes[0].date, date) <= 10 ? notes[0] : turn(notes, at));
    const party = O.nextBirthday(p.birthday, date), feast = F().of(date), pets = p.pets || [], pet = pets.length && turn(pets, at), mascot = A().of({ ...p, talks: p.talks.filter(t => t.date < date) });
    if (party && party.inDays <= 21) extra.push(party.inDays === 0 ? 'Hoje tem festa aqui! O bolo ficou alto demais e ninguém reclamou.' : party.inDays <= 6 ? 'A festa é esta semana! Já enchi os balões e escondi o bolo de mim.' : 'Tem festa de aniversário chegando. Comecei a cortar as bandeirinhas e a guardar segredo.');
    // Rolê marcado antes de a carta sair: o morador também está na contagem.
    const plan = p.plan && p.plan.made < date ? O.diffDays(date, p.plan.date) : -1;
    if (plan >= 0 && plan <= 21) { const name = M().name(p.plan), low = name[0].toLowerCase() + name.slice(1); extra.push(plan <= 6 ? `Esta semana tem rolê: ${low}! Já sacudi a toalha xadrez e lavei a caneca boa.` : `Vem rolê por aí: ${low}. Fingi que não estou contando os dias, mas estou.`); }
    if (FEAST[feast]) extra.push(turn(FEAST[feast], n + Math.floor(dice(`${p.id}|${feast}`) * 30)));
    // Uma semana traz os vizinhos, a outra as luas, a outra descansa. Festa de lua fura a fila.
    const moons = p.moons || [], feted = moons.find(m => m.birthday && O.nextBirthday(m.birthday, date).inDays <= 6), lap = Math.floor(at / 3);
    if (feted) extra.push(`Esta semana é a festa da lua ${feted.name}. Já pendurei bandeirinha até lá em cima.`);
    else if (at % 3 === 1 && around.length) extra.push(turn(NEAR, lap)(turn([...around].sort(), lap)));
    else if (at % 3 === 2 && moons.length) extra.push(turn(MOONS, lap)(turn(moons, lap).name));
    if (note) extra.push({ memory: note.note, date: note.date });
    if (pet) extra.push(turn(PETS[pet.kind], Math.floor(at / pets.length))(pet.name)); else if (mascot.level > 1 && at % 2) extra.push(`${mascot.pet.name} está aqui do lado, fingindo que não quer saber o que eu estou escrevendo.`);
    // Presente anotado e ainda não dado: o morador sabe e não conta.
    if (p.gifts.some(g => !g.done) && at % 3 === 0) extra.push('Sobre aquela ideia de presente que você anotou: não contei pra ninguém.');
    body.push(...extra.slice(0, 2));
    return { n, date, first, hello: first ? 'Oi! Esta é a primeira carta que sai daqui.' : turn(HELLO, at), body, ask: news.topics.length ? turn(news.topics, Math.floor(at / 2)) : turn(ASK, at), icon: news.icon, topic: news.like, ps: turn(PS, at) };
  };

  // Quais já foram abertas: { id da pessoa: número da semana }. Só o número fica guardado.
  const clean = raw => Object.fromEntries(Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}).filter(([, n]) => Number.isInteger(n)));
  const open = (read, p, now) => { const c = of(p, now); return c ? { ...read, [p.id]: c.n } : read; };
  // 'nova', 'lida' ou null.
  const state = (read, p, now) => { const c = of(p, now); return c && (read[p.id] === c.n ? 'lida' : 'nova'); };
  return { of, state, open, clean, NEWS, PETS, FEAST, NEAR, MOONS, HELLO, PS, PLAIN };
})();
if (typeof module !== 'undefined') module.exports = Carta;
