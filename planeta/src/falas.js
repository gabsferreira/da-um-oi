// O que o morador responde quando alguém toca nele. É o bichinho falando, nunca a pessoa de verdade.
import { doing } from './rotina.js';

const USING = {
  disco: ['Esse disco não sai do repeat.', 'Aumenta que essa é boa!'], pandeiro: ['Só mais um sambinha!', 'Bate palma aí!'], violao: ['Essa eu compus agora.', 'Pede música que eu toco!'], danca: ['Vem pra pista!', 'Inventei esse passo agora.'],
  caneca: ['Aceita um golinho?', 'Quentinho do jeito que eu gosto.'], doce: ['Só uma lambidinha, vai.', 'Sobremesa vem antes, né?'], comida: ['Guardei uma fatia pra você.', 'Hoje eu que cozinhei!'], boteco: ['Senta aí, a conversa é longa.', 'Um brinde a você!'],
  vaso: ['Olha que beleza de vaso!', 'Esse ficou meio torto. Amei.'], arte: ['Tô na minha fase azul.', 'Era pra ser um gato.'], costura: ['Tô fazendo um cachecol pra você.', 'Só mais uma carreirinha.'], foto: ['Olha o passarinho!', 'Essa vai pro mural.'],
  dados: ['Sua vez de jogar.', 'Tirei seis! Juro.'], videogame: ['Só mais uma fase!', 'Passei do chefão!'], computador: ['Aqui na minha máquina funciona.', 'O robô mandou um beijo.'],
  barraca: ['Hoje tem céu estrelado.', 'Trouxe até o cobertor.'], praia: ['A água tá uma delícia.', 'Passei protetor, tá?'], pesca: ['Shhh, assim você espanta o peixe.', 'Era um peixe desse tamanho!'], viagem: ['Já fiz a mala três vezes.', 'Olha lá o avião!'], estrelas: ['Aquela ali eu dei o seu nome.', 'Faz um pedido!'],
  claquete: ['Shhh, vai começar.', 'Guardei pipoca pra você.'], teatro: ['Bravo! Bravíssimo!', 'Ensaiei a semana toda.'], livro: ['Só mais um capítulo.', 'Não me conta o final!'],
  chegada: ['Só mais uma volta!', 'Cheguei em primeiro! Só tinha eu.'], bike: ['Olha, sem as mãos!', 'Sobe aí na garupa!'], treino: ['Mais uma série e chega.', 'Sente esse bracinho!'], bola: ['Tabelinha?', 'Olha o drible!'], carro: ['Dei um trato no possante.', 'Bora pegar a estrada?'],
  planta: ['Essa aqui cresceu tanto!', 'Bom dia, plantinha.'], cachorro: ['Quem é um bom menino?', 'Joga a bolinha pra ele!'], gato: ['Ele deixou eu chegar perto!', 'Quem manda aqui é o gato.'], soneca: ['Hmm... só mais cinco minutinhos.', 'Aqui o fuso é outro.'],
  // Os afazeres do dia (rotina.js).
  alongar: ['Bom dia! Estica comigo!', 'Dormi feito uma pedra.', 'Acordei com o pé direito.'], cafe: ['Passei agorinha, quer um?', 'Sem café eu não funciono.', 'Puxa uma cadeira!'], varrer: ['Elas caem, eu varro. Amizade.', 'Tô deixando bonito pra você.', 'Cuidado, chão varrido!'],
  regar: ['Um golinho pra cada uma.', 'Essa aqui tem nome: Margarida.', 'Elas perguntaram de você.'], pipa: ['Olha lá, quase na lua!', 'Hoje o vento tá bom!', 'Segura a linha comigo?'], bolhas: ['Essa aqui vai longe!', 'Fiz uma do seu tamanho!', 'Não estoura essa, hein?'],
  lanche: ['Metade é sua.', 'Tava com uma fominha...', 'Lanche bom é lanche dividido.'], carta: ['Não olha, é surpresa!', 'Tô escrevendo pra você.', 'Saudade é com S, né?'], poente: ['Chega mais, tá quase.', 'Olha essa cor!', 'Fim de tarde pede companhia.'],
  fogueira: ['Esse tá no ponto. Quer?', 'Senta aqui que tá quentinho.', 'Queimei três. Quatro.'], lampiao: ['Tô procurando vaga-lume.', 'A noite tá tão boa.', 'Vem, eu ilumino o caminho.'], leitura: ['Só mais uma página.', 'Tem um dragão, e ele é legal.', 'Já li essa. Leio de novo.'], ceu: ['Cento e doze, cento e treze...', 'Perdi a conta. Começo de novo!', 'Aquela ali piscou pra você.'],
  // O dia dentro de casa.
  cama: ['Cama feita, vida feita.', 'Estica daí que eu estico daqui!', 'Tinha três meias aqui embaixo.'], dentes: ['Mmf mmf! Tô escovando!', 'Dois minutinhos, regra da casa.', 'Sabor morango, o melhor.'], faxina: ['Visita chegando, vassoura na mão.', 'Achei um botão! É seu?', 'Levanta o pezinho!'],
  mesinha: ['Trouxe do quintal agorinha.', 'Flor também gosta de prosa.', 'Essa aqui abriu hoje.'], meia: ['Escorrega que é uma beleza!', 'Vem, tira o sapato!', 'Esse passo é invenção minha.'], quadros: ['Lembra desse dia?', 'Esse aqui é o meu favorito.', 'Vai faltar parede pra gente.'],
  janela: ['Dá pra ver o seu mundim daqui.', 'Encosta aqui, tem lugar.', 'Que calmaria boa.'], chocolate: ['Pus marshmallow. Dois.', 'Tem mais na panela.', 'Cobertinha e chocolate. Pronto.'], sombra: ['Adivinha que bicho é esse!', 'Esse aqui sabe voar.', 'Não aperta o interruptor!'],
  presente: ['O que será que tem aqui?', 'Prometo que não vou espiar.'], placa: ['Essa é a minha cara.', 'Capricharam nesse cantinho.'],
};
const MOOD = {
  dia: ['Que bom te ver por aqui!', 'O dia tá lindo hoje.', 'Senta aqui um pouquinho.', 'Olha a minha flor, que linda!'],
  saudade: ['Será que chegou recado?', 'Tava olhando a caixa de correio.', 'Uma mensagem caía bem, né?'],
  triste: ['Ainda bem que você veio.', 'Guardei um lugar pra você.', 'Um oi e isso tudo floresce.'],
  sono: ['Hmm... só mais cinco minutinhos.', 'Zzz... amanhã eu rego... zzz.'],
  festa: ['Hoje tem bolo!', 'Dia de festa no mundim!'],
  dia_: ['Viu o arco-íris? Foi o seu oi!', 'Hoje o céu acordou contente.'], noite_: ['Viu a aurora? Foi o seu oi!', 'O céu tá dançando hoje.'],
  capsula: ['Tem um segredo enterrado ali!', 'Mal posso esperar a cápsula abrir!', 'Prometi não cavar.'], pronta: ['A cápsula tá pulando! Abre logo!', 'Chegou o dia da cápsula!'],
  nome: ['Meu lugar tem nome!', 'Viu a placa? Ficou chique.', 'Tem um passarinho morando na placa.'],
  hoje: ['É hoje! É hoje!', 'Já tô de roupa de sair!', 'A cesta tá prontinha!'], role: ['Já estendi a toalha!', 'Separei duas canecas, viu?', 'Tô contando os dias pro rolê!'],
  carta: ['Te escrevi uma carta!', 'Viu a caixa de correio?', 'Caprichei na letra, viu?'],
  espera: ['Tô enrolando brigadeiro.', 'Já escolhi a roupa da festa.', 'Tô contando os dias!'], amanha: ['É amanhã! Nem vou dormir.', 'O bolo tá quase pronto!'],
};
// near: [{ name, mood, kin }], com mood 'festa', 'quieto' ou nada, e kin o laço que você contou, se contou. Fala do mundim, nunca da pessoa.
const NEAR = {
  bem: [n => `Acenei pro mundim de ${n}!`, n => `Eu e ${n} temos um telefone de lata.`, n => `O mundim de ${n} tá lindo, né?`],
  quieto: [n => `Leva um oi meu pra ${n}?`, n => `O mundim de ${n} anda quietinho.`],
  festa: [n => `Hoje tem bolo no mundim de ${n}!`],
};
const KIN = {
  casal: [n => `Plantei uma flor só pra ${n}.`, n => `O mundim de ${n} e o meu têm a mesma lua.`],
  familia: [n => `Domingo tem almoço no mundim de ${n}.`, n => `O bolo daqui e o de ${n} são a mesma receita.`],
  amizade: [n => `Eu e ${n} temos um aperto de mão secreto.`],
  trabalho: [n => `Tomei um cafezinho com ${n} no intervalo.`],
  estudo: [n => `${n} me emprestou o caderno.`],
};
export const gossip = (near, i) => { const { name, mood, kin } = near[i % near.length], say = NEAR[mood] || [...(KIN[kin] || []), ...NEAR.bem]; return say[Math.floor(i / near.length + i % near.length) % say.length](name); };
export const line = ({ kind, asleep, low, fresh, birthday, soon = null, today = null, capsule = null, picnic = null, post = false, named = false, near = null }, turn = 0) => {
  // De vez em quando o assunto é a vizinhança: quem essa pessoa conhece.
  if (near?.length && !asleep && !low && !birthday && turn % 5 === 1) return gossip(near, (turn - 1) / 5);
  const list = birthday && turn % 2 === 0 ? MOOD.festa : asleep ? MOOD.sono : low ? MOOD.triste : soon && turn % 2 === 0 ? (soon === 1 ? MOOD.amanha : MOOD.espera) : capsule === 'pronta' && turn % 2 === 0 ? MOOD.pronta : picnic === 'hoje' && turn % 2 === 0 ? MOOD.hoje : picnic === 'logo' && turn % 4 === 0 ? MOOD.role : today && turn % 3 === 0 ? MOOD[`${today}_`] : capsule && turn % 4 === 2 ? MOOD.capsula : post && turn % 3 === 1 ? MOOD.carta : named && turn % 5 === 3 ? MOOD.nome : USING[kind] && turn % 3 !== 2 ? USING[kind] : fresh < 0.8 ? MOOD.saudade : MOOD.dia;
  return list[(list === MOOD[`${today}_`] ? turn / 3 : list === MOOD.capsula ? (turn - 2) / 4 : list === MOOD.pronta || list === MOOD.hoje ? turn / 2 : list === MOOD.role ? turn / 4 : list === MOOD.carta ? (turn - 1) / 3 : list === MOOD.nome ? (turn - 3) / 5 : turn) % list.length];
};
// Quanto dá pra contar do que ele faz agora, sem passar na frente do que importa: o primeiro oi e o mundim murcho.
export const doingLine = (key, { fresh, never, name, hour }) => key && !never && fresh >= 0.42 ? doing(key, name, hour) : '';
// Cápsula do tempo ainda fechada. when: o dia de abrir.
export const capsuleLine = ({ when, more = 0 }) => ['Cápsula do tempo', `abre em ${when}${more ? `, e tem mais ${more}` : ''}`];
export const COMET = 'Estrela cadente! Faz um pedido!';
// today: vocês se falaram hoje, e o céu mostra. role: quantos dias faltam pro rolê marcado, ou null.
export const caption = (fresh, never, name, night = false, soon = null, today = false, role = null) => never ? 'Mande o primeiro oi e veja o que acontece.'
  : soon === 0 ? (fresh >= 0.42 ? `Hoje tem festa no mundim de ${name}!` : 'Hoje tem festa! Um oi e tudo floresce.') : soon && fresh >= 0.42 ? (soon === 1 ? `Amanhã tem festa no mundim de ${name}!` : `Faltam ${soon} dias pra festa no mundim de ${name}.`)
  : role === 0 ? `Hoje tem rolê com ${name}!` : role === 1 ? `Amanhã tem rolê com ${name}!`
  : today && fresh >= 0.8 ? `${night ? 'Aurora' : 'Arco-íris'} no mundim de ${name}: teve papo hoje!`
  : fresh >= 0.8 ? `${night ? 'Noite linda' : 'Dia lindo'} no mundim de ${name}.` : fresh >= 0.42 ? `Bateu uma saudade no mundim de ${name}.` : 'As flores estão murchando. Um oi resolve.';

