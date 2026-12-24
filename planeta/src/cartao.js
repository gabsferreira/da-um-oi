// O planeta dentro do app: um cartão na tela de cada amigo. Vira docs/planeta.js, que o app só baixa quando precisa.
import { freshness, recipe } from './receita.js';
import { createPlanet } from './planeta.js';
import { gestures } from './gestos.js';
import { setClock } from './relogio.js';
import { COMET, LAMPS, capsuleLine, caption as describeMood, decor, doingLine, feast, guestLine, homeCaption, line, petHello, petLine, roomLine } from './falas.js';
import Amizade from '../../src/amizade.js';

export const create = () => {
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
  const host = make('div', 'world-in'), canvas = make('canvas', ''), tag = make('p', 'world-tag'), say = make('p', 'sr'), caption = make('p', 'world-text'), wish = make('button', 'world-wish');
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); tag.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status');
  wish.type = 'button'; wish.append(make('span', 'cloud')); wish.firstChild.append(make('i', ''), make('b', ''));
  host.append(canvas, wish, tag, caption, say);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const planet = createPlanet(canvas, { still });
  planet.run(false);

  // As cores do céu valem pra página toda em volta do planeta.
  let paint = () => {}, sound = () => {}, found = () => {};
  planet.onSky = ([top, mid, low], stars) => {
    const slot = host.parentElement;
    if (!slot) return;
    for (const [k, v] of Object.entries({ top, mid, low })) slot.style.setProperty(`--sky-${k}`, v);
    slot.style.setProperty('--stars', stars.toFixed(2));
    paint(top);
  };

  let id = null, key = '', friend = '', town = null, around = [], sky = 'dia', night = false, things = [], goal = 1, flying = false, tagged = -1, tagTimer = 0, turn = 0, newborn = false, tips = null, tipTimer = 0, size = { w: 0, h: 0, party: false, side: 0, from: 0 }, party = false, talks = 0, mail = null, bond = null, season = null, soon = null, garden = null, sown = null, dug = null, laid = null, newsTimer = 0, worn = '', mirror = false, want = null, room = null, roomKey = '', hung = null, pets = null, petKey = '', doors = {}, wishAt = 0, wishTimer = 0, stars = [], starTurn = 0, chatted = false, wished = false, guest = null, hosted = 0, dreaming = false, moons = [];
  const hideTag = () => { if (tagged !== -1) { planet.leave(); say.textContent = ''; } tagged = -1; tag.classList.remove('talk'); clearTimeout(tagTimer); tagTimer = 0; tag.classList.remove('on'); };
  const write = (title, text = '') => { tag.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), ...(text ? [Object.assign(document.createElement('span'), { textContent: text })] : [])); say.textContent = [title, text].filter(Boolean).join(', '); };
  const showTag = (i, note = 'toque') => {
    hideTag(); tagged = i; tag.slid = false;
    const { place, gift, all } = things[i], names = all.map(t => t.replace(/https?:\/\/(?:www\.)?([^/\s]+)\S*/g, '$1')), what = names.length > 3 ? `${names.slice(0, 2).join(', ')} e mais ${names.length - 2}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0];
    write(gift ? place : `${place} de ${friend}`, gift ? `${all.length > 1 ? 'ideias' : 'ideia'}: ${what}` : `gosta de ${what}`);
    planet.focus(i, note === 'nasceu'); sound(note);
  };
  // Os bichos: o da amizade ('bicho') e os de verdade ('bicho:0'...).
  const petOf = key => key === 'bicho' ? bond?.pet : key.startsWith('bicho:') ? pets?.[key.slice(6)] : null, drawn = list => list?.length ? list.map(({ kind, cor }) => ({ kind, cor })) : null;
  // Dentro de casa: quadros, estante e móveis.
  const PIECES = { sofa: 'sofa', tecido: 'sofa', tapete: 'tapete', colcha: 'cama', luz: 'abajur' }, RACKS = { sofa: 'sofa', tapete: 'tapete', cama: 'colcha', abajur: 'luz', parede: 'parede', piso: 'piso' };
  // Quem veio de visita, no planeta ou dentro de casa.
  const showGuest = () => { hideTag(); if (!guest || !planet.see('visita')) return false; tagged = 'visita'; const text = guestLine({ ...guest, night }, hosted++); write(guest.name, text); sound('voz', text, false); return true; };
  const showRoom = (key, note = petOf(key) ? 'bicho' : 'toque', title = null) => {
    hideTag();
    // Decorando: tocar no móvel abre as opções dele.
    if (doors.rack && RACKS[key]) { planet.hop(key); doors.rack(RACKS[key]); return true; }
    if (!planet.see(key)) return false;
    tagged = key; talks++;
    const [kind, n] = key.split(':'), i = Number(n), pet = petOf(key);
    if (kind === 'espelho') { tagged = -1; sound('toque'); setTimeout(() => { if (room) doors.dress?.(); }, still ? 0 : 420); return true; }
    write(...kind === 'quadro' ? (i < 0 ? ['Espaço pra próxima', 'anote o que rolou no papo e vira quadro'] : [title || room.frames[i].long, `“${room.frames[i].text}”`])
      : kind === 'gosto' ? [room.likes[i].text, `coisa de ${friend}`] : kind === 'presente' ? (i < 0 ? ['Lugar do primeiro presente', 'marque como dado e ele vem pra cá'] : [room.gifts[i].text, 'presente seu'])
        : kind === 'bicho' ? [pet.name, petLine(pet.kind, goal, talks)] : kind === 'enfeite' ? decor(season, talks) : kind === 'abajur' ? [LAMPS[room.casa?.luz] || 'Abajur', planet.lamp ? 'acendeu!' : 'apagou'] : roomLine(kind, goal, talks, room.casa) || [kind]);
    sound(note);
    return true;
  };
  // O que a amizade construiu, o bichinho e o enfeite da época.
  const showExtra = (key, text = null, note = petOf(key) ? 'bicho' : 'toque') => {
    if (key === 'visita') return showGuest();
    if (room) return showRoom(key, note);
    hideTag();
    // 'estrela' sem número: uma de cada vez, da mais nova pra mais antiga.
    if (key === 'estrela') key = `estrela:${stars.length - 1 - starTurn++ % (stars.length || 1)}`;
    if (key.startsWith('estrela:')) { const star = stars[Number(key.slice(8))]; if (star) text = [star.text, `vontade realizada em ${star.when}`]; }
    if (key.startsWith('lua:')) { const moon = moons[Number(key.slice(4))]; if (moon) text ||= [moon.name, moon.text]; }
    // 'flor' sem número: a lembrança mais nova.
    if (key === 'flor') key = `flor:${garden?.at(-1).id}`;
    if (!planet.see(key)) return false;
    // No dia de abrir, a tampa pula, a luz escapa e o recado aparece na página.
    if (key === 'capsula' && dug.ready) { tagged = -1; sound('surpresa'); const mine = turn; knocking = setTimeout(() => { knocking = 0; if (host.isConnected && mine === turn) doors.capsule?.(); }, still ? 0 : 1300); return true; }
    // A caixa de correio: com carta, ela abre na página. Sem carta, conta quando chega a primeira. Num convite não tem correio.
    if (key === 'caixa' && !text) {
      if (mail && doors.mail) { const fresh = mail === 'nova', mine = turn; tagged = -1; sound('toque'); knocking = setTimeout(() => { knocking = 0; if (host.isConnected && mine === turn) doors.mail?.(); }, still ? 0 : fresh ? 1250 : 800); return true; }
      text = ['Caixa de correio', doors.mail ? 'a primeira carta vem depois de um oi' : 'é por aqui que os ois chegam'];
    }
    tagged = key; talks++;
    const pet = petOf(key), flower = garden?.find(f => key === `flor:${f.id}`), step = Amizade.STEPS.find(s => s.key === key);
    write(...text || (pet ? [pet.name, petLine(pet.kind, goal, talks)] : key === 'arvore' ? [step.name, `${bond.days} ${bond.days === 1 ? 'dia' : 'dias'} de papo por aqui`] : flower ? [flower.when, `“${flower.text}”`] : key === 'enfeite' ? decor(season, talks) : key === 'capsula' ? capsuleLine(dug) : key === 'pique' ? [laid.name, laid.when] : key === 'placa' ? town : feast(key, soon) || [step.name, step.more]));
    sound(note);
    return true;
  };
  // Quem está chegando agora descobre que dá pra tocar em tudo. tips: { at, done(novo) }.
  const TIPS = ['Psiu! Toca em mim!', 'Toca num cantinho pra ver de perto!', 'Toca na minha casa pra entrar!'];
  const tip = wait => { clearTimeout(tipTimer); if (tips && tips.at < TIPS.length) tipTimer = setTimeout(() => { if (tips && !mirror && tagged === -1 && !flying && host.isConnected && !document.hidden && !room && (tips.at !== 1 || things.length)) bubble(TIPS[tips.at], goal < 0.42); }, wait); };
  const learned = at => { clearTimeout(tipTimer); if (tips?.at === at) { tips.at++; tips.done(tips.at); tip(9000); } };
  const showNews = step => showExtra(step.key, [step.news, step.key === 'bicho' ? `${bond.pet.name}, ${bond.pet.species}, ${step.more}` : step.more], 'surpresa');
  // Balãozinho de fala em cima do morador.
  const bubble = (text, low = false) => { hideTag(); tagged = 'morador'; say.textContent = tag.textContent = text; tag.classList.add('talk'); sound('voz', text, low); };
  const talk = () => {
    // No espelho ele não conversa: dá uma voltinha.
    if (mirror) { planet.twirl(); sound('voz', 'Oba!', false); return; }
    hideTag();
    const now = planet.meet();
    bubble(line({ ...now, fresh: goal, birthday: party, soon, today: chatted && (night ? 'noite' : 'dia'), capsule: dug && (dug.ready ? 'pronta' : 'fechada'), picnic: laid && (laid.days ? 'logo' : 'hoje'), post: mail === 'nova', named: !!town, near: around }, talks++), now.low);
  };
  // Entrar: a câmera mergulha na porta e o app troca de página no meio do caminho.
  let knocking = 0;
  const enter = () => { if (room || flying || knocking || !doors.enter) return; hideTag(); learned(2); sound('porta'); planet.knock(); knocking = setTimeout(() => { knocking = 0; if (host.isConnected) doors.enter(); }, still ? 0 : 520); };
  // Põe um balão em cima de um ponto, sem sair da tela. Fala e vontade pendem pro lado contrário da casa, pra não esconder
  // a porta nem a festa; o rabinho continua apontando pra quem fala.
  // dodge: quanto a plaquinha escorrega pro lado pra não tapar o rosto de quem está ali perto, sem largar o que ela nomeia.
  let slide = 0;
  const dodge = (el, at) => {
    const head = planet.spotFriend(0.3), feet = head && planet.spotFriend(0), tall = feet ? feet.y - head.y : 0;
    if (tall < 90) return 0;
    const w = el.offsetWidth, h = el.offsetHeight, r = tall * 0.42, y = head.y + tall * 0.42, top = Math.max(8, at.y - h);
    if (top > y + r || top + h < y - r) return 0;
    const room = w / 2 - 24, need = w / 2 + r - Math.abs(at.x - head.x);
    return need <= 0 ? 0 : Math.min(need, room) * (at.x < head.x ? -1 : 1);
  };
  // under: escreve embaixo do ponto, a partir dessa altura.
  const hang = (el, at, gap, by = 0, under = null) => {
    const w = el.offsetWidth, h = el.offsetHeight, lean = at.house == null ? 0 : Math.max(-1, Math.min(1, at.house * 4 + 0.6));
    const left = Math.max(size.from + gap, Math.min(size.w - size.side - gap - w, at.x + by - w / 2 - lean * (w / 2 - 22))), tail = Math.round(Math.max(18, Math.min(w - 18, at.x - left)));
    el.style.transform = `translate(${left}px, ${under ?? Math.max(gap, at.y - h)}px)`;
    if (el.tail !== tail) el.style.setProperty('--tail', `${el.tail = tail}px`);
  };
  // A vontade do dia fica num balão de pensamento em cima dele. Tocar abre a mensagem pronta.
  // Começa contando o que é e, depois de uns segundos, vira só a figurinha.
  const placeWish = () => {
    const free = want && tagged === -1 && !flying && !mirror && !(tips && tips.at < 1) && performance.now() > wishAt, at = free ? planet.spotFriend(0.345) : null;
    if (at && !wish.classList.contains('on')) { if (!wishTimer) { wish.classList.add('told'); wishTimer = setTimeout(() => wish.classList.remove('told'), 8000); } }
    wish.classList.toggle('on', !!at); planet.hush(!!free);
    if (!at) return;
    hang(wish, at, 6);
  };
  const setWish = next => {
    const same = want && next && want.text === next.text && want.icon === next.icon;
    want = next; if (same) return;
    clearTimeout(wishTimer); wishTimer = 0; wishAt = performance.now() + 1500; wish.classList.remove('told', 'on');
    if (next) { const [i, b] = wish.firstChild.children; i.textContent = next.icon; b.textContent = next.text; wish.setAttribute('aria-label', `Vontade de hoje: ${next.text}. Abrir mensagem pronta`); }
  };
  // Estrela cadente: na primeira de cada visita, quem mora lá avisa.
  planet.onComet = () => { if (!dreaming && !room && !mirror) found('cometa'); if (wished || dreaming || tagged !== -1 || room || mirror || flying || newborn) return; wished = true; bubble(COMET, goal < 0.42); };
  wish.addEventListener('click', () => { sound('toque'); want?.open(); });
  planet.onFrame = () => {
    placeWish();
    if (tagged === -1) return;
    const at = tagged === 'morador' ? planet.spotFriend(0.37) : planet.spot(tagged);
    tag.classList.toggle('on', !!at);
    if (!at) return;
    if (!tagTimer && planet.settled) tagTimer = setTimeout(hideTag, tagged === 'morador' ? 4200 : 7000);
    const by = tagged === 'morador' || room ? 0 : dodge(tag, at);
    slide = still || !tag.slid ? by : slide + (by - slide) * 0.12; tag.slid = true;
    // Lua ou estrela lá no alto: o nome vai embaixo dela, pra não cobrir os botões da página.
    const high = /^(lua|estrela):/.test(tagged) && at.y - tag.offsetHeight < size.head;
    hang(tag, at, 8, slide, high ? planet.spot(tagged, -0.15)?.y : null);
  };
  canvas.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (filming) return; talk(); learned(0); } });
  gestures(canvas, planet, { inPage: true, onTap: i => { if (filming) return; if (mirror) found('voltinha'); else if (petOf(String(i))) found('cafune'); else if (i === 'visita') found('visita'); else if (i !== -1 && i !== 'casa' && i !== 'morador') found(`canto:${String(i).split(':')[0]}`); if (i === 'casa' && !mirror) { enter(); return; } if (mirror || i === 'morador') { talk(); learned(0); } else if (typeof i === 'string') { showExtra(i); learned(1); } else if (i >= 0) { showTag(i); learned(1); } else hideTag(); } });

  let ice = null, resting = false, filming = null;
  const layout = () => {
    // No estúdio do postal o tamanho é o do cartão.
    if (ice) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, css = getComputedStyle(host);
    // Espaço que a página reserva pros textos em volta do planeta.
    const [side, from, head, foot] = ['side', 'from', 'head', 'foot'].map(k => parseFloat(css.getPropertyValue(`--${k}`)) || 0);
    if (!w || !h || (w === size.w && h === size.h && party === size.party && side === size.side)) return;
    size = { w, h, party, side, from, head };
    // Em dia de aniversário sobra espaço em cima pros balões.
    const top = head + (party && !room ? h * 0.08 : 0), bottom = h - foot;
    planet.resize(w, h, { cx: (w - side + from) / 2, cy: (bottom + top) / 2, w: w - side - from, h: bottom - top });
    // Mudar de tamanho apaga a tela, e parado ele não se redesenha sozinho.
    if (resting && key) planet.redraw();
  };
  new ResizeObserver(layout).observe(host);
  // Fora da tela, o planeta para de desenhar e não gasta bateria.
  // Vale o último aviso: 'fora' e 'dentro' podem chegar juntos quando a página abre depressa.
  // resting: tem uma janela aberta na frente; ele espera parado, a não ser que esteja posando pro postal.
  let inView = false;
  const going = () => planet.run((inView && !resting) || !!ice);
  new IntersectionObserver(list => { inView = list.at(-1).isIntersecting; going(); }).observe(host);

  // A legenda conta como está o mundim e, enquanto dura, o que ele está fazendo. Quem ouve a tela recebe só a primeira: a outra muda sozinha.
  let doing = null, about = null;
  const tell = text => { if (caption.textContent === text) return; caption.textContent = text; if (!still) caption.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' }); };
  planet.onDoing = key => { doing = key; if (about && !mirror && !newborn && !flying) tell(doingLine(doing, { ...about, fresh: goal }) || about.mood); };
  const describe = (name, never) => {
    caption.textContent = room ? homeCaption(goal, never, name, night, party) : newborn ? `O mundim de ${name} acabou de nascer!` : describeMood(goal, never, name, night, soon, chatted, laid ? laid.days : null);
    about = { name, never, hour: sky, mood: caption.textContent };
    canvas.setAttribute('aria-label', `${room ? 'Casa' : 'Mundim'} de ${name}. ${caption.textContent}`);
  };

  return {
    host,
    rest(on) { resting = on; going(); },
    // O app pede pra ver o cantinho de um gosto. Devolve se ele existe.
    see(text, gift = false) {
      const i = things.findIndex(t => t.gift === gift && t.all.includes(text));
      if (i >= 0 && !flying) showTag(i);
      return i >= 0;
    },
    // Mostra algo que a amizade construiu ('arvore', 'bicho'...).
    show(key) { return !flying && showExtra(key); },
    // Entrar na casa pelo botão da porta, com a mesma chegada de quem toca nela.
    enter,
    // Foto de uma opção do guarda-roupa no corpo dele. done recebe um canvas.
    dolls: (list, px, done) => planet.dolls(list, px, done),
    // Modo sonho: o planeta gira sozinho, sem dica nem aviso. glimpse leva a câmera até uma coisa, sem balão. Devolve se ela existe.
    dream(on) { if (dreaming === on) return; dreaming = on; hideTag(); planet.dream(on); if (!on) planet.leave(); },
    glimpse(key) {
      hideTag();
      if (!key) { planet.leave(); return true; }
      if (key === 'amigo') { planet.meet(); return true; }
      if (!key.startsWith('gosto:')) return planet.see(key);
      const i = things.findIndex(t => !t.gift && t.all.includes(key.slice(6)));
      if (i >= 0) planet.focus(i);
      return i >= 0;
    },
    // Filme da amizade: o mesmo mundim num dia do passado. shot: { beat, ratio, at } e o que já existia ali. null larga, e o próximo update traz o agora de volta.
    // O que é de hoje (visita, festa, carta) sai de cena. A amizade só é refeita quando ganha degrau ou de meio em meio segundo.
    film(shot) {
      // A plaquinha do filme pede espaço embaixo: o planeta se ajeita na entrada e na saída.
      const fit = () => { size = { w: 0, h: 0, party: false, side: 0, from: 0 }; layout(); };
      if (!shot) { if (filming) { filming = null; flying = false; planet.sway(0); } if (key) fit(); return; }
      if (!filming) {
        filming = { beat: -1, bonded: 0 }; flying = true; party = false; fit(); hideTag(); setWish(null); clearTimeout(newsTimer); clearTimeout(tipTimer); clearTimeout(knocking); knocking = 0;
        planet.back(); planet.sway(0); planet.setGuest(null); planet.setPost(null, true); planet.setBirthday(false); planet.setSoon(null); planet.setCapsule(null); planet.setToday(false, true); planet.setTown(null); planet.setMoons(null);
      }
      // O último quadro de um filme que vai de presente: tudo floresce.
      if (shot.bloom) { if (!filming.bloomed) { filming.bloomed = true; goal = 1; planet.bloom(1); planet.sway(0); sound('flor'); } return; }
      filming.bloomed = false;
      const { beat, ratio, at, season: time, bond: has, garden: beds, born, stars: lit, step } = shot, fresh = beat !== filming.beat;
      goal = freshness(ratio); planet.setFresh(goal); planet.sway(-0.62 * Math.sin(at * Math.PI * 2), 0.78 + 0.22 * Math.min(1, at * 1.15) ** 0.8); planet.setSeason(time);
      if (fresh) { filming.beat = beat; planet.setGarden(beds.length ? beds : null, beds.length ? born : null); planet.setStars(lit); if (step) sound('nasceu'); }
      if (step && fresh ? true : has.days !== filming.days && performance.now() - filming.bonded > 500) { filming.days = has.days; filming.bonded = performance.now(); planet.setBond(has, fresh && step ? step.key : true); }
    },
    // A carta da semana foi lida: a bandeirinha desce.
    setPost(next) { mail = next; planet.setPost(next); },
    // Presente entregue: o morador comemora.
    thank(text = 'Amei o presente!') { if (flying) return; hideTag(); planet.thank(); sound('flor'); bubble(text); },
    // Postal: o planeta posa no cartão (stage, um canvas da página) e a tela de trás fica com a última imagem.
    // onSky recebe as cores do céu e onFrame, a cena pronta pra copiar. film: é o filme, sem pose nem dedo no planeta.
    studio({ stage, w, h, area, hour: at, film = false, onSky, onFrame }) {
      hideTag(); clearTimeout(newsTimer); clearTimeout(tipTimer); flying = false;
      const back = [canvas.width, canvas.height]; let turn = 0;
      ice = Object.assign(make('canvas', 'ice'), { width: back[0], height: back[1] });
      planet.redraw(); ice.getContext('2d').drawImage(canvas, 0, 0); canvas.after(ice); host.classList.add('posing');
      const k = () => w / (stage.clientWidth || w), next = () => { planet.pose(++turn); sound('toque'); };
      planet.run(true); planet.setHour(at); planet.studio({ w, h, area: area(w, h), film, onSky, onFrame: () => onFrame(canvas) });
      if (!film) gestures(stage, { ...planet, drag: (x, y) => planet.drag(x * k(), y * k()), fling: (x, y) => planet.fling(x * k(), y * k()), pick: () => 0 }, { inPage: true, onTap: next });
      if (!film) stage.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
      return {
        hour(h) { planet.setHour(h); }, next,
        enlarge: (a, b, use) => planet.enlarge(a, b, area(a, b), use),
        close() { if (!ice) return; planet.studio(null); ice.remove(); ice = null; host.classList.remove('posing'); size = { w: 0, h: 0, party: false, side: 0, from: 0 }; layout(); planet.redraw(); going(); },
      };
    },
    // Postal numa foto só, pra ir junto da mensagem. Serve com o planeta na tela ou fora dela; use recebe um canvas. Devolve se deu certo.
    postcard({ person, tone, birthday, soon: left = null, bond: has = null, season: time = null, pets: zoo = null, picnic = null }, { w, h, area, hour: at, turn, onSky }, use) {
      const here = host.isConnected;
      if (ice || (here && id !== person.id)) return false;
      hideTag(); clearTimeout(newsTimer); clearTimeout(tipTimer); flying = false;
      if (!here) { planet.run(false); planet.setPost(null, true); planet.show(recipe(person), tone, 1, birthday, { bond: has, season: time, soon: left, look: person.look, pets: drawn(zoo), town: person.world || null, picnic: picnic && left === null ? { kind: picnic.kind, today: !picnic.days } : null }); planet.resize(w, h, area(w, h)); }
      planet.snapshot({ w, h, area: area(w, h), hour: at, turn, onSky }, use);
      if (!here) { id = null; key = ''; things = []; size = { w: 0, h: 0, party: false, side: 0, from: 0 }; }
      return true;
    },
    // Retrato do planeta de um amigo. Só dá certo com o cartão fora da tela.
    photo({ person, tone, ratio, birthday, soon: left = null, bond: has = null, season: time = null, pets: zoo = null }, px) {
      planet.run(false); planet.setPost(null, true); hideTag(); clearTimeout(newsTimer); clearTimeout(tipTimer);
      const image = planet.photo(recipe(person), tone, freshness(ratio), birthday, px, { bond: has, season: time, soon: left, look: person.look, pets: drawn(zoo) });
      id = null; key = ''; things = []; flying = false; size = { w: 0, h: 0, party: false, side: 0, from: 0 };
      return image;
    },
    // birth: a primeira vez que este planeta aparece. newborn: ainda sem conversa contada.
    // ratio: tempo sem conversa / combinado. before: o ratio de antes, quando uma conversa acabou de ser registrada.
    update({ person, name, tone, ratio, never, today = false, birthday, soon: left = null, bond: has = null, bondBefore = null, season: time = null, guest: visitor = null, garden: beds = null, gardenBefore = null, capsule = null, picnic = null, post = null, pets: zoo = null, buried = false, stars: lit = [], moons: satellites = [], near = [], granted = null, wish: next = null, hour = 'dia', clock = null, before = null, birth = false, newborn: fresh = false, tips: lessons = null, mirror: glass = false, home = null, doors: ways = {}, ready = () => {}, onTop = () => {}, sound: play = () => {}, found: tell = () => {} }) {
      setClock(clock); planet.setHour(sky = hour); paint = onTop; sound = play; found = tell; friend = name; night = hour === 'noite'; chatted = today;
      const world = recipe(person), cloth = picnic && left === null ? { kind: picnic.kind, today: !picnic.days } : null, nextKey = tone + (left === null) + !!beds + !!cloth + JSON.stringify(world), to = freshness(ratio), mine = ++turn;
      town = person.world ? [person.world, `é aqui que mora ${name}`] : null; around = near;
      const sameFriend = id === person.id, old = things, look = person.look || null, lookKey = JSON.stringify(look), from = before === null ? null : Math.min(to, freshness(before));
      // Bicho novo: alguém que não estava aqui da última vez.
      const oldPets = sameFriend ? pets || [] : null, came = oldPets && zoo ? zoo.findIndex(p => !oldPets.some(o => o.kind === p.kind && o.name === p.name)) : -1; pets = zoo; petKey = JSON.stringify(drawn(zoo));
      // Lua nova no céu dele: alguém que não girava aqui da última vez.
      const landed = sameFriend && satellites.length > moons.length ? satellites.findIndex(m => !moons.some(o => o.id === m.id)) : -1; moons = satellites; const orbits = moons.map(({ hue, small }) => ({ hue, small }));
      bond = has; season = time; soon = left; garden = beds; const known = gardenBefore || (sameFriend ? sown : null), newer = known && beds?.findLast(f => !known.includes(f.id)), bloomed = newer && { ...newer }, plain = bloomed ? beds.filter(f => f.id !== bloomed.id) : beds; sown = (beds || []).map(f => f.id); dug = capsule; const spread = sameFriend && !laid && !!cloth; laid = cloth && picnic; mail = post; newborn = fresh; tips = lessons; mirror = glass; doors = ways; clearTimeout(knocking); knocking = 0; host.classList.toggle('mirror', mirror); stars = lit; guest = visitor; if (!sameFriend) { starTurn = 0; wished = false; hosted = 0; } setWish(next); clearTimeout(newsTimer); clearTimeout(tipTimer);
      if (!sameFriend) { room = null; roomKey = ''; }
      const step = has && bondBefore && has.level > bondBefore.level ? Amizade.STEPS[has.level - 1] : null, more = has && bondBefore && has.days > bondBefore.days;
      const flora = list => list && list.map(({ id, kind, tint, at }) => ({ id, kind, tint, at }));
      const grow = wait => { planet.setBond(has, step ? step.key : more || null); planet.setGarden(flora(beds), bloomed?.id); planet.setStars(lit, !!granted); planet.setTown(person.world || null); planet.setCapsule(capsule && { ready: capsule.ready }, buried); planet.setPicnic(cloth, spread);
        // Cápsula recém-fechada: a câmera vai ver onde ela ficou.
        if (buried && capsule && !room && !step && !granted) { hideTag(); newsTimer = setTimeout(() => { if (id === person.id && host.isConnected && !room && !mirror && !flying && tagged === -1) showExtra('capsula', ['Cápsula enterrada!', `abre em ${buried}`], 'nasceu'); }, 350); return; }
        // Rolê marcado agora mesmo: a toalha se estende no quintal.
        if (spread && !room && !step && !granted && !bloomed) { hideTag(); newsTimer = setTimeout(() => { if (id === person.id && host.isConnected && !room && !mirror && !flying && tagged === -1) showExtra('pique', ['Toalha estendida!', laid?.when || ''], 'nasceu'); }, 350); return; }
        if (granted && !step) newsTimer = setTimeout(() => { if (id === person.id && host.isConnected && tagged === -1) bubble(granted); }, wait - 700); if (step) newsTimer = setTimeout(() => { if (id === person.id && host.isConnected) { if (room && step.key !== 'bicho') bubble(step.news); else showNews(step); } }, wait);
        // Conversa contada aqui de dentro: a lembrança nova já está na parede.
        else if (room && hung && !granted) newsTimer = setTimeout(() => { if (id === person.id && host.isConnected && room && tagged === -1) { showRoom(hung, 'nasceu', 'Quadro novo na parede!'); hung = null; } }, wait);
        // Conversa anotada: a câmera vai ver a flor nova.
        else if (bloomed && !room && !granted) newsTimer = setTimeout(() => { if (id === person.id && host.isConnected && !room && !mirror && !flying && tagged === -1) showExtra(`flor:${bloomed.id}`, [garden.length > 1 ? 'Nasceu uma lembrança!' : 'Nasceu um jardim de lembranças!', `“${bloomed.text}”`], 'nasceu'); }, wait - 500); };
      const draw = () => {
        const built = key !== nextKey; party = birthday; layout();
        if (key !== nextKey) {
          planet.show(world, tone, from ?? to, birthday, { bond: bondBefore || has, season: time, soon, look, garden: flora(plain), capsule: capsule && !buried ? { ready: capsule.ready } : null, pets: drawn(zoo), town: person.world || null, picnic: cloth, moons: landed < 0 ? orbits : null, keep: sameFriend });
          key = nextKey; worn = lookKey; things = world.things; goal = from ?? to; flying = false; hideTag(); describe(name, never);
          // Gosto novo: o planeta gira pra mostrar o que nasceu.
          const born = sameFriend ? things.findIndex(t => t.all.some(text => !old.some(o => o.gift === t.gift && o.all.includes(text)))) : -1;
          if (born >= 0) showTag(born, 'nasceu');
          if (birth) { sound('nasceu'); planet.birth(() => { if (id === person.id) { sound('flor'); bubble('Oi! Eu moro aqui agora!'); } }); }
        }
        planet.setPost(mail, built);
        planet.setGuest(guest && { id: guest.id, tone: guest.tone, look: guest.look, kinds: guest.kinds, shared: guest.shared, fresh: Math.round(freshness(guest.ratio) * 10) / 10 });
        planet.setPets(drawn(zoo), came); planet.setMoons(orbits, landed);
        // Entrou, saiu ou mudou alguma coisa lá dentro.
        const inKey = home ? JSON.stringify([home.likes, home.gifts, home.frames, home.casa, home.awake, guest?.id, has?.level, time, birthday, left, tone, petKey]) : '';
        if (inKey !== roomKey) {
          const again = !!roomKey && !!home, was = room, news = again && !home.at && !was.at ? (home.frames.length && home.frames[0].text !== was.frames[0]?.text && home.frames.length >= was.frames.length ? 'quadro:0' : home.gifts.length > was.gifts.length ? 'presente:0' : null) : null;
          // Trocou uma peça da decoração: ela chega com um pulinho e o resto fica como estava.
          const keys = again ? Object.keys({ ...was.casa, ...home.casa }).filter(k => was.casa?.[k] !== home.casa?.[k]) : [];
          hideTag(); roomKey = inKey; room = home; hung = news; planet.home(home, again, keys.length ? (keys.length === 1 && PIECES[keys[0]]) || '' : null); size = { w: 0, h: 0, party: false, side: 0, from: 0 }; layout(); goal = from ?? to;
        }
        if (worn !== lookKey) { worn = lookKey; planet.dress(look); }
        if (mirror) hideTag();
        planet.mirror(mirror); planet.setBirthday(birthday); planet.setSeason(time); planet.setSoon(soon);
        // No dia do papo o céu ganha um presente. Se o papo acabou de ser contado, ele espera o recado chegar.
        planet.setToday(today && from === null, built || !today);
        if (from === null) grow(900); else { if (bondBefore) planet.setBond(bondBefore); planet.setStars(granted ? lit.slice(0, -1) : lit); planet.setGarden(flora(plain)); }
        host.classList.remove('new'); ready();
        if (from !== null) {
          goal = to; hideTag();
          if (from < to) planet.setFresh(from);
          flying = true; sound('voo');
          planet.sayHi({ x: (size.w - size.side + size.from) / 2, y: size.h }, () => { if (goal !== to || id !== person.id) return; flying = false; sound('flor'); planet.bloom(to); planet.setToday(today); describe(name, never); grow(2300); });
        } else if (goal !== to) { const up = to > goal + 0.15; goal = to; flying = false; if (up) planet.bloom(to); else planet.setFresh(to); }
        if (!flying) { describe(name, never); if (came >= 0 && !room && !mirror) showExtra(`bicho:${came}`, [`${zoo[came].name} chegou!`, petHello(zoo[came].kind)], 'nasceu'); else if (landed >= 0 && !room && !mirror) showExtra(`lua:${landed}`, [`${moons[landed].name} chegou!`, `lua nova no céu de ${name}`]); else tip(3500); }
        if (resting) planet.redraw();
      };
      id = person.id;
      if (sameFriend) { draw(); return; }
      // Outro amigo: deixa a página aparecer antes de montar o planeta.
      host.classList.add('new'); caption.textContent = ''; canvas.setAttribute('aria-label', `Mundim de ${name}`);
      requestAnimationFrame(() => setTimeout(() => { if (mine === turn) draw(); }));
    },
  };
};
