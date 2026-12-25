// A vontade do dia: um assunto que passa pela cabeça de quem mora no mundim. Tocar nela abre a mensagem pronta.
// Quem deseja é o bichinho, nunca a pessoa de verdade. Muda todo dia, some depois do oi e não cobra nada de ninguém.
const Vontades = (() => {
  const tastes = () => (typeof Gostos === 'undefined' ? require('./gostos.js') : Gostos), rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  const feasts = () => (typeof Festas === 'undefined' ? require('./festas.js') : Festas);
  // Duas por gosto, na mesma ordem dos assuntos em gostos.js: a primeira vontade combina com a primeira pergunta.
  const TASTE = {
    violao: ['Tô com uma música nova na cabeça', 'Meu show podia ter plateia'],
    pandeiro: ['Hoje eu queria uma roda de samba', 'Um samba não sai da minha cabeça'],
    danca: ['Meu pé tá pedindo pista', 'Se tocar aquela música, eu levanto'],
    carro: ['Quero falar da última corrida', 'Queria pegar a estrada agora'],
    videogame: ['Quero contar o que tô jogando', 'Procuro dupla pra uma partida'],
    dados: ['Saudade de uma noite de jogos', 'Quero aprender um jogo novo'],
    computador: ['Tô inventando umas coisas aqui', 'Quero mostrar um projeto novo'],
    caneca: ['Um cafezinho agora ia bem', 'Quero conhecer uma cafeteria nova'],
    doce: ['Pensando num doce desde cedo', 'Um sorvete ia muito bem'],
    boteco: ['Mesa de boteco e papo comprido', 'Quero descobrir um lugar novo'],
    comida: ['Tem coisa boa na panela', 'Que fome de comida gostosa'],
    cachorro: ['Quero mostrar foto do dog', 'Hora do passeio com o cachorro'],
    gato: ['Quero mostrar foto do gato', 'O gato tá aprontando de novo'],
    praia: ['Saudade de pé na areia', 'Um solzinho caía bem'],
    pesca: ['Hoje o peixe vem', 'Tenho história de pescador'],
    viagem: ['Sonhando com a próxima viagem', 'Se desse, eu embarcava amanhã'],
    barraca: ['Tô precisando de uma trilha', 'Queria sumir no mato um dia'],
    teatro: ['Uma peça boa ia bem', 'Quero chorar de rir'],
    claquete: ['Quero comentar uma série', 'Noite de filme com pipoca'],
    livro: ['Quero falar do livro que tô lendo', 'Quero um livro que não dê pra largar'],
    foto: ['Quero mostrar uma foto', 'Uma volta só pra tirar foto'],
    estrelas: ['Você viu a lua?', 'Os astros têm novidade'],
    costura: ['Tem peça nova na agulha', 'Hoje é dia de garimpar brechó'],
    vaso: ['Tá quase saindo coisa do forno', 'Quero mostrar uma peça nova'],
    arte: ['Tô com uma ideia pra um desenho', 'Queria ver uma exposição'],
    bike: ['Hoje eu pedalava longe', 'Domingo pede uma volta de bike'],
    treino: ['Quero contar do treino', 'Meta nova merece comemoração'],
    chegada: ['De olho na próxima prova', 'Hoje eu corria mais um pouquinho'],
    bola: ['Quero comentar o jogo', 'Um futebolzinho ia bem'],
    planta: ['As plantinhas mandaram um oi', 'Tem mudinha sobrando aqui'],
    soneca: ['Um descanso caía bem', 'Queria um programa sossegado'],
    disco: ['Essa música não sai do repeat', 'Troco uma música por um oi'],
  };
  const FEAST = { natal: 'Quero um abraço de Natal', anonovo: 'Quero brindar o ano novo', carnaval: 'Já separei a fantasia', pascoa: 'Troco um ovo de Páscoa por um oi', junina: 'Quero um arraiá com você', amigo: 'Hoje é o nosso dia!', bruxas: 'Doces ou travessuras?' };
  const REST = { papo: 'Lembrei daquela nossa conversa', oi: 'Quero saber de você' };
  const DONE = ['Era isso que eu queria!', 'Você adivinhou!', 'Melhor oi do dia!'];
  const hash = text => [...text].reduce((n, c) => Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);

  // { key, icon, text, at }: key e at dizem qual assunto e qual fala de Oi.subjects abrir. null quando já teve conversa hoje.
  const of = (p, now) => {
    const R = rules();
    if (p.talks.some(t => t.date === now)) return null;
    const kind = R.occasion(p, now), list = R.subjects(p, kind, now), first = list[0];
    if (kind !== 'overdue') return { key: first.key, icon: first.icon, text: kind === 'birthday' ? 'Hoje eu quero ouvir um parabéns' : 'Guardei um pedaço de bolo pra você', at: 0 };
    const feast = first.key === 'festa' ? feasts().wish(now, '').key : null;
    const some = list.filter(s => s.key !== 'oi'), pool = some.length ? some : list, day = R.diffDays('2020-01-01', now) + hash(p.id), s = pool[day % pool.length], lap = Math.floor(day / pool.length);
    if (s.key === 'festa') return { key: s.key, icon: s.icon, text: FEAST[feast], at: lap % s.lines.length };
    if (REST[s.key]) return { key: s.key, icon: s.icon, text: REST[s.key], at: lap % s.lines.length };
    // Bicho e gente da vida dela têm nome, não gosto.
    if (!s.key.startsWith('gosto-')) return { key: s.key, icon: s.icon, text: `Queria te contar de ${s.label}`, at: 0 };
    const like = s.key.slice(6), { kind: taste, topics } = tastes().of(like);
    if (!TASTE[taste]) return { key: s.key, icon: s.icon, text: `Tava pensando em ${like}`, at: 0 };
    const which = lap % 2;
    return { key: s.key, icon: s.icon, text: TASTE[taste][which], at: s.lines.findIndex(l => l.endsWith(topics[which])) };
  };
  // As já realizadas, da mais antiga pra mais nova. Cada uma acende uma estrela.
  const granted = p => p.talks.filter(t => t.wish).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map(t => ({ date: t.date, text: t.wish }));
  return { TASTE, DONE, of, granted };
})();
if (typeof module !== 'undefined') module.exports = Vontades;
