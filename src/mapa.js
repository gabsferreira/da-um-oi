// O mapa do céu: tudo que dá pra fazer no Mundim, numa página só. Cada linha leva direto pra coisa.
const Mapa = (() => {
  // [chave, ícone, nome, o que é, pra onde vai]. Vai: um endereço (depois de '|', o pedaço da página que brilha), 'act:' com o nome de um botão, ou '@' com o pedaço da página do amigo.
  // A última parte diz o que precisa ter pra linha aparecer: '3d', 'correio', 'turma'.
  const PARTS = [
    { key: 'ceu', name: 'No seu céu', of: [
      ['sonho', '🌙', 'Modo sonho', 'Os mundins passando devagar na tela inteira, feito abajur.', 'act:dream', '3d'],
      ['correio', '💌', 'Correio de festas', 'Uma cartinha pronta pra cada pessoa, só enquanto durar a festa.', '#/correio', 'correio'],
      ['gazeta', '🗞️', 'Gazeta do Céu', 'O jornalzinho do dia, com fofoca de mundim e uma charada.', '#/gazeta'],
      ['regar', '💧', 'Regar o céu', 'Um passeio de dois minutos por três amigos.', '#/regar'],
      ['caida', '⭐', 'Estrela caída', 'Todo dia uma estrelinha cai nas nuvens do Hoje com um jeito novo de dar oi.', '#/|[data-act="fallen"]'],
      ['album', '📒', 'Álbum do céu', 'Figurinhas do que vocês viveram, e uns segredos pra achar.', '#/album'],
      ['ano', '🌌', 'Seu ano no céu', 'Cada conversa vira estrela numa galáxia só sua. Sai até em cartaz.', '#/ano'],
    ] },
    { key: 'mundim', name: 'No mundim de', of: [
      ['casa', '🏠', 'Entrar na casa', 'Tem sala, tem cama, tem gente em casa. Toque nas coisas.', '@/casa', '3d'],
      ['decorar', '🛋️', 'Decorar', 'Troque as paredes, o chão e os móveis.', '@/decorar', '3d'],
      ['vestir', '👕', 'Guarda-roupa', 'Cabelo, óculos, chapéu e roupa de quem mora lá.', '@/vestir', '3d'],
      ['nome', '📍', 'Nome do mundim', 'Batize o planeta do seu amigo. Se faltar ideia, tem um monte pronta.', '@.town'],
      ['potinhos', '🫙', 'Potinhos', 'Papo, voz, abraço e memória, em quatro vidrinhos.', '@.pots'],
      ['terreno', '🪧', 'Terreninho vazio', 'Uma pergunta boa de fazer. A resposta vira um lugar novo.', '@.lots'],
      ['postal', '📮', 'Postal', 'Uma foto do planeta com uma frase, pronta pra mandar.', '@[data-act="postal"]', '3d'],
      ['bichos', '🐶', 'Bichinhos', 'O cachorro, o gato e até a tartaruga do seu amigo moram lá também.', '@.pets'],
      ['luas', '💛', 'Luas', 'Namoro, filhos, mãe, colega: gente que gira no céu do seu amigo. Toque numa.', '@.moons'],
      ['capsula', '⏳', 'Cápsula do tempo', 'Um recado enterrado no quintal, que só abre no dia que você escolher.', '@[data-act="capsule"]'],
      ['filme', '🎬', 'Filme da amizade', 'Vocês dois do primeiro papo até hoje, em uns quinze segundos.', '@.bond', '3d'],
      ['historia', '🌼', 'Jardim das lembranças', 'Anote uma linha sobre o papo e ela vira flor.', '@.story'],
    ] },
    { key: 'gente', name: 'Com a sua gente', of: [
      ['galera', '🫶', 'Encontrei a galera', 'Anote um encontro com várias pessoas de uma vez.', 'act:gang', 'turma'],
      ['fios', '🧵', 'Fios do céu', 'Todos os planetas juntos e quem conhece quem, até amigo de amigo.', '#/fios', 'turma'],
      ['duvida', '🤔', 'Será que se conhecem?', 'Perguntinhas rápidas sobre o seu céu. Cada sim puxa um fio.', '#/fios|.fio-wonder', 'turma'],
      ['laco', '🪢', 'Que laço é esse?', 'No mapa dos fios, toque em dois amigos e conte: casal, família, trabalho.', '#/fios', 'turma'],
      ['vizinhos', '🏘️', 'Vizinhos no céu', 'Quem o seu amigo conhece boia no céu dele. Um toque leva de um mundim pro outro.', '@.knows', 'turma'],
      ['girar', '🪐', 'O céu com fundo', 'Os planetas giram em volta de você. Arraste, e quem você tocar vem pra frente.', '#/fios|.fio-tools', 'turma'],
      ['chegada', '🎞️', 'A turma chegando', 'O céu se enche de novo, de quem chegou primeiro até hoje.', '#/fios|.fio-tools', 'turma'],
      ['foto', '🖼️', 'Postal do céu', 'Seus amigos e os fios entre eles numa imagem só, pra guardar ou mandar.', 'act:sky-card', 'turma'],
      ['ceu-video', '🎠', 'O céu em vídeo', 'No postal do céu: uma volta inteira em torno de você, pra mandar pra turma.', 'act:sky-card', 'turma'],
      ['gostos', '💫', 'Gostos no céu', 'Um toque num gosto acende, no mapa dos fios, quem curte a mesma coisa.', '#/fios|.fio-fans', 'turma'],
      ['passeios', '👣', 'Passeios pelo céu', 'O caminho entre os dois amigos mais distantes, e quem junta as turmas.', '#/fios|.fio-tours', 'turma'],
      ['juntar', '🥳', 'Juntar a rodinha', 'Quem já se conhece e anda sem se ver com você. Falta só escolher o dia.', '#/fios|.fio-crews', 'turma'],
      ['pontes', '🤝', 'Apresentar amigos', 'Quem ia se dar bem e ainda não se conhece, com a mensagem pronta.', '#/fios|.fio-pairs', 'turma'],
      ['cumplices', '🤫', 'Surpresa em bando', 'Combine a festa, ou peça notícias, com quem também conhece a pessoa.', '#/datas|.gang-up', 'turma'],
      ['turma', '✦', 'Constelações', 'Junte a turma num pedaço do céu e faça o postal de todo mundo.', '#/pessoas|.topics', 'turma'],
      ['convite', '🎈', 'Convite pra montar', 'Mande um link e seu amigo monta o próprio mundim.', 'act:invite'],
      ['role', '🗓️', 'Marcar um rolê', 'Com uma pessoa ou com a turma. O convite sai pronto e o app lembra no dia.', '@.meet'],
      ['guardar', '📥', 'Guardar isso', 'Cole um link ou uma ideia e diga de quem é. No Android, compartilhe direto pra cá.', 'act:keep'],
      ['presentes', '🎁', 'Sacola de presentes', 'As ideias que você guardou pra cada um, numa lista só.', '#/presentes'],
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