// A semana da festa: a plaquinha, a pilha de caixas e o bolo.
export const feast = (key, soon) => ({
  contagem: [soon === 1 ? 'É amanhã!' : `Faltam ${soon} dias`, 'o bolo vai ficar bem aqui'],
  festa: soon ? ['Presentes da festa', 'todo dia chega mais um'] : ['Sete presentes', 'um pra cada dia de espera'],
  bolo: ['Bolo de aniversário', 'o primeiro pedaço é seu'],
})[key];

// O bichinho não fala: a legenda conta o que ele está fazendo.
const PET = {
  coelho: ['deu três pulinhos', 'mexeu o nariz pra você'], pintinho: ['piu!', 'tá aprendendo a voar'], raposa: ['abanou o rabão', 'fingiu que não gostou do carinho'], tartaruga: ['chega já, já', 'sorriu bem devagar'], urso: ['quer um abraço', 'achou mel em algum lugar'], sapo: ['croac!', 'tá de olho numa mosca'],
  cachorro: ['quer passear, e quer agora', 'trouxe a bolinha de volta', 'abanou o rabo com o corpo todo'], gato: ['deixou você fazer carinho. Uma vez.', 'ronronou, mas não conta pra ninguém', 'derrubou um copo e não se arrepende'], passarinho: ['cantou uma música só pra você', 'aprendeu a falar oi', 'pousou, voou e pousou de novo'],
  hamster: ['guardou um lanchinho na bochecha', 'correu a noite toda na rodinha', 'cabe na palma da mão'], peixe: ['glub!', 'deu uma volta na bolha e voltou', 'fez biquinho pra você'],
};
export const petLine = (kind, fresh, turn = 0) => fresh < 0.42 ? 'tá fazendo companhia' : (PET[kind] || PET.coelho)[turn % (PET[kind] || PET.coelho).length];
const HELLO = { cachorro: 'e já saiu cheirando tudo', gato: 'e já manda no mundim', passarinho: 'e já deu a primeira volta no céu', coelho: 'e já achou onde pular', hamster: 'e já achou um lanchinho', tartaruga: 'devagar, mas chegou', peixe: 'com bolha e tudo' };
export const petHello = kind => HELLO[kind] || HELLO.cachorro;
// Quem veio de visita. why: 'festa', 'encontro' (vocês se viram hoje), 'role' (o rolê de vocês é hoje), 'forca', 'gosto' (os dois gostam de text) ou 'passeio'.
const GUEST = {
  festa: ['veio pra festa', 'trouxe brigadeiro', 'tá de olho no bolo'], encontro: ['ainda contando do encontro de hoje', 'não quis que a farra acabasse'], forca: ['veio fazer companhia', 'trouxe um abraço', 'não larga do lado'],
  role: ['chegou pro rolê', 'guardou um lugar na toalha', 'tá pronto faz uma hora'],
  passeio: ['passou pra dar um oi', 'trouxe pão de queijo', 'veio ver as flores', 'fica até o café acabar'], noite: ['hoje é festa do pijama', 'trouxe o travesseiro de casa'],
};
export const guestLine = ({ why, text = '', night = false }, turn = 0) => { const list = [...(why === 'gosto' && text ? [`veio falar de ${text}`] : []), ...(night && !['festa', 'forca', 'role'].includes(why) ? GUEST.noite : []), ...(GUEST[why] || GUEST.passeio)]; return list[turn % list.length]; };
const DECOR = {
  natal: [['Árvore de Natal', 'os presentes são segredo'], ['Árvore de Natal', 'e tem alguém entalado na chaminé']], junina: [['Fogueira', 'a batata-doce já tá quase no ponto'], ['Fogueira', 'pode pular, mas com cuidado']],
  pascoa: [['Cesta de Páscoa', 'tem mais ovos escondidos por aí'], ['Cesta de Páscoa', 'o de casca listrada é o melhor']], bruxas: [['Abóboras', 'elas só sabem sorrir'], ['Abóboras', 'doces ou travessuras?']],
};
export const decor = (season, turn = 0) => (DECOR[season] || DECOR.natal)[turn % 2];

