// Estrela caída: uma vez por dia uma estrelinha cai nas nuvens do Hoje com um jeito diferente de dar um oi.
// É só uma ideia. Quem não toca não perde nada, e amanhã cai outra.
const Estrela = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // [chave, ícone, título, como fazer, frases que vão junto]. As frases só dizem o que o próprio gesto torna verdade.
  const IDEAS = [
    ['audio', '🎙️', 'Manda um áudio', 'Um áudio curtinho, do jeito que sair. Barulho de rua no fundo conta como trilha sonora.', [n => `Oi, ${n}! Hoje vim de áudio, porque a minha voz estava com saudade da sua.`, n => `${n}, escuta esse áudio aí. Prometo que é curtinho. Quase prometo.`]],
    ['antiga', '📷', 'Uma foto antiga', 'Procura na galeria uma foto de vocês. Quanto mais tremida, melhor.', [n => `${n}, olha o que eu achei na galeria!`, n => `Oi, ${n}! Lembra desse dia?`]],
    ['janela', '🪟', 'A vista da sua janela', 'Tira uma foto do que você está vendo agora e pede a de lá.', [n => `Oi, ${n}! Essa é a vista daqui agora. Me mostra a sua?`, n => `${n}, troco uma foto da minha janela por uma da sua.`]],
    ['musica', '🎵', 'Uma música', 'Escolhe uma música que combina com essa pessoa e manda sem explicar muito.', [n => `${n}, essa música tem a sua cara. Escuta e me conta.`, n => `Oi, ${n}! Trilha sonora de hoje, escolhida pra você:`]],
    ['boa', '☀️', 'Uma coisa boa do dia', 'Conta uma coisa boa que aconteceu hoje. Pode ser minúscula.', [n => `${n}, vim te contar uma coisa boa do meu dia. Depois quero saber a sua.`, n => `Oi, ${n}! Notícia boa do dia, em primeira mão:`]],
    ['prato', '🍝', 'O prato de hoje', 'Manda a foto do que você vai comer e pergunta o que tem por lá.', [n => `${n}, hoje tem isso aqui no prato. E aí, o que vai ter?`, n => `Oi, ${n}! Boletim da cozinha: foto em anexo. Aguardo o seu.`]],
    ['conselho', '🧭', 'Um conselho pequeno', 'Pede ajuda numa escolha boba: a cor da camiseta, o sabor da pizza, o próximo filme.', [n => `${n}, preciso de um conselho seu. É sério, mas nem tanto.`, n => `Oi, ${n}! Estou em dúvida numa coisa e confio no seu gosto. Posso perguntar?`]],
    ['obrigado', '🌷', 'Um obrigado atrasado', 'Lembra de algo legal que essa pessoa já fez por você e agradece agora.', [n => `${n}, me lembrei de uma coisa boa que você fez por mim e quis agradecer de novo.`, n => `Oi, ${n}! Esse obrigado está meio atrasado, mas é de coração.`]],
    ['elogio', '✨', 'Um elogio de verdade', 'Fala uma coisa que você admira nessa pessoa, sem motivo nenhum.', [n => `${n}, sabe uma coisa que eu admiro em você?`, n => `Oi, ${n}! Passei só pra deixar um elogio e sair correndo:`]],
    ['tres', '🔮', 'O dia em três emojis', 'Resume o seu dia em três emojis e desafia a pessoa a fazer igual.', [n => `${n}, meu dia em três emojis. Tenta adivinhar e me manda o seu.`, n => `Oi, ${n}! Desafio rápido: seu dia em três emojis. Eu começo:`]],
    ['boba', '🤔', 'Uma pergunta boba', 'Uma pergunta sem importância nenhuma rende os melhores papos.', [n => `${n}, pergunta urgente: feijão por cima ou por baixo do arroz?`, n => `Oi, ${n}! Me tira uma dúvida: qual bicho seria o pior motorista?`, n => `${n}, se você fosse um biscoito, qual seria?`]],
    ['figurinha', '🐸', 'Só uma figurinha', 'Manda a figurinha mais esquisita que você tem. Não precisa de contexto.', [n => `${n}, vi essa figurinha e pensei em você. Não sei explicar.`, n => `Oi, ${n}! Vale uma troca de figurinhas? Essa é a minha melhor.`]],
    ['lembrei', '🧲', 'Vi e lembrei de você', 'Olha em volta: alguma coisa aí lembra essa pessoa. Tira uma foto e manda.', [n => `${n}, olha isso. Lembrei de você na hora.`, n => `Oi, ${n}! Isso aqui é a sua cara, vai dizer que não.`]],
    ['indica', '🍿', 'Pede uma indicação', 'Filme, série, livro, podcast: pede uma dica e depois conta o que achou.', [n => `${n}, me indica uma coisa boa pra ver essa semana?`, n => `Oi, ${n}! Estou aceitando dicas de filme, série ou livro. O que você anda gostando?`]],
    ['ligar', '📞', 'Dois minutinhos de ligação', 'Uma ligação curtinha, só pra ouvir a voz. Combinar antes também vale.', [n => `${n}, posso te ligar rapidinho? É só pra ouvir a sua voz.`, n => `Oi, ${n}! Tem dois minutinhos pra uma ligação hoje?`]],
    ['cafe', '☕', 'Marca um café', 'Escolhe um dia de verdade. "Qualquer dia" nunca chega.', [n => `${n}, bora marcar um café? Me diz um dia que é bom pra você.`, n => `Oi, ${n}! Quero te ver. Qual dia dessa semana ou da outra dá certo?`]],
    ['rir', '😂', 'Uma história engraçada', 'Conta aquele micão recente. Rir junto encurta qualquer distância.', [n => `${n}, preciso te contar um mico. Não conta pra ninguém.`, n => `Oi, ${n}! Aconteceu uma coisa ridícula e você precisa saber.`]],
    ['aprendi', '💡', 'Uma curiosidade', 'Conta uma coisa curiosa que você aprendeu esses dias.', [n => `${n}, você sabia que polvo tem três corações? Achei que você precisava dessa informação.`, n => `Oi, ${n}! Curiosidade do dia: banana é uma fruta que boia. Pode testar.`]],
    ['lugar', '🗺️', 'Um lugar pra ir junto', 'Manda um lugar que vocês iam gostar. Pode ser do outro lado do mundo ou da rua.', [n => `${n}, a gente precisa conhecer esse lugar. O que você acha?`, n => `Oi, ${n}! Pus um lugar na lista e você está no plano.`]],
    ['bicho', '🐕', 'Um bichinho simpático', 'Foto de um bicho: o seu, o da vizinha ou aquele que você viu na rua.', [n => `${n}, seu dia precisava desse bichinho.`, n => `Oi, ${n}! Pausa pra foto de bicho. De nada.`]],
    ['desenho', '🖍️', 'Um desenho torto', 'Desenha essa pessoa em trinta segundos e manda. O feio é o charme.', [n => `${n}, fiz um retrato seu. Trinta segundos de pura arte.`, n => `Oi, ${n}! Desenhei você. Desculpa e parabéns.`]],
    ['infancia', '🪁', 'Uma pergunta de infância', 'Pergunta uma coisa de quando essa pessoa era criança. Sempre vem história boa.', [n => `${n}, qual era a sua brincadeira preferida quando criança?`, n => `Oi, ${n}! O que você queria ser quando crescesse?`]],
    ['ceu', '🌙', 'O céu daí', 'Olha pra cima, tira uma foto do céu e manda.', [n => `${n}, olha o céu daqui agora. Como está o daí?`, n => `Oi, ${n}! A gente está olhando pro mesmo céu, então resolvi mandar um pedaço.`]],
    ['leve', '🕊️', 'Um oi que não pede resposta', 'Um carinho rapidinho, sem pergunta no final, pra chegar leve.', [n => `${n}, passei só pra dizer que gosto de você. Não precisa responder.`, n => `Oi, ${n}! Lembrei de você e fiquei feliz. Era só isso mesmo.`]],
  ].map(([key, icon, title, how, lines]) => ({ key, icon, title, how, lines }));

  const START = '2026-01-01', mod = (n, m) => ((n % m) + m) % m;
  // Cada volta do baralho passa por todas as ideias, em outra ordem, sem repetir na virada.
  const order = lap => {
    const shuffle = k => [...IDEAS].sort((a, b) => dice(`${k}|estrela|${a.key}`) - dice(`${k}|estrela|${b.key}`)), list = shuffle(lap), before = shuffle(lap - 1);
    if (list[0] === before[before.length - 1]) list.splice(1, 0, list.shift());
    return list;
  };
  const idea = now => { const n = rules().diffDays(START, now), m = IDEAS.length; return order(Math.floor(n / m))[mod(n, m)]; };

  // Pra quem mandar, da primeira sugestão à última. Quem faz festa hoje já tem mensagem própria, e quem falou com você há pouco pode esperar a vez.
  const crew = (people, now) => {
    const O = rules(), late = p => (O.occasion(p, now) === 'birthday' ? 2 : p.talks.some(t => t.date <= now && O.diffDays(t.date, now) < 3) ? 1 : 0);
    return people.map(p => ({ p, late: late(p), luck: dice(`${now}|${p.id}`) })).sort((a, b) => a.late - b.late || a.luck - b.luck).map(q => q.p);
  };
  const lines = (it, name) => it.lines.map(f => f(name));

  // O que fica guardado: o último dia em que você pegou a estrela, e se ela já voltou pro céu.
  const clean = raw => (raw && typeof raw === 'object' && rules().isDate(raw.date) ? { date: raw.date, home: raw.home === true } : null);
  // caida: esperando nas nuvens. vista: você já leu a ideia. ceu: virou um oi e subiu de volta.
  const state = (store, people, now) => (!people.length ? null : store?.date !== now ? 'caida' : store.home ? 'ceu' : 'vista');
  return { IDEAS, idea, crew, lines, clean, state };
})();
if (typeof module !== 'undefined') module.exports = Estrela;
