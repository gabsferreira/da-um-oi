// Gazeta do Céu: o jornalzinho do dia. As notícias saem do que já está guardado (festas, visitas, bichos, jardim, gostos) e do que os
// mundins andam aprontando. Muda todo dia, é a mesma o dia inteiro, não fica guardada em lugar nenhum e nunca cobra ninguém.
const Gazeta = (() => {
  const pick = (own, file) => own || require(file);
  const R = () => pick(typeof Oi !== 'undefined' && Oi, './logic.js'), T = () => pick(typeof Gostos !== 'undefined' && Gostos, './gostos.js');
  const V = () => pick(typeof Visitas !== 'undefined' && Visitas, './visitas.js'), W = () => pick(typeof Vontades !== 'undefined' && Vontades, './vontades.js');
  const P = () => pick(typeof Pontes !== 'undefined' && Pontes, './pontes.js');
  const K = () => pick(typeof Fios !== 'undefined' && Fios, './fios.js');
  const J = () => pick(typeof Jardim !== 'undefined' && Jardim, './jardim.js'), A = () => pick(typeof Amizade !== 'undefined' && Amizade, './amizade.js');
  const L = () => pick(typeof Lembranca !== 'undefined' && Lembranca, './lembranca.js'), F = () => pick(typeof Festas !== 'undefined' && Festas, './festas.js'), M = () => pick(typeof Role !== 'undefined' && Role, './role.js'), Z = () => pick(typeof Fuso !== 'undefined' && Fuso, './fuso.js');
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // O que os bichos de verdade aprontam no mundim. Só travessura que não preocupa ninguém.
  const PETS = {
    cachorro: [b => [`${b} enterrou um osso`, 'E já esqueceu onde. As buscas continuam pelo quintal inteiro.'], b => [`${b} latiu pra lua`, 'A lua não respondeu, mas brilhou um pouquinho mais.']],
    gato: [b => [`${b} dormiu em cima do jornal`, 'A edição atrasou alguns minutos. Ninguém teve coragem de acordar.'], b => [`${b} derrubou um copo`, 'E olhou bem nos olhos da reportagem enquanto fazia isso.']],
    passarinho: [b => [`${b} ensaia uma música nova`, 'A vizinhança acordou cedo e gostou do que ouviu.'], b => [`${b} voou até a nuvem mais alta`, 'Voltou contando que a vista de lá é bonita.']],
    coelho: [b => [`${b} deu três voltas no quintal`, 'Sem motivo nenhum. Só porque o dia estava bonito.'], b => [`${b} abriu um túnel novo`, 'Ele sai bem no meio do canteiro.']],
    hamster: [b => [`${b} bateu o próprio recorde`, 'Foram mil voltas na rodinha, com pausa pro lanche.'], b => [`${b} estocou comida até o verão`, 'As bochechas não aguentam mais nada.']],
    tartaruga: [b => [`${b} saiu pra passear ontem`, 'E já está quase chegando no portão.'], b => [`${b} tomou sol o dia inteiro`, 'E recomenda.']],
    peixe: [b => [`${b} soltou bolhas a manhã inteira`, 'Quem entende de peixe diz que é poesia.'], b => [`${b} deu a volta ao aquário`, 'De novo. E achou tudo novidade.']],
  };
  // Classificados: quem anuncia é o bichinho que mora no mundim, nunca a pessoa de verdade. Um por gosto, na língua dos anúncios.
  const ADS = {
    violao: ['Precisa-se', 'de plateia pra show no quintal. Entrada franca.'], pandeiro: ['Falta um', 'pra completar a roda de samba. Não precisa saber tocar.'], danca: ['Procura-se', 'par pra pista de dança. Pisar no pé está liberado.'],
    carro: ['Oferece-se', 'carona pra lugar nenhum, só pra ouvir música.'], videogame: ['Procura-se', 'dupla pra uma partida. Dispensa experiência.'], dados: ['Falta um', 'na mesa de jogos. Quem perder lava a louça.'],
    computador: ['Mostra-se', 'invenção que ainda não funciona. Mas quase.'], caneca: ['Oferece-se', 'café quentinho em troca de conversa comprida.'], doce: ['Divide-se', 'sobremesa grande demais pra uma colher só.'],
    boteco: ['Guarda-se', 'cadeira na mesa de sempre. O papo é por conta da casa.'], comida: ['Precisa-se', 'de gente com fome. A panela é grande.'], cachorro: ['Procura-se', 'companhia pra jogar a bolinha mais mil vezes.'],
    gato: ['Aluga-se', 'colo. O gato já escolheu e não aceita devolução.'], praia: ['Divide-se', 'sombra de guarda-sol com vista pro mar.'], pesca: ['Vende-se', 'história de pescador. O peixe cresce a cada versão.'],
    viagem: ['Sobra', 'espaço na mala pra mais uma ideia de viagem.'], barraca: ['Procura-se', 'companhia de trilha que não tenha pressa.'], teatro: ['Sobra', 'lugar na primeira fila. Rir alto é permitido.'],
    claquete: ['Divide-se', 'balde de pipoca e metade do cobertor.'], livro: ['Troca-se', 'livro lido por livro que não dê pra largar.'], foto: ['Procura-se', 'modelo pra foto espontânea, bem ensaiada.'],
    estrelas: ['Empresta-se', 'telescópio pra noite sem nuvem.'], costura: ['Troca-se', 'novelo colorido por boa conversa.'], vaso: ['Doa-se', 'vasinho torto, feito com muito carinho.'], arte: ['Procura-se', 'parede em branco e alguém pra dar palpite.'],
    bike: ['Procura-se', 'companhia pra pedalar sem destino.'], treino: ['Precisa-se', 'de alguém pra contar até dez bem devagar.'], chegada: ['Precisa-se', 'de torcida com cartaz na linha de chegada.'], bola: ['Falta um', 'pro time. Reserva também joga.'],
    planta: ['Doa-se', 'mudinha com nome e sobrenome.'], soneca: ['Aluga-se', 'metade da rede. Silêncio incluído.'], disco: ['Troca-se', 'música que não sai da cabeça por outra.'],
  };
  const BLOOM = { margarida: 'uma margarida', tulipa: 'uma tulipa', girassol: 'um girassol', pompom: 'um pompom', lavanda: 'uma lavanda' };
  const CAME = { arvore: 'nasceu a árvore das conversas', varal: 'o quintal ganhou luzinhas', torre: 'a casa ganhou uma torre', balao: 'tem balão no céu', anel: 'nasceu um anel de flores' };
  const SOON = { varal: 'luzinhas no quintal', torre: 'uma torre na casa', balao: 'um balão no céu', anel: 'um anel de flores' };
  const CALLED = [['amanheceu no', 'Só ia dar uma passadinha. Foi ficando.'], ['apareceu no', 'Bateu na porta com um pote de biscoito na mão.'], ['passou a manhã no', 'Falaram de tudo um pouco e riram de quase tudo.']];
  const OPEN = [['abriu cedo', 'Teve fila na porta e música na entrada.'], ['amanheceu com enfeite novo', 'Ninguém sabe quem pendurou, mas todo mundo gostou.'], ['teve casa cheia', 'Até as nuvens baixaram um pouco pra ver melhor.'], ['ganhou uma luzinha na entrada', 'De noite dá pra ver lá do outro lado do céu.'], ['é o assunto do dia', 'Quem passou por lá voltou contando novidade.']];
  const cap = s => s[0].toUpperCase() + s.slice(1), when = n => (n === 0 ? 'hoje' : 'ontem');

  // Tudo que daria notícia hoje: { key, icon, title, text, who: [pessoas], worth }. worth decide a manchete e quem entra nas curtas.
  const stories = (people, now, nick) => {
    const O = R(), out = [], roll = (p, what) => dice(`${now}|${p.id}|${what}`), add = (key, icon, worth, who, title, text) => out.push({ key, icon, worth, who, title, text });
    const mates = V().pairs(people, now), eve = V().pairs(people, O.addDays(now, -1)), told = new Set();
    // O rolê de vocês é notícia: a manchete do dia, a véspera e a agenda da semana.
    for (const { plan, crew } of M().all(people, now)) {
      if (plan.days > 7) break;
      const names = crew.map(nick), full = names.length > 4 ? `${names.slice(0, 2).join(', ')} e mais ${names.length - 2}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0], low = plan.name[0].toLowerCase() + plan.name.slice(1), many = crew.length > 1;
      if (plan.days === 0) add('role', plan.icon, 96, crew, `É hoje: ${low} com ${full}`, `${plan.time ? `É às ${plan.time}. ` : ''}A toalha já está no quintal, e o céu inteiro torce por tempo bom.`);
      else add('role', plan.icon, plan.days === 1 ? 76 : 48 - plan.days, crew, `${cap(M().day(plan, now))} tem ${low} com ${full}`, plan.days === 1 ? `${many ? 'Já tem gente escolhendo' : 'Já tem roupa separada e gente escolhendo'} a música.` : 'A toalha xadrez já foi estendida no quintal. Falta só chegar o dia.');
    }
    for (const p of people) {
      const n = nick(p), party = O.nextBirthday(p.birthday, now), days = [...new Set(p.talks.map(t => t.date))].sort(), last = O.lastTalk(p), since = last ? O.diffDays(last.date, now) : null;
      if (party?.inDays === 0) add('festa', '🎂', 100, [p], `É dia de festa no mundim de ${n}`, 'Tem bolo na mesa, bandeirinha no varal e um lugar guardado pra você.');
      if (party?.inDays === 1) add('vespera', '🎈', 80, [p], `Amanhã tem festa no mundim de ${n}`, 'Os balões já estão cheios e os vizinhos ensaiam o parabéns baixinho.');
      if (party && party.inDays > 1 && party.inDays <= 14) add('contagem', '📅', 32 - party.inDays / 2, [p], `Faltam ${party.inDays} dias pra festa de ${n}`, 'Dá tempo de pensar num presente com calma.');

      const mate = people.find(q => q.id === mates.get(p.id)), seen = mate && [p.id, mate.id].sort().join('|');
      if (mate && !told.has(seen)) {
        told.add(seen);
        // Recebe quem está de festa ou quem anda com mais saudade.
        const lean = q => (O.nextBirthday(q.birthday, now)?.inDays === 0 ? 99 : 0) + O.status(q, now).ratio, [host, guest] = lean(p) >= lean(mate) ? [p, mate] : [mate, p], v = V().of(host, people, now), [came, chat] = CALLED[Math.floor(roll(host, 'chegada') * CALLED.length)];
        const why = { festa: 'Chegou cedo, trouxe presente e já perguntou do bolo.', encontro: 'A turma se viu hoje, e a conversa continuou por lá.', role: 'Chegou cedo pro rolê e já guardou um lugar na toalha.', forca: 'Foi sem avisar, com um bolo e muita vontade de prosear.', gosto: v?.text ? `O assunto foi longe: ${v.text}.` : 'Gosto parecido puxa conversa.', passeio: chat }[v?.why || 'passeio'];
        // Dupla que se repete deixa de ser manchete.
        add('visita', '👋', (eve.get(p.id) === mate.id ? 12 : 58) + roll(host, 'visita') * 10, [host, guest], `${nick(guest)} ${came} mundim de ${nick(host)}`, why);
      }

      if (since !== null && since <= 1) {
        const before = days.length > 1 ? O.diffDays(days.at(-2), days.at(-1)) : 0, step = A().STEPS.find(s => s.days === days.length), pet = A().of(p).pet;
        if (before >= Math.max(45, O.paceOf(p) * 1.6)) add('volta', '🌤️', 78, [p], `O sol voltou no mundim de ${n}`, `Bastou o papo de ${when(since)}. As flores abriram todas de uma vez.`);
        if (step) add('degrau', step.icon, 72, [p], step.key === 'bicho' ? `${pet.name} chegou no mundim de ${n}` : `No mundim de ${n}, ${CAME[step.key]}`, step.key === 'bicho' ? `É ${pet.species}. Já escolheu o cantinho preferido do quintal.` : `Foi depois do papo de ${when(since)}. ${cap(step.more)}.`);
        const flower = last.note && J().flower(last.id);
        add('papo', flower ? '🌷' : '🌻', 50 + roll(p, 'papo') * 10, [p], flower ? `Nasceu ${BLOOM[flower.kind]} no mundim de ${n}` : `O mundim de ${n} amanheceu florido`, flower ? `Veio do papo de ${when(since)}. Quem passa por lá diminui o passo.` : `Efeito do oi de ${when(since)}. O jardim agradece.`);
      }
      const { next, left } = A().of(p);
      if (left === 1 && days.length) add('quase', next.icon, 34, [p], next.key === 'bicho' ? `Tem bichinho de mudança pro mundim de ${n}` : `Falta um papo pro mundim de ${n} ganhar ${SOON[next.key]}`, 'Os vizinhos já estão de olho no céu.');

      for (const b of p.pets || []) { const list = PETS[b.kind], [title, text] = list[Math.floor(roll(p, `${b.kind}${b.name}`) * list.length)](b.name); add('bicho', { cachorro: '🐶', gato: '🐱', passarinho: '🐦', coelho: '🐰', hamster: '🐹', tartaruga: '🐢', peixe: '🐠' }[b.kind], 22 + roll(p, b.name) * 14, [p], title, `${text} Foi no mundim de ${n}.`); }
      const likes = p.likes.map(l => T().of(l)).filter(l => ADS[l.kind]), like = likes[Math.floor(roll(p, 'gosto') * likes.length)];
      if (like) { const [did, how] = OPEN[Math.floor(roll(p, 'porta') * OPEN.length)]; add('lugar', like.icon, 8 + roll(p, 'lugar') * 16, [p], `${like.place} do mundim de ${n} ${did}`, how); }
      add('calmo', '🍃', 2 + roll(p, 'calmo'), [p], `Dia calmo no mundim de ${n}`, 'O vento passou devagarinho e ninguém quis interromper.');
      const far = Z().at(p, new Date(`${now}T15:00:00Z`));
      if (far?.gap) add('fuso', '🧭', 14 + roll(p, 'fuso') * 14, [p], far.gap > 0 ? `O sol nasceu primeiro pra ${n}` : `Quando você dorme, o dia de ${n} continua`, `${cap(far.there)} o relógio anda ${Z().span(far.gap)} ${far.gap > 0 ? 'na frente' : 'atrás'} do seu.`);
    }
    // Dois amigos seus que ainda não se conhecem e gostam da mesma coisa.
    for (const { a, b, both } of P().of(people, now).slice(0, 1)) add('ponte', '🤝', 20 + dice(`${now}|ponte`) * 26, [a, b], `${nick(a)} e ${nick(b)} ainda não se conhecem`, `E gostam da mesma coisa: ${both[0].text}. A redação acha um desperdício.`);
    // O que os fios do céu contam: um passeio por dia, e um laço de quem é da casa. tour diz qual caminho acender no mapa.
    const at = new Map(people.map(p => [p.id, p])), turn = (list, what) => list[Math.floor(dice(`${now}|${what}`) * list.length)], tour = turn(K().tours(people), 'passeio'), tied = turn(K().web(people).filter(it => ['casal', 'familia'].includes(it.kin)), 'laco');
    if (tour) {
      const ends = (tour.ends || [tour.trail[0], tour.trail.at(-1)]).map(id => at.get(id)), [x, y] = ends.map(nick), hub = tour.on && at.get(tour.on), hops = (tour.trail?.length || 0) - 1, [title, text] = {
        longe: () => [`De ${x} até ${y}, ${hops} apertos de mão`, 'É o passeio mais comprido do céu. A redação foi a pé e voltou encantada.'],
        elo: () => [`Dois cantos do céu se encontram em ${nick(hub)}`, `É por ali que ${x} chega até ${y}. Tem até plaquinha na esquina.`],
        fila: () => [`Um amigo trouxe outro, de ${x} até ${y}`, 'O caminho segue aceso, pra quem quiser conhecer a história.'],
      }[tour.key]();
      out.push({ key: 'fios', icon: '🧵', worth: 16 + dice(`${now}|fios`) * 26, who: hub ? [hub, ...ends] : ends, title, text, tour: tour.key });
    }
    if (tied) {
      const pair = [tied.a, tied.b].map(id => at.get(id)), [x, y] = pair.map(nick), [title, text] = turn(tied.kin === 'casal' ? [[`Passeio a dois entre os mundins de ${x} e ${y}`, 'Foram devagar, que a noite estava bonita e ninguém tinha pressa.'], [`Os mundins de ${x} e ${y} acordaram na mesma órbita`, 'Dizem que é assim com quem se gosta.']] : [[`Almoço de família entre os mundins de ${x} e ${y}`, 'Teve repeteco de sobremesa e história antiga contada de novo.'], [`${x} e ${y} têm receita de família no forno`, 'O cheirinho chegou até as nuvens de baixo.']], 'conto');
      add('laco', K().kinOf(tied.kin).icon, 14 + dice(`${now}|laco`) * 26, pair, title, text);
    }
    return out.sort((a, b) => b.worth - a.worth || (a.who[0].id < b.who[0].id ? -1 : 1));
  };

  // A manchete e as curtas: uma pessoa não aparece em tudo, e as curtas variam de assunto.
  const BRIEFS = 4;
  const news = (people, now, nick) => {
    const all = stories(people, now, nick), lead = all[0] || null, rest = [], names = new Map(lead ? lead.who.map(p => [p.id, 1]) : []), kinds = new Map(lead ? [[lead.key, 1]] : []);
    // O rolê de hoje ou de amanhã sempre sai, mesmo que alguém da turma já esteja na manchete. Depois, quem ainda não apareceu e assunto novo; por fim, o que faltar.
    const soon = all.find(s => s !== lead && s.key === 'role' && s.worth > 70);
    for (const [who, kind] of [...(soon ? [[9, 9]] : []), [0, 0], [0, 1], [1, 1]]) for (const s of who === 9 ? [soon] : all) {
      if (rest.length >= BRIEFS || s === lead || rest.includes(s)) continue;
      if (s.who.some(p => (names.get(p.id) || 0) > who) || (kinds.get(s.key) || 0) > kind || [lead, ...rest].some(o => o.text === s.text)) continue;
      rest.push(s); kinds.set(s.key, (kinds.get(s.key) || 0) + 1); for (const p of s.who) names.set(p.id, (names.get(p.id) || 0) + 1);
    }
    return { lead, briefs: rest };
  };

  // A previsão: sol onde está tudo em dia, nuvem ou garoa onde bate saudade. Mostra poucos, e nunca diz quantos faltam.
  const ROWS = 3;
  const weather = (people, now, nick) => {
    const list = people.map(p => ({ person: p, ...R().status(p, now) })), due = list.filter(s => s.due).sort((a, b) => b.ratio - a.ratio || (a.person.id < b.person.id ? -1 : 1)), sun = list.length - due.length;
    const rows = due.slice(0, ROWS).map(({ person, days, ratio }) => { const n = nick(person); return { person, ...(days === null ? { icon: '🌱', title: `Céu novinho pra ${n}`, text: 'Esperando o primeiro oi pra florir.' } : ratio > 1.26 ? { icon: '🌧️', title: `Garoa de saudade no mundim de ${n}`, text: 'Um oi abre o sol na hora.' } : { icon: '⛅', title: `Nuvens passando no mundim de ${n}`, text: 'Boa hora pra um oi.' }) }; });
    return { sun, rows, text: !due.length ? 'Sol em todos os mundins. Dá até pra estender a rede.' : sun ? `Sol firme em ${sun} ${sun === 1 ? 'mundim' : 'mundins'}.` : 'Dia bom pra levar um solzinho a alguém.' };
  };

  // Anúncios de quem está com vontade de alguma coisa hoje: tocar abre a mensagem já nesse assunto.
  const ads = (people, now) => people.map(person => ({ person, wish: W().of(person, now) })).filter(({ wish }) => wish?.key.startsWith('gosto-'))
    .map(({ person, wish }) => { const text = wish.key.slice(6), { kind, icon } = T().of(text); return ADS[kind] && { person, icon, kind, head: ADS[kind][0], text: ADS[kind][1] }; }).filter(Boolean)
    .sort((a, b) => dice(`${now}|anuncio|${a.person.id}`) - dice(`${now}|anuncio|${b.person.id}`)).filter((ad, i, all) => all.findIndex(o => o.kind === ad.kind) === i).slice(0, 3);

  // Quem é?: duas pistas do que você mesmo guardou, e só uma pessoa que combina com as duas.
  const ZOO = { cachorro: 'um cachorro', gato: 'um gato', passarinho: 'um passarinho', coelho: 'um coelho', hamster: 'um hamster', tartaruga: 'uma tartaruga', peixe: 'um peixe' };
  const facts = p => [
    ...p.likes.filter(l => l.length <= 40).map(l => ({ id: `g${T().of(l).kind === 'placa' ? l.toLowerCase() : T().of(l).kind}`, text: `gosta de ${l}` })),
    ...(p.pets || []).map(b => ({ id: `b${b.kind}`, text: `mora com ${ZOO[b.kind]}` })),
    ...(p.birthday ? [{ id: `m${p.birthday.m}`, text: `faz aniversário em ${R().MONTHS[p.birthday.m - 1]}` }] : []),
    ...(p.fuso && Z().at(p) ? [{ id: `c${p.fuso}`, text: `mora ${Z().at(p).there}` }] : []),
  ];
  const riddle = (people, now) => {
    if (people.length < 3) return null;
    const by = what => (a, b) => dice(`${now}|${what}|${a.id}`) - dice(`${now}|${what}|${b.id}`), all = new Map(people.map(p => [p.id, facts(p)]));
    for (const answer of [...people].sort(by('charada'))) {
      const clues = all.get(answer.id).sort(by('pista')).filter((f, i, list) => list.findIndex(o => o.id === f.id) === i).slice(0, 2);
      if (!clues.length) continue;
      const others = people.filter(q => q !== answer && !clues.every(c => all.get(q.id).some(f => f.id === c.id))).sort(by('palpite')).slice(0, 2);
      if (others.length < 2) continue;
      return { clue: `${cap(clues.map(c => c.text).join(' e ').replace(/^(gosta .*) e gosta de /, '$1 e de '))}.`, answer: answer.id, options: [answer, ...others].sort(by('ordem')) };
    }
    return null;
  };

  // A edição do dia. O número é o dia do ano, e o mundo inteiro recebe junto.
  const issue = (people, now, nick = p => R().firstName(p.name)) => {
    const feast = F().of(now);
    return { date: now, number: R().diffDays(`${now.slice(0, 4)}-01-01`, now) + 1, special: feast ? F().ALL[feast] : null, ...news(people, now, nick), sky: weather(people, now, nick), ads: ads(people, now), past: L().of(people, now), riddle: riddle(people, now) };
  };
  return { issue, stories, ADS, PETS };
})();
if (typeof module !== 'undefined') module.exports = Gazeta;