// Dentro de casa: cada coisa que dá pra tocar tem o que contar.
const HOME = {
  cama: [['Cama', 'arrumada, mais ou menos'], ['Cama', 'cabe mais um cochilo']], sofa: [['Sofá', 'metade é sua'], ['Sofá', 'tem marquinha de tanto papo bom']],
  flores: [['Flores da mesa', 'colhidas agorinha no quintal'], ['Flores da mesa', 'cheirinho de casa boa']], tapete: [['Tapete', 'pista de dança oficial'], ['Tapete', 'todo mundo tropeça nessa franja']], capacho: [['Capacho', 'gastou de tanto te esperar'], ['Capacho', 'pode entrar de sapato']], bolo: [['Bolo de aniversário', 'o primeiro pedaço é seu'], ['Bolo de aniversário', 'faz um pedido junto']],
};
const LOW = { cama: ['Cama', 'dormindo mais que o normal'], sofa: ['Sofá', 'sobra espaço nele'], flores: ['Flores da mesa', 'caidinhas. Um oi resolve'], capacho: ['Capacho', 'faz tempo que ninguém limpa o pé'] };
// Móvel escolhido na decoração tem a própria história.
const CHOSEN = {
  sofa: { poltrona: ['Poltrona', 'tem disputa por ela'], rede: ['Rede', 'cabe dois e um cochilo'], pufe: ['Pufe', 'sentou, não levanta mais'], balanco: ['Balanço', 'range bem de levinho'] },
  tapete: { coracao: ['Tapete de coração', 'feito pra pisar descalço'], estrela: ['Tapete de estrela', 'caiu do céu e ficou'], nuvem: ['Tapete de nuvem', 'fofinho de verdade'], arcoiris: ['Tapete de arco-íris', 'no fim dele tem abraço'], margarida: ['Tapete de margarida', 'bem me quer, sempre'], melancia: ['Tapete de melancia', 'só não pode morder'] },
};
export const LAMPS = { cogumelo: 'Cogumelo', lua: 'Luazinha', lava: 'Luminária de lava', disco: 'Globo de festa' };
export const roomLine = (key, fresh, turn = 0, casa = null) => { const own = CHOSEN[key]?.[casa?.[key]], low = fresh < 0.42 && LOW[key]; return low ? [own?.[0] || low[0], low[1]] : own || HOME[key]?.[turn % 2] || null; };
export const homeCaption = (fresh, never, name, night = false, party = false) => never ? 'Casa nova, parede vazia. O primeiro papo inaugura.' : fresh < 0.42 ? 'A casa anda quietinha. Um oi acende tudo.' : party ? `Tem bolo na casa de ${name}!` : fresh < 0.8 ? `${name} separou um lugar pra você no sofá.` : night ? `Noite gostosa na casa de ${name}.` : `Entra, a casa de ${name} é sua também.`;
