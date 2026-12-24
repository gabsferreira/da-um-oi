// O que o morador responde quando alguém toca nele. É o bichinho falando, nunca a pessoa de verdade.
const USING = {
  disco: ['Esse disco não sai do repeat.', 'Aumenta que essa é boa!'], pandeiro: ['Só mais um sambinha!', 'Bate palma aí!'], caneca: ['Aceita um golinho?', 'Quentinho do jeito que eu gosto.'],
  vaso: ['Olha que beleza de vaso!', 'Esse ficou meio torto. Amei.'], dados: ['Sua vez de jogar.', 'Tirei seis! Juro.'], barraca: ['Hoje tem céu estrelado.', 'Trouxe até o cobertor.'],
  claquete: ['Shhh, vai começar.', 'Guardei pipoca pra você.'], chegada: ['Só mais uma volta!', 'Cheguei em primeiro! Só tinha eu.'], planta: ['Essa aqui cresceu tanto!', 'Bom dia, plantinha.'],
  livro: ['Só mais um capítulo.', 'Não me conta o final!'], bola: ['Tabelinha?', 'Olha o drible!'], presente: ['O que será que tem aqui?', 'Prometo que não vou espiar.'], placa: ['Essa é a minha cara.', 'Capricharam nesse cantinho.'],
};
const MOOD = {
  dia: ['Que bom te ver por aqui!', 'O dia tá lindo hoje.', 'Senta aqui um pouquinho.', 'Olha a minha flor, que linda!'],
  saudade: ['Será que chegou recado?', 'Tava olhando a caixa de correio.', 'Uma mensagem caía bem, né?'],
  triste: ['Ainda bem que você veio.', 'Guardei um lugar pra você.', 'Um oi e isso tudo floresce.'],
  sono: ['Hmm... só mais cinco minutinhos.', 'Zzz... amanhã eu rego... zzz.'],
  festa: ['Hoje tem bolo!', 'Dia de festa no mundim!'],
};
export const line = ({ kind, asleep, low, fresh, birthday }, turn = 0) => {
  const list = birthday && turn % 2 === 0 ? MOOD.festa : asleep ? MOOD.sono : low ? MOOD.triste : USING[kind] && turn % 3 !== 2 ? USING[kind] : fresh < 0.8 ? MOOD.saudade : MOOD.dia;
  return list[turn % list.length];
};
export const caption = (fresh, never, name) => never ? 'Mande o primeiro oi e veja o que acontece.'
  : fresh >= 0.8 ? `Dia lindo no mundim de ${name}.` : fresh >= 0.42 ? `Bateu uma saudade no mundim de ${name}.` : 'As flores estão murchando. Um oi resolve.';
