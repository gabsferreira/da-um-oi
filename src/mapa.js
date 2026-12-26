// Tudo que dá pra fazer no Mundim, numa página só. Cada linha leva direto pra coisa, com o mesmo nome que ela tem lá.
const Mapa = (() => {
  // [chave, ícone, nome, o que é, pra onde vai]. Vai: um endereço (depois de '|', o pedaço da página que brilha), 'act:' com o nome de um botão, ou '@' com o pedaço da página do amigo.
  // A última parte diz o que precisa ter pra linha aparecer: '3d', 'correio', 'turma'.
  const PARTS = [
    { key: 'dia', name: 'No dia a dia', of: [
      ['tutorial', '🌱', 'Como usar o Mundim', 'Um tutorial com a Bia, do primeiro planeta até a primeira flor.', '#/tutorial'],
      ['role', '🗓️', 'Marcar um rolê', 'Com uma pessoa ou com a turma. O convite sai pronto, e dá pra pôr no calendário.', '@[data-act="meet"]'],
      ['galera', '🫶', 'Encontrei a galera', 'Anote um encontro com várias pessoas de uma vez.', 'act:gang', 'turma'],
      ['guardar', '📥', 'Guardar isso', 'Cole um link ou uma ideia e diga de quem é. No Android, compartilhe direto pra cá.', 'act:keep'],
      ['presentes', '🎁', 'Sacola de presentes', 'As ideias que você guardou pra cada um, numa lista só.', '#/presentes'],
      ['regar', '💧', 'Cuidar de três amigos', 'Três cuidados pequenos, em dois minutos.', '#/regar'],
      ['correio', '💌', 'Correio de festas', 'Uma cartinha pronta pra cada pessoa, só enquanto durar a festa.', '#/correio', 'correio'],
      ['caida', '⭐', 'Estrela caída', 'Todo dia uma estrelinha cai nas nuvens do Hoje com um jeito novo de dar oi.', '#/|[data-act="fallen"]'],
    ] },
    { key: 'mundim', name: 'Na página de', of: [
      ['terreno', '🪧', 'Uma pergunta pra fazer', 'Uma coisa que você ainda não sabe. A resposta vira um lugar novo no mundim.', '@.lots'],
      ['luas', '💛', 'Família e gente próxima', 'Namoro, filhos, mãe, colega: quem faz parte da vida do seu amigo.', '@.moons'],
      ['bichos', '🐶', 'Bichinhos', 'O cachorro, o gato e até a tartaruga do seu amigo moram lá também.', '@.pets'],
      ['capsula', '⏳', 'Cápsula do tempo', 'Um recado enterrado no quintal, que só abre no dia que você escolher.', '@[data-act="capsule"]'],
      ['historia', '🌼', 'História de vocês', 'Cada conversa anotada vira uma flor no jardim.', '@.story'],
      ['convite', '🎈', 'Convidar pra montar', 'Mande um link e seu amigo monta o próprio mundim.', 'act:invite'],
      ['postal', '📮', 'Mandar um postal', 'Uma foto do planeta com uma frase, pronta pra mandar.', '@[data-act="postal"]', '3d'],
      ['potinhos', '🫙', 'Potinhos do mundim', 'Papo, voz, abraço e memória, em quatro vidrinhos.', '@.pots'],
      ['casa', '🏠', 'Entrar em casa', 'Tem sala, tem cama, tem gente em casa. Toque nas coisas.', '@/casa', '3d'],
      ['decorar', '🛋️', 'Decorar a casa', 'Troque as paredes, o chão e os móveis.', '@/decorar', '3d'],
      ['vestir', '👕', 'Trocar a roupa', 'Cabelo, óculos, chapéu e roupa de quem mora lá.', '@/vestir', '3d'],
      ['nome', '📍', 'Dar nome ao mundim', 'Batize o planeta do seu amigo. Se faltar ideia, tem um monte pronta.', '@.town'],
      ['filme', '🎬', 'Filme da amizade', 'Vocês dois do primeiro papo até hoje, em uns quinze segundos.', '@.bond', '3d'],
    ] },
    { key: 'gente', name: 'Entre os seus amigos', of: [
      ['turma', '✦', 'Turmas', 'Faculdade, bairro, trabalho: cada uma no seu pedaço do céu.', 'act:new-group', 'turma'],
      ['fios', '🧵', 'Quem conhece quem', 'Todos os planetas juntos, ligados por fios de luz. Até amigo de amigo.', '#/fios', 'turma'],
      ['duvida', '🤔', 'Será que se conhecem?', 'Perguntinhas rápidas sobre o seu céu. Cada sim liga dois.', '#/fios|.fio-wonder', 'turma'],
      ['laco', '🪢', 'Dizer de onde se conhecem', 'Toque em dois amigos e conte: casal, família, trabalho.', '#/fios', 'turma'],
      ['pontes', '🤝', 'Apresentar amigos', 'Quem ia se dar bem e ainda não se conhece, com a mensagem pronta.', '#/fios|.fio-pairs', 'turma'],
      ['juntar', '🥳', 'Juntar quem já se conhece', 'A rodinha que anda sem se ver com você. Falta só escolher o dia.', '#/fios|.fio-crews', 'turma'],
      ['cumplices', '🤫', 'Combinar uma surpresa', 'Combine a festa, ou peça notícias, com quem também conhece a pessoa.', '#/datas|.gang-up', 'turma'],
      ['vizinhos', '🏘️', 'Vizinhos no céu', 'Quem o seu amigo conhece boia no céu dele. Um toque leva de um mundim pro outro.', '@.knows', 'turma'],
      ['gostos', '💫', 'Quem gosta do mesmo', 'Um toque num gosto acende quem curte a mesma coisa.', '#/fios|.fio-fans', 'turma'],
      ['passeios', '👣', 'Passeios pelo céu', 'O caminho entre os dois amigos mais distantes, e quem junta as turmas.', '#/fios|.fio-tours', 'turma'],
    ] },
    { key: 'ceu', name: 'Pra passear', of: [
      ['gazeta', '🗞️', 'Jornalzinho do céu', 'Todo dia, fofoca de mundim e uma charada.', '#/gazeta'],
      ['sonho', '🌙', 'Modo sonho', 'Os mundins passando devagar na tela inteira, feito abajur.', 'act:dream', '3d'],
      ['album', '📒', 'Álbum do céu', 'Figurinhas do que vocês viveram, e uns segredos pra achar.', '#/album'],
      ['ano', '🌌', 'Seu ano no céu', 'Cada conversa vira estrela numa galáxia só sua. Sai até em cartaz.', '#/ano'],
      ['foto', '🖼️', 'Postal de todo mundo', 'Seus amigos e os fios entre eles numa imagem só, pra guardar ou mandar.', 'act:sky-card', 'turma'],
      ['ceu-video', '🎠', 'Vídeo de todo mundo', 'No postal de todo mundo: uma volta inteira em torno de você, pra mandar pra turma.', 'act:sky-card', 'turma'],
      ['girar', '🪐', 'Girar o céu', 'Os planetas giram em volta de você. Arraste, e quem você tocar vem pra frente.', '#/fios|.fio-tools', 'turma'],
      ['chegada', '🎞️', 'Ver a turma chegando', 'O céu se enche de novo, de quem chegou primeiro até hoje.', '#/fios|.fio-tools', 'turma'],
    ] },
  ].map(q => ({ ...q, of: q.of.map(([key, icon, name, text, to, needs = null]) => ({ key, icon, name, text, to, needs })) }));
  // has: { '3d', correio, turma }, o que existe agora. id: o amigo que serve de exemplo.
  const of = (id, has = {}) => PARTS.map(q => ({ ...q, of: q.of.filter(it => !it.needs || has[it.needs]).map(it => {
    if (it.to[0] !== '@') { const [to, spot] = it.to.split('|'); return spot ? { ...it, to, spot } : it; }
    const rest = it.to.slice(1);
    return rest[0] === '/' ? { ...it, to: `#/p/${id}${rest}` } : { ...it, to: `#/p/${id}`, spot: rest };
  }) }));
  return { PARTS, of };
})();
if (typeof module !== 'undefined') module.exports = Mapa;
