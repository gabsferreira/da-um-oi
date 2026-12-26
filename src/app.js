(() => {
  const KEY = 'da-um-oi';
  const $ = (s, root = document) => root.querySelector(s);
  const main = $('#main'), dialog = $('#dialog'), toastEl = $('#toast');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const EVERY = [[7, 'Toda semana'], [14, 'A cada 2 semanas'], [30, 'Todo mês'], [60, 'A cada 2 meses'], [90, 'A cada 3 meses'], [180, 'A cada 6 meses'], [365, 'Uma vez por ano'], [0, 'Sem pressa']];
  const VIAS = [['WhatsApp', '💬'], ['Ligação', '📞'], ['Pessoalmente', '🤝'], ['Rede social', '📱'], ['Outro', '✨']];
  const TONES = ['#a9dcc3', '#ffd977', '#bcd3ff', '#ffc4a3', '#dcc8f5', '#c9e07f'];

  // ---------- dados ----------
  let state = { people: [], pending: null }, onDisk = null;
  const load = () => {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch { return; }
    if (!raw) return;
    onDisk = raw;
    try {
      const pending = JSON.parse(raw).pending;
      state = { people: Oi.readBackup(raw), pending: pending && typeof pending.id === 'string' ? pending : null };
    } catch {
      try { localStorage.setItem(`${KEY}-com-erro`, raw); } catch { /* sem espaço */ }
    }
  };
  const save = () => {
    // Quem veio pelo convite mexe só no rascunho: a lista deste aparelho não muda.
    if (call?.kind === 'monta') { keepCall(); return true; }
    try {
      const raw = JSON.stringify({ v: 1, ...state });
      localStorage.setItem(KEY, raw); onDisk = raw;
      if (state.people.length) navigator.storage?.persist?.().catch(() => {});
      return true;
    }
    catch { toast('Não consegui salvar neste navegador. Baixe uma cópia em Ajustes.'); return false; }
  };
  const find = id => (call && call.p.id === id ? call.p : state.people.find(p => p.id === id));

  // ---------- convite ----------
  // call: um mundim que chegou por link. monta: o amigo montando o próprio. chegou: o que ele devolveu, ainda fora da lista.
  // O rascunho sobrevive a recarregar a página, só nesta aba.
  let call = null;
  const CALL_KEY = 'mundim-convite';
  const keepCall = () => { try { const { code, p, note, step, sent } = call; sessionStorage.setItem(CALL_KEY, JSON.stringify({ code, p, note, step, sent })); } catch { /* segue só na memória */ } };
  const calling = () => {
    const [, kind, code] = currentRoute().match(/^(monta|chegou)\/([\w-]+)$/) || [];
    if (!kind) return (call = null);
    if (call?.kind === kind && call.code === code) return call;
    call = null;
    if (kind === 'monta') {
      const got = Convite.asked(code);
      if (!got) return null;
      let old = null;
      try { old = JSON.parse(sessionStorage.getItem(CALL_KEY)); } catch { /* começa do zero */ }
      const p = old?.code === code && Oi.cleanPerson(old.p), kept = p ? { p, note: String(old.note || '').slice(0, Convite.NOTE), step: Number(old.step) || 0, sent: !!old.sent } : { p: got.person, note: '', step: 0, sent: false };
      // Aqui ele nunca está com saudade: é a casa nova dele.
      kept.p.talks = [{ id: 'hoje', date: Oi.today(), via: '', note: '' }];
      return (call = { kind, code, name: got.name, ...kept });
    }
    const got = Convite.given(code);
    if (!got) return null;
    const mine = Convite.target(state.people, got.person), p = Convite.join(structuredClone(mine || { ...got.person, likes: [], look: undefined, birthday: null }), got.person);
    return (call = { kind, code, step: 0, guest: got.person, note: got.note, mine, p, gains: Convite.gains(mine, got.person) });
  };
  const linkTo = path => `${location.origin}${location.pathname}#/${path}`;
  // ---------- cópias ----------
  // Uma por dia, com o céu como estava ao abrir. Outra antes de apagar alguém ou de trocar tudo. Ficam só neste aparelho.
  const COPY_KEY = 'mundim-copia';
  const real = () => state.people.filter(p => !p.sample);
  const copyInfo = () => { try { return JSON.parse(localStorage.getItem(COPY_KEY)) || {}; } catch { return {}; } };
  const noteCopy = more => { try { localStorage.setItem(COPY_KEY, JSON.stringify({ ...copyInfo(), ...more })); } catch { /* sem espaço */ } };
  // Céu vazio com dias guardados: a tela de boas-vindas oferece a volta.
  let hasCopies = false;
  const keepCopy = why => { if (real().length) Cofre.keep(JSON.stringify({ v: 1, people: real() }), why).catch(() => {}); };
  let undoCopy = null, undoAlbum = null, undoStar = false;
  // extra: mais um botão no aviso, { act, label, id, item }.
  const change = (fn, message, extra) => {
    const before = JSON.stringify(state), glued = album;
    fn();
    const ok = save();
    if (ok) paste();
    render();
    if (document.activeElement === document.body) main.focus({ preventScroll: true });
    undoCopy = ok && message ? before : null; undoAlbum = glued; undoStar = rising; rising = false;
    if (ok && message) toast(message, true, extra);
    else if (ok) toastEl.classList.remove('on');
  };
  let toastTimer;
  const toast = (text, undo = false, extra = null) => {
    toastEl.innerHTML = `<span>${esc(text)}</span>${extra ? `<button data-act="${extra.act}" data-id="${extra.id}" data-item="${extra.item}">${extra.label}</button>` : ''}${undo ? '<button data-act="undo">Desfazer</button>' : ''}`;
    toastEl.classList.toggle('two', !!extra && undo); toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), extra && undo ? 9000 : undo ? 7000 : 4500);
  };

  // ---------- álbum ----------
  // As figurinhas ficam só neste aparelho, à parte da lista de amigos.
  const ALBUM_KEY = 'mundim-album', foundEl = $('#found');
  let album = Album.clean(null), popping = [], popTimer = 0;
  const saveAlbum = () => { try { localStorage.setItem(ALBUM_KEY, JSON.stringify(album)); } catch { /* segue só na memória */ } };
  // Cola o que as conversas já contam. Na primeira vez o álbum nasce cheio, sem alarde.
  const paste = (quiet = false) => {
    if (call?.kind === 'monta') return;
    const { store, news } = Album.stick(album, state.people);
    if (!news.length) return;
    album = store; saveAlbum(); if (!quiet) pop(news, 3400);
  };
  // Uma descoberta de quem está mexendo num mundim.
  const discover = kind => {
    if (call) return;
    const { store, news } = Album.touch(album, kind, Oi.today());
    if (store === album) return;
    album = store; saveAlbum(); pop(news);
  };
  // O aviso é uma figurinha que desce do alto e vai embora sozinha. Espera a janela fechar, o passeio acabar e o outro aviso sair: uma novidade por vez.
  const pop = (ids, wait = 1500) => { if (!ids.length) return; popping.push(...ids); popTimer ||= setTimeout(popNow, wait); };
  const popNow = () => {
    if (dialog.open || dream || tour || document.hidden || toastEl.classList.contains('on')) { popTimer = setTimeout(popNow, 1500); return; }
    const list = popping.filter(id => album.fresh.includes(id)); popping = []; popTimer = 0;
    if (!list.length || currentRoute() === 'album') return;
    foundEl.innerHTML = `<a href="#/album">${Album.art(list[0])}<span><b>Figurinha nova!</b>${Album.of(list[0]).name}${list.length > 1 ? ` e mais ${list.length - 1}` : ''}</span></a>`;
    foundEl.classList.add('on'); Som.play('nasceu');
    popTimer = setTimeout(() => { foundEl.classList.remove('on'); popTimer = popping.length ? setTimeout(popNow, 900) : 0; }, 5000);
  };

  // ---------- textos ----------
  const tone = p => TONES[[...p.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length];
  const face = (p, cls = '') => {
    const wait = held.has(p.id), pic = !wait && pics.get(picKey(p)), old = !pic && lastPics.get(p.id);
    if (pic) lastPics.set(p.id, pic);
    return `<span class="face ${cls}${pic ? ' pic' : old ? ' old' : ''}" data-pic="${p.id}" style="--tone:${tone(p)}" aria-hidden="true">${pic || old ? `<img src="${pic || old}" alt="">` : esc(Oi.initials(p.name))}</span>`;
  };
  const initialsFace = p => `<span class="face big" style="--tone:${tone(p)}" aria-hidden="true">${esc(Oi.initials(p.name))}</span>`;
  // Dois Betos no céu: aí o sobrenome ajuda.
  const nick = p => { const first = Oi.firstName(p.name); return state.people.some(q => q !== p && Oi.firstName(q.name) === first) ? Oi.shortName(p.name) : first; };
  const dayMonth = iso => `${Number(iso.slice(8))} de ${Oi.MONTHS[Number(iso.slice(5, 7)) - 1]}`;
  const fullDate = iso => `${dayMonth(iso)}${iso.slice(0, 4) === Oi.today().slice(0, 4) ? '' : ` de ${iso.slice(0, 4)}`}`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const span = days => days < 60 ? plural(days, 'dia', 'dias') : days < 730 ? `${Math.round(days / 30.4)} meses` : `${Math.floor(days / 365)} anos`;
  const ago = days => days === null ? 'sem registro' : days === 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${span(days)}`;
  // Longe demais, conta de dias não diz nada: vira meses.
  const away = n => n < 60 ? until(n) : `em ${Math.round(n / 30.4)} meses`;
  // Festa que acabou de passar conta mais que a do ano que vem.
  const bornLine = (p, b) => { const x = Oi.lastBirthday(p.birthday, Oi.today()), age = b.turning && b.turning - 1; return x.daysAgo > 0 && x.daysAgo <= 7 ? `Aniversário ${dayMonth(x.date)}, foi ${x.daysAgo === 1 ? 'ontem' : `há ${x.daysAgo} dias`}${age > 0 ? `. Fez ${plural(age, 'ano', 'anos')}` : ''}.` : `Aniversário ${dayMonth(b.date)}, ${away(b.inDays)}${b.turning ? `. Faz ${plural(b.turning, 'ano', 'anos')}` : ''}.`; };
  const until = n => n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`;
  const CALM_HINT = '<p class="hint unhurried">Sem avisos de saudade. Aniversário e lembretes continuam.</p>';
  const everyText = n => (EVERY.find(e => e[0] === n)?.[1] || (n === 1 ? 'Todo dia' : `A cada ${n} dias`)).toLowerCase();
  const icon = like => `<i aria-hidden="true">${Gostos.of(like).icon}</i>`;
  const LINK = /(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)])/;
  // Link comprido vira o nome da coisa ou do site: clicável nas listas, só o nome no meio de um texto.
  const site = (url, text) => Guarda.label(url, text.trim() === url);
  const linkify = text => text.split(LINK).map((s, i) => i % 2 ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(site(s, text))}</a>` : esc(s)).join('');
  const short = text => text.split(LINK).map((s, i) => i % 2 ? site(s, text) : s).join('');
  const giftIdeas = p => p.gifts.filter(g => !g.done).map(g => short(g.text));
  const hint = p => Gostos.gifts(p.likes, p.gifts.map(g => g.text))[0]?.text;

  // ---------- planeta do amigo ----------
  // O 3D fica num arquivo à parte, baixado na primeira vez que alguém abre um amigo. Sem ele, o app segue igual.
  let world = null, worldLoading = null, worldOff = false;
  const talkedFrom = new Map();
  const loadWorld = () => worldLoading ||= new Promise((ok, no) => {
    const s = Object.assign(document.createElement('script'), { src: 'planeta.js?v=/*PLANET*/', onload: ok, onerror: () => { s.remove(); worldLoading = null; no(new Error('planeta.js')); } });
    document.head.append(s);
  }).then(() => { try { world = Planetinha.create(); } catch (e) { worldOff = true; throw e; } });
  // Dentro de casa: as lembranças viram quadros, os gostos e os presentes dados vão pra estante.
  // hall.at: a leva de quadros que está na parede. back: entrou pelo mundim, então sair é voltar.
  const WALL = 6, SHELF = 4, SPARKS = ['💛', '✨', '🌈', '😄', '💬'];
  let hall = { id: null, at: 0, back: false };
  const homeOf = p => {
    const all = Amizade.memories(p).map(m => { const { icon } = Gostos.of(m.note); return { icon: icon === '💛' ? SPARKS[m.note.length % SPARKS.length] : icon, when: `${Number(m.date.slice(8))} ${Oi.MONTHS[Number(m.date.slice(5, 7)) - 1].slice(0, 3)}`, long: fullDate(m.date), text: short(m.note) }; });
    const at = hall.id === p.id && hall.at * WALL < all.length ? hall.at : 0, given = p.gifts.filter(g => g.done).sort((a, b) => ((a.doneAt || '') < (b.doneAt || '') ? 1 : -1));
    return { at, casa: p.casa || null, pages: Math.ceil(all.length / WALL), frames: all.slice(at * WALL, (at + 1) * WALL), likes: p.likes.slice(0, SHELF).map(t => ({ kind: Gostos.of(t).kind, text: short(t) })), gifts: given.slice(0, SHELF).map(g => ({ kind: Gostos.of(g.text).kind === 'placa' ? 'presente' : Gostos.of(g.text).kind, text: short(g.text) })) };
  };
  // buried: a cápsula que acabou de ser fechada, pra câmera ir ver onde ela ficou.
  let buried = null;
  // Quem está de visita hoje. No mundim que acabou de nascer e no espelho, ninguém aparece.
  const visitOf = p => (guide || place().dress ? null : Visitas.of(p, state.people, Oi.today()));
  const visitor = p => { const v = visitOf(p), q = v?.person; return v && { id: q.id, name: nick(q), tone: tone(q), look: q.look || null, ratio: Oi.status(q, Oi.today()).ratio, kinds: [...new Set(q.likes.map(l => Gostos.of(l).kind))].filter(k => k !== 'placa').slice(0, 6), shared: v.kinds.filter(k => k !== 'placa'), why: v.why, text: v.text }; };
  const visitRow = p => { const v = worldOff ? null : visitOf(p), q = v?.person; return q ? `<div class="visit"><button type="button" data-act="show" data-key="visita">${face(q)}<span><b>${esc(nick(q))}</b> ${v.why === 'role' ? 'chegou pro rolê' : 'está de visita hoje'}</span></button><a href="#/p/${q.id}" aria-label="Ir pro mundim de ${esc(nick(q))}" title="Ir pro mundim de ${esc(nick(q))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a></div>` : ''; };
  // ---------- cartas ----------
  // Quem mora no mundim escreve uma por semana. Aqui fica só o número da última que você abriu de cada um.
  const LETTERS_KEY = 'mundim-cartas';
  let letters = {};
  try { letters = Carta.clean(JSON.parse(localStorage.getItem(LETTERS_KEY))); } catch { /* começa sem nenhuma lida */ }
  const postOf = p => (guide || call ? null : Carta.state(letters, p, Oi.today()));
  const mailRow = p => (postOf(p) === 'nova' ? `<div class="visit post"><button type="button" data-act="letter" data-id="${p.id}">${Album.art('carta')}<span>Chegou <b>carta</b> do mundim</span></button></div>` : '');
  const letterDialog = p => {
    const now = Oi.today(), c = Carta.of(p, now, [...Fios.know(state.people).get(p.id).keys()].map(id => nick(find(id)))), n = esc(nick(p));
    if (!c) return;
    const first = Carta.state(letters, p, now) === 'nova';
    if (first) {
      letters = Carta.open(letters, p, now); try { localStorage.setItem(LETTERS_KEY, JSON.stringify(letters)); } catch { /* segue só na memória */ }
      Som.play('surpresa'); render(); discover('carta');
    }
    const line = it => (typeof it === 'string' ? esc(it) : `Reli o que você anotou em ${fullDate(it.date)}: “${linkify(it.memory)}”. Guardo essa com carinho.`);
    open('Carta do mundim', `<div class="stackd unfold missive ${first ? 'fresh' : ''}" style="--tone:${tone(p)}">
      <div class="paper"><span class="stamp" aria-hidden="true">${face(p)}</span><p class="soft">${dayMonth(c.date)}</p><p>${esc(c.hello)}</p>${c.body.map(it => `<p>${line(it)}</p>`).join('')}<p>Fiquei com uma pergunta pra ${n}: “${esc(c.ask)}”</p><p class="bye">Com carinho,<br>quem mora no mundim de ${n}</p><p class="ps">P.S.: ${esc(c.ps)}</p></div>
      <p class="soft lived">A carta é do mundim. A pergunta, você pode fazer pra ${n} de verdade.</p>
      <div class="row"><button class="btn" data-act="message" data-id="${p.id}" data-kind="carta">Perguntar pra ${n}</button><button class="btn quiet" data-act="close">Guardar a carta</button></div></div>`);
  };
  // A estrela que cai nas nuvens: uma ideia por dia de um jeito diferente de dar um oi.
  const STAR_KEY = 'mundim-estrela';
  let fallen = null, wisher = { day: '', at: 0 }, rising = false, fell = '';
  try { fallen = Estrela.clean(JSON.parse(localStorage.getItem(STAR_KEY))); } catch { /* hoje ela cai de novo */ }
  const saveStar = next => { fallen = next; try { localStorage.setItem(STAR_KEY, JSON.stringify(fallen)); } catch { /* segue só na memória */ } };
  const STAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="body" d="M24 4.500c1.500 0 2.500 1 3.300 2.600l4.200 8.600 9.400 1.400c3.500.5 4.700 3.800 2.200 6.200l-6.800 6.700 1.600 9.400c.6 3.500-2.200 5.400-5.300 3.800L24 38.800l-8.600 4.400c-3.100 1.600-5.900-.3-5.300-3.800l1.600-9.400-6.800-6.700c-2.500-2.400-1.300-5.700 2.200-6.200l9.400-1.400 4.200-8.600c.8-1.600 1.800-2.600 3.300-2.600Z"/><g class="eyes"><circle cx="18.500" cy="24" r="2"/><circle cx="29.500" cy="24" r="2"/><path d="M20.500 28.500q3.500 3.200 7 0"/></g><circle class="cheek" cx="14.500" cy="28" r="2.200"/><circle class="cheek" cx="33.500" cy="28" r="2.200"/></svg>';
  // Ela cai do lado que tem mais espaço, longe dos planetas de qualquer parte do passeio.
  const roomy = (points, w, size) => { const side = x => Math.min(...points.map(q => Math.hypot(q.x - x, q.y + size / 2 - points.floor))), off = Math.min(w * 0.31, 230); return side(w / 2 - off) > side(w / 2 + off) ? 'left' : ''; };
  const fallenView = side => {
    const at = guide || call ? null : Estrela.state(fallen, state.people, Oi.today());
    if (!at) return '';
    if (at === 'ceu') { return `<i class="fallen ceu ${side} ${rising ? 'rise' : ''}" aria-hidden="true">${STAR}</i>`; }
    // Ela cai uma vez só. Nas outras visitas do dia já está descansando na nuvem.
    const drop = at === 'caida' && fell !== Oi.today(); if (drop) fell = Oi.today();
    return `<button type="button" class="fallen ${at} ${side} ${drop ? 'drop' : ''}" data-act="fallen" aria-label="${at === 'caida' ? 'Caiu uma estrelinha nas nuvens. Ver a ideia de hoje' : 'Rever a ideia da estrelinha de hoje'}">${STAR}</button>`;
  };
  const starDialog = () => {
    const now = Oi.today(), it = Estrela.idea(now), crew = Estrela.crew(state.people, now);
    if (!crew.length) return;
    if (wisher.day !== now) wisher = { day: now, at: 0 };
    const p = crew[wisher.at % crew.length], n = esc(nick(p)), fresh = Estrela.state(fallen, state.people, now) === 'caida';
    if (fresh) { saveStar({ date: now, home: false }); Som.play('surpresa'); render(); $('.fallen')?.focus({ preventScroll: true }); discover('caida'); }
    open('Caiu uma estrelinha', `<div class="stackd starfall ${fresh ? 'fresh' : ''}">
      <div class="idea-star"><span class="lamp">${STAR}</span><p class="soft">A ideia de hoje é:</p><h3><i aria-hidden="true">${it.icon}</i> ${it.title}</h3><p>${it.how}</p></div>
      <div class="aim" style="--tone:${tone(p)}">${face(p)}<p>Que tal pra <b>${n}</b>?</p>${crew.length > 1 ? '<button type="button" class="btn quiet small" data-act="fallen-next">Outra pessoa</button>' : ''}</div>
      <div class="row"><button class="btn" data-act="message" data-id="${p.id}" data-kind="estrela">Escrever pra ${n}</button><button class="btn quiet" data-act="close">Agora não</button></div>
      <p class="soft fate">Se virar um oi, ela volta pro&nbsp;céu. Se não, amanhã cai outra.</p></div>`);
  };
  // ---------- carona: quem passa pelo céu em dia de festa ----------
  const RIDES = { treno: '<svg viewBox="0 0 132 60" aria-hidden="true"><path d="M4 41q-1 10 8 10h38q9 0 11-8" fill="none" stroke="#ffd36b" stroke-width="3" stroke-linecap="round"/><path d="M18 42v8M44 42v8" stroke="#ffd36b" stroke-width="2.600"/><path d="M21 21c-7-9 3-16 9-12 7-6 17 2 12 12Z" fill="#8fd39a"/><rect x="38" y="11" width="13" height="13" rx="2.500" fill="#7fb4ff"/><path d="M44.500 11v13M38 17h13" stroke="#fff" stroke-width="2"/><path d="M8 17c-3-1-6 1-5 5l4 15c1 4 4 6 8 6h32c9 0 14-7 13-17 0-3-4-3-5 0-1 5-4 6-9 6H25c-8 0-9-13-17-15Z" fill="#e2465a"/><path d="M12 33q2 5 7 5h28" fill="none" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/><path d="M59 25q16 8 31 2" fill="none" stroke="#fff" stroke-width="1.600" opacity=".85"/><g stroke="#8a5a3c" stroke-width="4" stroke-linecap="round"><path class="leg" d="M86 38l-9 9M91 39l-3 12"/><path class="leg two" d="M106 38l9 8M102 39l4 12"/></g><path d="M80 32q-1-9 12-9h8c3 0 4-2 6-7l8 3-3 15c-2 6-6 7-11 7H90c-6 0-9-3-10-9Z" fill="#a9714d"/><path d="M81 29q-6-4-6 2 2 4 6 3Z" fill="#fff"/><ellipse cx="114" cy="17" rx="9" ry="6.500" fill="#a9714d"/><path d="M106 13q-7-2-6-6 6-1 8 4Z" fill="#8a5a3c"/><path d="M109 11C104 6 105 2 104 0M106 6q-4 0-6-3M112 10c-1-4 2-6 2-10M113 5q4 0 5-3" fill="none" stroke="#6d4630" stroke-width="2.200" stroke-linecap="round"/><circle cx="114" cy="15" r="1.700" fill="#2c1a12"/><circle class="nose" cx="123" cy="18" r="3.400" fill="#ff4d5e"/><path d="M104 24l9 3" stroke="#e2465a" stroke-width="3" stroke-linecap="round"/></svg>', balao: '<svg viewBox="0 0 64 84" aria-hidden="true"><path d="M20 48l6 20M44 48l-6 20" stroke="#fff" stroke-width="1.800" opacity=".9"/><path d="M32 3c17 0 27 11 27 25 0 13-12 20-17 25H22C17 48 5 41 5 28 5 14 15 3 32 3Z" fill="#ff8fb3"/><path d="M32 3c8 0 13 11 13 25 0 13-6 20-8 25H27c-2-5-8-12-8-25C19 14 24 3 32 3Z" fill="#ffd36b"/><g fill="#4a2a12"><circle cx="27" cy="27" r="2.200"/><circle cx="37" cy="27" r="2.200"/></g><path d="M28.500 32q3.500 3.500 7 0" fill="none" stroke="#4a2a12" stroke-width="2" stroke-linecap="round"/><rect x="23" y="66" width="18" height="14" rx="4" fill="#a9714d"/><path d="M23 71h18" stroke="#8a5a3c" stroke-width="2"/></svg>' };
  const rideNow = () => (guide || call || !state.people.length ? null : Carona.of(Oi.today()));
  // O desenho passa voando pra quem toca na tela. O botão embaixo do céu faz a mesma coisa, sem pressa.
  const rideView = () => { const it = rideNow(); return it ? `<div class="ride ${it.key}" aria-hidden="true"><button type="button" tabindex="-1" data-act="ride">${RIDES[it.key]}</button></div>` : ''; };
  const rideDialog = () => {
    const now = Oi.today(), it = Carona.of(now), g = it && Carona.gift(state.people, now);
    if (!g) return;
    const p = g.person, n = esc(nick(p)), hug = g.kind === 'abraco';
    Som.play('surpresa'); discover('carona');
    open(it.title, `<div class="stackd parcel"><div class="wrap" aria-hidden="true">${Album.art('carona')}</div>
      <p class="soft">${hug ? 'Dentro tinha' : `Dentro tinha uma lembrança de ${fullDate(g.date)}, ${g.kind === 'presente' ? `quando você deu pra ${n}` : `com ${n}`}:`}</p><h3>${hug ? `um abraço pra entregar pra ${n}` : esc(short(g.text))}</h3>
      <div class="aim" style="--tone:${tone(p)}">${face(p)}<p>${hug ? 'Um oi já serve de embrulho.' : `Será que <b>${n}</b> também lembra?`}</p></div>
      <div class="row"><button class="btn" data-act="message" data-id="${p.id}" data-kind="overdue">Escrever pra ${n}</button><a class="btn quiet" href="#/p/${p.id}">Visitar o mundim</a></div></div>`);
  };
  // Os bichos de verdade, já com a cor da pelagem.
  const petsOf = p => p.pets?.map(b => ({ kind: b.kind, name: b.name, cor: Bichos.hex(b) })) || null;
  // O que todo mundim mostra, no cartão do amigo e no modo sonho.
  // As luas que giram no céu do mundim: nome, laço e a festa, se tiver.
  const moonsOf = p => (p.moons || []).map(m => { const inDays = m.birthday ? Oi.nextBirthday(m.birthday, Oi.today()).inDays : null; return { id: m.id, name: m.name, hue: Luas.hue(m), small: m.kind === 'cria', text: [Luas.label(m), inDays === null ? '' : inDays ? `festa em ${m.birthday.d} de ${Oi.MONTHS[m.birthday.m - 1]}` : 'hoje é a festa!'].filter(Boolean).join(', ') || `gira em volta de ${Oi.firstName(p.name)}` }; });
  // A vizinhança, pro morador ter do que falar: quem faz festa hoje, quem anda quietinho.
  const nearOf = p => Fios.circle(Fios.know(state.people), p.id).near.map(({ id, kin }) => ({ q: find(id), kin })).filter(it => it.q).map(({ q, kin }) => ({ id: q.id, name: nick(q), ...(kin && { kin }), mood: partyToday(q) ? 'festa' : freshOf(Oi.status(q, Oi.today()).ratio) < 0.42 ? 'quieto' : '' }));
  const sceneOf = (p, s = Oi.status(p, Oi.today())) => {
    const bed = Jardim.bed(p);
    return { person: p, name: Oi.firstName(p.name), tone: tone(p), ratio: s.ratio, never: s.days === null, today: s.days === 0, birthday: partyToday(p), soon: soon(p), season: season(), bond: Amizade.of(p), guest: visitor(p), pets: petsOf(p),
      garden: bed.length ? bed.map(f => ({ ...f, when: fullDate(f.date), text: short(f.note) })) : null, stars: Vontades.granted(p).map(g => ({ text: g.text, when: dayMonth(g.date) })), moons: moonsOf(p), near: nearOf(p), sound: Som.play, onTop: paintBar, clock: () => Fuso.hourOf(p) };
  };
  const showWorld = p => {
    const slot = $('.world');
    if (!slot) return;
    if (place().home) discover('entrar'); else if (hour(p) === 'noite') discover('noite');
    if (Fuso.at(p)?.gap) discover('fuso');
    endStudio();
    if (!world) {
      loadWorld().then(() => { const now = shownPerson(); if (now) showWorld(now); }).catch(e => {
        if (!slot.isConnected) return;
        console.warn(e);
        // Sem o planeta, o topo vira só céu: o nome não pode ficar embaixo da barra. Se foi falta de internet, na próxima visita ele tenta de novo.
        if (worldOff) render(); else { const slot = $('.world'); if (slot) { slot.outerHTML = band(''); toast('O planetinha não abriu agora. Com internet, ele volta.'); } }
        if (place().more) location.replace(`#/p/${place().id}`);
      });
      return;
    }
    if (world.host.parentElement !== slot) $('.space', slot).after(world.host);
    const born = guide?.id === p.id && !guide.born, newborn = guide?.id === p.id && guide.last === undefined && guide.step < 2 && !p.talks.length;
    if (born) guide.born = true;
    const s = Oi.status(p, Oi.today()), { ratio: before = null, bond: bondBefore = null, garden: gardenBefore = null, wish: granted = null } = talkedFrom.get(p.id) || {}, wish = guide || place().more ? null : Vontades.of(p, Oi.today());
    const cap = guide ? null : Capsula.shown(p, Oi.today()), fresh = buried?.id === p.id && buried.when;
    talkedFrom.delete(p.id); buried = null;
    world.dream(false);
    world.update({ ...sceneOf(p, s), bondBefore, gardenBefore, buried: fresh || false,
      capsule: cap && { ready: cap.state === 'pronta', when: fullDate(cap.open), more: cap.more }, post: postOf(p), picnic: guide ? null : picnicOf(p),
      ratio: newborn ? 0.3 : s.ratio, today: s.days === 0 && call?.kind !== 'monta', newborn, birth: born, tips: guide ? null : lesson, before, hour: hour(p),
      found: discover, granted, wish: wish && { ...wish, open: () => messageDialog(p, 'overdue') },
      mirror: atMirror(), home: place().home ? { ...homeOf(p), awake: place().decor } : null, doors: call ? {} : { capsule: () => { const q = shownPerson(), c = q && Capsula.shown(q, Oi.today()); if (c?.state === 'pronta' && !dialog.open) capsuleDialog(q, c.id); }, mail: () => { const q = shownPerson(); if (q && !dialog.open) letterDialog(q); }, rack: place().decor ? openRack : null, enter: () => { location.hash = `#/p/${p.id}/casa`; }, dress: () => { location.hash = `#/p/${p.id}/vestir`; } },
      ready: () => { hangTiles(); const slot = $('.world'); if (!slot) return; const wait = $('.wait', slot); setTimeout(() => slot.classList.remove('waking'), 700); if (wait) { wait.classList.add('gone'); setTimeout(() => wait.remove(), 500); } } });
  };

  // Dicas de toque: cada uma aparece até a pessoa fazer aquilo uma vez.
  const TIPS_KEY = 'mundim-dicas';
  const lesson = { at: 0, done(n) { try { localStorage.setItem(TIPS_KEY, n); } catch { /* sem espaço */ } } };
  try { lesson.at = Number(localStorage.getItem(TIPS_KEY)) || 0; } catch { /* segue do começo */ }

  // ---------- retratos ----------
  // Foto pequena do planeta de cada amigo, guardada neste aparelho. Enquanto não fica pronta, aparecem as iniciais.
  const PICS = 'mundim-retratos', PIC_SIZE = 256;
  // lastPics: o último retrato de cada um, que segura o lugar até o novo ficar pronto. held: quem espera o aviãozinho chegar.
  const pics = new Map(), lastPics = new Map(), frames = new Map();
  let held = new Set();
  const digest = text => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of text) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const partyToday = p => Oi.nextBirthday(p.birthday, Oi.today())?.inDays === 0;
  // Dias que faltam pra festa, só na última semana.
  const soon = p => Oi.partyIn(p.birthday, Oi.today());
  const season = () => Festas.of(Oi.today());
  const picKey = p => `/*PLANET*/-${digest(JSON.stringify([season(), Math.min(24, Amizade.of(p).days), p.id, p.likes, giftIdeas(p), Math.round(Math.min(2, Oi.status(p, Oi.today()).ratio) * 6), soon(p), ...(p.look ? [p.look] : []), ...(p.pets || [])]))}`;
  const picBox = () => (window.caches ? caches.open(PICS).catch(() => null) : Promise.resolve(null));
  const wanted = new Set();
  let shooting = false;
  const showPic = p => {
    const url = pics.get(picKey(p));
    if (!url || held.has(p.id)) return;
    lastPics.set(p.id, url);
    for (const el of document.querySelectorAll(`.face[data-pic="${p.id}"]:not(.pic)`)) { el.innerHTML = `<img src="${url}" alt="">`; el.classList.add('pic', el.classList.contains('old') ? 'bloom' : 'fresh'); el.classList.remove('old'); }
  };
  // Pega o retrato que já estava guardado no aparelho. É na hora.
  const recall = async (box, key) => {
    if (pics.has(key)) return true;
    const r = await box?.match(`retrato/${key}`);
    if (!r) return false;
    frames.set(key, r.headers.get('x-frame'));
    pics.set(key, URL.createObjectURL(await r.blob()));
    return true;
  };
  const shoot = async () => {
    if (shooting) return;
    shooting = true;
    try {
      // later: quem ainda não tem foto e precisa esperar o planeta grande ficar livre. Os outros não esperam junto.
      const box = await picBox(), later = new Set();
      // Os guardados entram todos juntos. Só os que faltam esperam a vez de tirar a foto.
      await Promise.all([...wanted].map(async id => { const p = find(id); if (p && await recall(box, picKey(p))) { wanted.delete(id); showPic(p); } }));
      for (let id; (id = [...wanted].find(q => !later.has(q)));) {
        const p = find(id);
        if (!p) { wanted.delete(id); continue; }
        const key = picKey(p);
        if (!await recall(box, key)) {
          await loadWorld();
          if (world.host.isConnected || shownPerson() || dream) { later.add(id); continue; }
          // O céu nunca para de se mexer, então quase não sobra folga: espera um respiro curto e segue.
          await new Promise(ok => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 140 }) : setTimeout(ok, 40)));
          const shot = world.photo({ person: p, tone: tone(p), ratio: Oi.status(p, Oi.today()).ratio, birthday: partyToday(p), soon: soon(p), bond: Amizade.of(p), season: season(), pets: petsOf(p) }, PIC_SIZE);
          const blob = await new Promise(ok => shot.toBlob(ok, 'image/webp', 0.9));
          frames.set(key, shot.frame);
          box?.put(`retrato/${key}`, new Response(blob, { headers: { 'x-frame': shot.frame } })).catch(() => {});
          pics.set(key, URL.createObjectURL(blob));
        }
        wanted.delete(id);
        showPic(p);
      }
      if (later.size) return;
      // Joga fora os retratos que não valem mais.
      const keep = new Set(state.people.map(p => picKey(p)));
      for (const r of await box?.keys() || []) if (!keep.has(r.url.split('/').pop())) box.delete(r);
      clearTimeout(aheadTimer); aheadTimer = setTimeout(ahead, 1500);
    } catch (e) { console.warn(e); } finally { shooting = false; }
  };
  // Com a tela parada, adianta o retrato de quem ainda não apareceu, um por vez: quando a pessoa chegar no mundim ou no céu de alguém, eles já estão lá.
  let aheadTimer = 0;
  const ahead = () => {
    if (shooting || wanted.size || document.hidden || dream || tour || shownPerson() || dialog.open) return;
    const p = state.people.slice(0, 60).find(q => !pics.has(picKey(q)));
    if (p) { wanted.add(p.id); shoot(); }
  };
  const onScreen = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { onScreen.unobserve(e.target); wanted.add(e.target.dataset.pic); }
    if (wanted.size && !worldOff) shoot();
  }, { rootMargin: '200px' });
  const askPics = () => { onScreen.disconnect(); wanted.clear(); for (const el of document.querySelectorAll('.face[data-pic]:not(.pic)')) onScreen.observe(el); };

  // ---------- gavetas ----------
  // drawers: as que ficaram abertas da última vez. Valem pra todo mundim, então quem usa sempre a mesma não abre de novo.
  const DRAWERS_KEY = 'mundim-gavetas';
  let drawers = []; try { drawers = Gaveta.clean(JSON.parse(localStorage.getItem(DRAWERS_KEY))); } catch { /* todas fechadas */ }
  const fold = (key, html, hint = '', now = false) => Gaveta.fold(key, html, { hint, open: now || drawers.includes(key) });
  const pullDrawer = (key, on) => { drawers = Gaveta.clean(on ? [...drawers, key] : drawers.filter(k => k !== key)); try { localStorage.setItem(DRAWERS_KEY, JSON.stringify(drawers)); } catch { /* vale só agora */ } };
  // Quem chega por um atalho encontra a gaveta certa já aberta, sem mudar o costume de ninguém.
  const unfold = el => { const inner = el.querySelector(':scope > .fold'); if (inner) inner.open = true; for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; };

  // ---------- telas ----------
  const gist = r => r.about ? `Perguntar como ficou: “${esc(r.about)}”` : `“${esc(r.text)}”`;
  const agendaCard = it => {
    const p = it.person, n = esc(nick(p));
    const text = {
      birthday: () => [`Hoje é aniversário de ${n}!`, it.turning ? `Faz ${plural(it.turning, 'ano', 'anos')}` : 'Manda um parabéns'],
      belated: () => [`O aniversário de ${n} foi ${it.daysAgo === 1 ? 'ontem' : `há ${it.daysAgo} dias`}`, 'Ainda dá tempo de mandar parabéns'],
      reminder: () => [`Mensagem pra ${n}`, `${it.date < Oi.today() ? `Era pra ${esc(dayMonth(it.date))}: ` : ''}${gist(it.reminder)}`],
      meet: () => (it.plan.days === 0 ? [`${it.plan.icon} ${esc(it.plan.name)} com ${crewOf(it.crew)}, hoje`, it.plan.time ? `Às ${it.plan.time}. Divirtam-se!` : 'É hoje. Divirtam-se!'] : [`${it.plan.icon} ${esc(it.plan.name)} com ${crewOf(it.crew)}: rolou?`, `Era ${it.plan.days === -1 ? 'ontem' : `dia ${dayMonth(it.date)}`}`]),
      capsule: () => [`A cápsula pra ${n} abriu!`, `Um recado seu, de ${fullDate(it.capsule.made)}`],
      overdue: () => [it.days === null ? `Nenhuma conversa com ${n} ainda` : `${span(it.days)} sem falar com ${n}`, `Combinado: ${everyText(p.every)}`],
    }[it.kind]();
    const rid = it.reminder ? ` data-rid="${it.reminder.id}"` : '', wish = it.kind === 'overdue' ? Vontades.of(p, Oi.today()) : null;
    const d = `data-id="${p.id}" data-kind="${it.kind}"${rid}`;
    return `<li class="card ${it.kind === 'birthday' ? 'party' : it.kind === 'capsule' ? 'opens' : ''}">
      <div class="who">${face(p)}<div><h3>${text[0]}</h3><p class="soft">${text[1]}</p>${wish ? `<p class="wants"><i aria-hidden="true">${wish.icon}</i><span class="sr">Vontade de hoje: </span>${esc(wish.text)}</p>` : ''}</div></div>
      <div class="row">${it.kind === 'capsule' ? `<button class="btn small" data-act="capsule-open" data-id="${p.id}" data-item="${it.capsule.id}">Abrir a cápsula</button></div></li>` : it.kind === 'meet' ? `${meetTools(p, it.plan, 'small', it.crew)}</div></li>` : `<button class="btn small" data-act="message" ${d}${sendName(p, it.reminder ? '' : it.kind, it.kind === 'overdue' ? 'Mandar um oi' : it.kind === 'reminder' ? 'Mandar mensagem' : 'Dar parabéns')}</button>
      ${it.stale ? `<button class="btn quiet small" data-act="let-go" ${d}>Deixar pra lá</button>` : `<button class="btn quiet small" data-act="talked" ${d}>Já falei</button>`}
      ${it.kind === 'overdue' || it.kind === 'belated' ? `<button class="btn plain small" data-act="snooze" ${d}>Amanhã</button>` : ''}</div></li>`}`;
  };
  // O que dá pra fazer com um rolê marcado: antes do dia, chamar; no dia e depois, contar que rolou.
  const crewOf = crew => listed(crew.map(q => esc(nick(q))));
  const meetTools = (p, plan, small = '', crew = [p]) => {
    const d = `data-id="${p.id}"`, b = (act, text, cls) => `<button class="btn ${cls} ${small}" data-act="${act}" ${d}>${text}</button>`, ask = cls => crew.slice(0, 4).map((q, i) => `<button class="btn ${i ? 'quiet' : cls} ${small}" data-act="message" data-id="${q.id}" data-kind="meet">Chamar ${esc(nick(q))}</button>`).join('');
    return plan.days < 0 ? `${b('meet-done', 'Rolou!', '')}${b('meet', 'Ficou pra depois', 'quiet')}` : plan.days === 0 ? `${b('meet-done', 'Rolou!', '')}${ask('quiet')}${small ? '' : b('meet', 'Mudar', 'plain')}` : `${ask('')}${`<button class="btn quiet ${small}" data-act="to-cal" data-id="role-${plan.id}">Pôr no calendário</button>`}${b('meet', 'Mudar', 'plain')}`;
  };
  // No planeta, o rolê em pé é uma toalha estendida no quintal.
  const picnicOf = p => { const now = Oi.today(), it = p.plan && Role.of(p, now); return it && it.days >= 0 ? { kind: it.kind, days: it.days, name: it.name, when: Role.when(it, now) } : null; };
  const meetView = p => {
    const plan = Role.of(p, Oi.today()), crew = [p, ...Role.mates(p, state.people)];
    return `<section class="plot meet on"><h2>${plan.days < 0 ? 'E o rolê?' : plan.days ? 'Rolê marcado' : 'É hoje!'}</h2><p><i aria-hidden="true">${plan.icon}</i> <b>${esc(plan.name)}</b> com ${crewOf(crew)}, ${Role.when(plan, Oi.today())}${plan.days > 1 ? ` (${until(plan.days)})` : ''}.</p><div class="row">${meetTools(p, plan, '', crew)}</div></section>`;
  };
  const upcomingItem = it => {
    const p = it.person, n = esc(nick(p)), ideas = giftIdeas(p);
    const [title, sub] = it.kind === 'birthday'
      ? [`Aniversário de ${n}`, `${ideas.length ? `Presente: ${esc(ideas.join(', '))}` : `Uma ideia: ${esc(hint(p).toLowerCase())}`}${it.inDays <= Oi.PARTY_DAYS ? `<span class="boxes" aria-hidden="true">${Array.from({ length: Oi.PARTY_DAYS }, (_, i) => `<i class="${i < 8 - it.inDays ? 'on' : ''}"></i>`).join('')}</span>` : ''}`]
      : it.kind === 'meet' ? [`${it.plan.icon} ${esc(it.plan.name)} com ${crewOf(it.crew)}`, cap(Role.when(it.plan, Oi.today()))]
      : it.kind === 'moon' ? [`Festa de ${esc(it.moon.name)}`, `Da vida de ${n}${it.moon.what ? `, ${esc(it.moon.what)}` : ''}`]
      : it.kind === 'capsule' ? [`Cápsula pra ${n}`, `Escrita em ${fullDate(it.capsule.made)}`] : [`Mensagem pra ${n}`, gist(it.reminder)];
    return `<li><a class="item" href="#/p/${p.id}">${face(p)}<div><h3>${title}</h3><p class="soft">${sub}</p></div><span class="when">${until(it.inDays)}</span></a></li>`;
  };

  // Céu ainda vazio: um lugar esperando o primeiro mundim.
  const welcome = (extra = '', ask = 'Quem você não quer perder de vista?', why = 'Cada pessoa querida vira um mundinho. Quando vocês se falam, ele floresce.') => {
    const w = main.clientWidth, wide = w >= 860, h = Math.max(wide ? 520 : 600, Math.min(wide ? 860 : 760, innerHeight - (wide ? 24 : 62) - (extra ? 96 : 0))), sun = { x: w / 2, y: h - (wide ? 94 : 78), r: wide ? 50 : 42 };
    const arcs = [0.36, 0.62, 0.88].map(k => `<circle cx="${sun.x}" cy="${sun.y}" r="${(sun.r + (h - sun.r) * k).toFixed(0)}"/>`).join('');
    const ghosts = [[wide ? 0.17 : 0.13, 0.36, 58, 0], [wide ? 0.83 : 0.87, 0.31, 66, 1.4], [wide ? 0.27 : 0.2, 0.72, 46, 2.6], [wide ? 0.74 : 0.82, 0.7, 52, 3.7]].map(([x, y, d, wait]) => `<i class="ghost" style="left:${(x * w).toFixed(0)}px;top:${(y * h).toFixed(0)}px;--size:${d}px;--d:${wait}s"></i>`).join('');
    return `<section class="sky first" data-hour="${hour()}" style="height:${h}px">${space(w, h, `<g class="arcs">${arcs}</g>`)}<i class="comet" aria-hidden="true"></i>${sunView(sun)}${clouds(w, h)}<div aria-hidden="true">${ghosts}</div>
      <div class="first-in"><h1>${ask}</h1><p>${why}</p>
      <form data-form="born" novalidate><span class="seed" aria-hidden="true"><b></b></span><label class="sr" for="f-name">Nome de alguém querido</label><input id="f-name" name="name" maxlength="80" placeholder="Nome de alguém querido" autocomplete="off" autocapitalize="words" enterkeyhint="go"><input type="hidden" id="f-phone" name="phone"><button class="btn">Criar o mundim</button><p class="err" role="alert"></p></form>
      <div class="row"><button class="ghosted" data-act="contacts">Trazer dos contatos</button>${hasCopies ? '<button class="ghosted" data-act="copies">Voltar no tempo</button>' : ''}${installed() ? '<button class="ghosted" data-act="have">Já tenho um céu</button>' : hasCopies ? '' : '<button class="ghosted" data-act="samples">Só espiar, com exemplos</button>'}</div></div></section>${extra ? `<div class="page">${extra}</div>` : ''}`;
  };

  // ---------- tutorial ----------
  // A visita vive só nesta tela. Nenhuma ação da Bia passa por find, change ou pelas janelas de envio.
  let tour = null;
  const tourCard = () => {
    const t = tour.run, { step, due, message, memory, person, done } = Tutorial.frame(t, Oi.today());
    const choice = (act, at, value, text) => `<button type="button" class="topic" data-act="tour-${act}" data-item="${value}" aria-pressed="${at === value}">${text}</button>`;
    const pages = {
      nome: () => ['Um planeta pra cada amigo', 'O Mundim te lembra de dar um oi a quem faz falta. Na tela inicial, basta escrever o nome da pessoa.',
        '<p class="tour-tip">A Bia é uma amiga inventada. Nada do tutorial é salvo ou enviado.</p>', 'Criar o mundim da Bia'],
      gosto: () => ['Do que a Bia gosta?', 'Escolha um gosto da Bia. Ele muda o planeta e dá uma ideia de assunto pra conversar.',
        `<div class="tour-options" role="group" aria-label="Gosto da Bia">${Tutorial.examples.map(({ like }, i) => choice('like', t.taste, i, icon(like) + cap(like))).join('')}</div><p class="tour-answer" role="status">O planeta ganhou uma ${Gostos.of(person.likes[0]).place.toLowerCase()}.</p>`, 'Continuar'],
      ritmo: () => ['Quando dar um oi?', 'Faz dois meses que vocês não se falam. Escolha o ritmo.',
        `<div class="tour-options" role="group" aria-label="Frequência">${[[7, 'Toda semana'], [30, 'Todo mês'], [0, 'Sem pressa']].map(([n, label]) => choice('pace', t.every, n, label)).join('')}</div>
        <p class="tour-answer" role="status">${due ? 'Bateu saudade! A Bia aparece em <b>Hoje</b> pra você dar um oi.' : 'Sem lembrete. Visite a Bia em <b>Pessoas</b> quando quiser.'}</p>`, due ? 'Mandar um oi' : 'Mandar mensagem'],
      mensagem: () => ['Mensagem pra Bia', 'O assunto vem do que ela gosta. Você pode editar antes de abrir o WhatsApp. Aqui é só um ensaio.',
        `<div class="bubble"><label for="tour-msg" class="sr">Mensagem de exemplo</label><textarea id="tour-msg" rows="2" maxlength="500" autocomplete="off">${esc(message)}</textarea><button type="button" class="again" data-act="tour-idea">Outra ideia</button></div>`, 'Simular conversa'],
      papo: () => ['O que rolou?', 'Depois do papo, toque em <b>Já falei</b> no planeta da Bia. Anote um detalhe pra lembrar da próxima vez.',
        `<div><label for="tour-note">Lembrança <span class="hint">(opcional)</span></label><textarea id="tour-note" rows="2" maxlength="160" autocomplete="off" placeholder="Um detalhe do papo">${esc(memory)}</textarea></div>`, 'Guardar'],
      flor: () => ['O mundim floresceu!', 'Use <b>Nova pessoa</b> pra criar planetas, <b>Pessoas</b> pra visitar e <b>Datas</b> pra ver aniversários.',
        `<div class="tour-memory">${memory.trim() ? Jardim.svg(Jardim.flower(person.talks.at(-1).id)) + `<p><b>O papo virou flor</b>${esc(memory.trim())}</p>` : Jardim.BUD + '<p>Se você anotar um detalhe do papo, nasce uma flor no jardim.</p>'}</div>`, 'Ir pro meu céu'],
    };
    const [title, sub, body, next] = pages[step](), progress = `Passo ${t.at + 1} de ${Tutorial.steps.length}`;
    return `<section class="id guide onward tour-card" aria-labelledby="tour-title">
      <div class="tour-progress" aria-hidden="true"><span>${progress}</span><ol class="dots">${Tutorial.steps.map((_, i) => `<li class="${i <= t.at ? 'on' : ''}"></li>`).join('')}</ol></div>
      <div><h1 id="tour-title" tabindex="-1" aria-describedby="tour-sub"><span class="sr">${progress}. </span>${title}</h1><p id="tour-sub" class="soft">${sub}</p></div>
      <div class="tour-try">${body}</div>
      <div class="row next">${t.at ? '<button type="button" class="btn plain" data-act="tour-step" data-to="-1">Voltar</button>' : ''}
        ${done ? `<a class="btn" href="#/">${next}</a>` : `<button type="button" class="btn" data-act="tour-step" data-to="1">${next}</button>`}</div>
      ${done ? '<button type="button" class="btn plain tour-repeat" data-act="tour-replay">Repetir tutorial</button>' : ''}
    </section>`;
  };
  const viewTutorial = () => {
    const w = main.clientWidth;
    return `<div class="place guiding tutorial">
      <header class="tour-head"><span class="brand">Mundim</span><a class="btn small tour-exit" href="#/${tour.from}">Sair do tutorial</a></header>
      <section class="world sky waking" data-still data-hour="tarde" aria-label="Planeta de exemplo da Bia">
        ${space(w, Math.max(640, innerHeight))}<p class="coming" role="status">O mundim da Bia está chegando…</p>${clouds(w, 110, 14)}
      </section>${tourCard()}</div>`;
  };
  const showTutorial = async (bloom = false) => {
    const slot = $('.tutorial .world'), run = tour.run, now = Oi.today();
    const { person, step, done, ratio, before } = Tutorial.frame(run, now);
    const garden = Jardim.bed(person).map(f => ({ ...f, when: 'hoje', text: f.note }));
    try {
      if (!world) await loadWorld();
      if (!slot.isConnected || run !== tour?.run) return;
      $('.tour-flat', slot)?.remove();
      if (world.host.parentElement !== slot) $('.space', slot).after(world.host);
      else world.glimpse(null);
      world.update({ person, name: person.name, tone: tone(person), ratio, never: false, today: done, birthday: false,
        bond: Amizade.of(person), garden: garden.length ? garden : null, hour: 'tarde', onTop: paintBar, sound: Som.play,
        before: bloom && !calm() ? before : null, ready: () => slot.classList.remove('waking') });
    } catch {
      // Se o 3D não abrir, dá pra completar todos os passos com o desenho do ícone.
      if (!slot.isConnected || run !== tour?.run) return;
      slot.classList.remove('waking');
      const sign = done ? (garden.length ? '🌼' : '💛') : step === 'nome' ? 'Bia' : ratio >= 1 ? 'oi?' : Gostos.of(person.likes[0]).icon;
      slot.innerHTML = `${space(main.clientWidth, 640)}<div class="tour-flat"><img src="icone.svg" alt="Mundim da Bia"><b>${sign}</b></div>${clouds(main.clientWidth, 110, 14)}`;
    }
  };
  const paintTour = (focus = '', bloom = false) => {
    $('.tour-card').outerHTML = tourCard();
    if (!focus) {
      $('.tour-card').classList.add('turn');
      scrollTo(0, 0);
    }
    $(focus || '#tour-title').focus({ preventScroll: true });
    showTutorial(bloom);
  };

  // ---------- o céu ----------
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = (now, text) => `<i class="tick" aria-hidden="true">${Fuso.sign(now)}</i>${esc(text)}`;
  const hour = p => Fuso.part(Fuso.hourOf(p));
  const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // more: quanto céu sobra pro lado, pra quando as estrelas andam junto com o passeio.
  const starField = (w, h, more = 0) => {
    w += more;
    const r = dice(77), groups = [[], [], []], n = Math.round(w * h / 2600);
    for (let i = 0; i < n; i++) groups[i % 3].push(`<circle cx="${(r() * w).toFixed(1)}" cy="${(r() ** 1.5 * h * 0.86).toFixed(1)}" r="${(0.5 + r() ** 3 * 1.5).toFixed(2)}"/>`);
    return groups.map((g, i) => `<g class="tw t${i}">${g.join('')}</g>`).join('');
  };
  // As nuvens de baixo têm a cor da página: o céu termina nelas.
  const cloudRow = (w, h, seed, base, rise, cls) => {
    const r = dice(seed);
    let out = '';
    for (let x = -30; x < w + 40; x += 26 + r() * 22) { const q = 22 + r() * 24; out += `<circle cx="${x.toFixed(0)}" cy="${(h - base + r() * rise + q * 0.35).toFixed(0)}" r="${q.toFixed(0)}"/>`; }
    return `<g class="${cls}">${out}<rect x="-60" y="${h - base + rise + 4}" width="${w + 120}" height="${base}"/></g>`;
  };
  const space = (w, h, more = '', spare = 0) => `<svg class="space" width="${w}" height="${h}" aria-hidden="true">${starField(w, h, spare)}${more}</svg>`;
  const clouds = (w, h, up = 0) => `<svg class="clouds" width="${w}" height="${h}" aria-hidden="true">${cloudRow(w, h, 5, 40 + up, 14, 'back')}${cloudRow(w, h, 11, 22 + up, 10, 'front')}</svg>`;
  // Pedaço de céu que abre as outras telas.
  const band = (title, sub = '', more = 0) => {
    const w = main.clientWidth, h = (w >= 860 ? 214 : 180) + more;
    return `<header class="sky band" data-hour="${hour()}" style="height:${h}px">${space(w, h)}<i class="comet" aria-hidden="true"></i>${clouds(w, h)}<div class="band-in"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div></header>`;
  };
  const sunView = ({ x, y, r }) => `<div class="sun" aria-hidden="true" style="left:${x}px;top:${y}px;--r:${r}px"><svg viewBox="-50 -50 100 100"><circle r="50"/><g transform="translate(0 -7)"><g class="eyes">${hour() === 'noite' ? '<path d="M-20-9q5 5 10 0M10-9q5 5 10 0"/>' : '<circle cx="-14" cy="-9" r="3.6"/><circle cx="14" cy="-9" r="3.6"/>'}</g><path d="M-7 1q7 7 14 0"/><circle class="cheek" cx="-25" cy="0" r="5"/><circle class="cheek" cx="25" cy="0" r="5"/><text y="24">você</text></g></svg></div>`;
  const MOODS = [[0.8, 'feliz'], [0.42, 'com saudade'], [-1, 'com muita saudade']];
  const freshOf = ratio => { const t = Math.max(0, Math.min(1, (ratio - 0.35) / 1.65)); return 1 - t * t * (3 - 2 * t); };
  const moodOf = ratio => { const f = freshOf(ratio); return MOODS.find(m => f >= m[0])[1]; };
  const CALLS = { birthday: 'festa!', belated: 'parabéns!', reminder: 'recado', capsule: 'abriu!', overdue: 'oi?', carta: 'carta!', meet: 'rolê!' };
  let lastPoints = new Map();
  // skyGroup: a constelação acesa no céu. panAt: em que parte do passeio a pessoa está.
  let skyGroup = '', panAt = 0;
  const inGroup = name => state.people.filter(p => !name || p.group === name);
  const groupChips = (now, act, all = 'Todos') => { const list = Oi.groups(state.people); return list.length ? [['', all], ...list.map(g => [g, g])].map(([g, text]) => `<button type="button" class="topic" data-act="${act}" data-item="${esc(g)}" aria-pressed="${g === now}">${g ? '<i aria-hidden="true">✦</i>' : ''}<span>${esc(text)}</span></button>`).join('') : ''; };
  const skyParts = () => { if (!Oi.groups(state.people).includes(skyGroup)) skyGroup = ''; return Oi.pages(inGroup(skyGroup), Oi.today(), main.clientWidth); };
  const partOf = id => Math.max(0, skyParts().findIndex(list => list.some(p => p.id === id)));
  const partNav = n => n < 2 ? '' : `<nav class="parts" aria-label="Partes do céu"><button data-act="pan" data-to="-1" aria-label="Parte anterior">‹</button>${n > 8 ? `<span class="count"><b>1</b> de ${n}</span>` : `<span class="spots" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`}<button data-act="pan" data-to="1" aria-label="Próxima parte">›</button></nav>`;
  const planetLink = (q, i, part, call, side = '') => { const p = q.person; return `<li><a class="planet" href="#/p/${q.id}" data-planet="${q.id}" data-x="${q.x}" data-y="${q.y}" data-part="${part}" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px" aria-label="${esc(p.name)}, ${partyToday(p) ? 'faz aniversário hoje' : moodOf(q.ratio)}. Última conversa: ${ago(q.days)}"><span class="float" style="--d:${(i * 1.7 % 5).toFixed(1)}s">${face(p)}${call ? `<b class="call ${call} ${side}">${CALLS[call]}</b>` : ''}</span><span class="name">${esc(nick(p))}</span></a></li>`; };
  const skyView = cards => {
    const w = main.clientWidth, parts = skyParts(), chips = groupChips(skyGroup, 'constellation'), crowd = Math.max(...parts.map(list => list.length)), top = (w >= 860 ? 92 : 70) + (chips ? 48 : 0);
    const skies = parts.map(list => Oi.sky(list, Oi.today(), w, { crowd, top })), { h, sun, size } = skies[0];
    const calls = new Map();
    for (const it of cards) for (const q of it.crew || [it.person]) if (!calls.has(q.id)) calls.set(q.id, it.kind);
    // Carta escrita hoje: a plaquinha dura só o dia, e só em quem não tem outro recado.
    for (const p of state.people) if (!calls.has(p.id) && postOf(p) === 'nova' && Carta.of(p, Oi.today()).date === Oi.today()) calls.set(p.id, 'carta');
    const arcs = [0.34, 0.6, 0.86].map(k => `<circle cx="${sun.x}" cy="${sun.y}" r="${(sun.r + (h - sun.r) * k).toFixed(0)}"/>`).join('');
    return `<section class="sky" data-hour="${hour()}" aria-label="Céu dos amigos" style="height:${h}px;--size:${size}px;--top:${top}px">
      ${space(w, h, `<g class="arcs">${arcs}</g>`, 36 * (parts.length - 1))}<i class="comet" aria-hidden="true"></i>
      ${sunView(sun)}
      ${clouds(w, h)}${fallenView(roomy(Object.assign(skies.flatMap(o => o.points), { floor: h - 38 }), w, size))}${rideView()}
      <div class="pan">${skies.map((o, k) => `<ul class="part">${skyGroup ? `<svg class="lines" width="${w}" height="${h}" aria-hidden="true">${Oi.links(o.points).map(([a, b]) => `<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}"/>`).join('')}</svg>` : ''}${o.points.map((q, i) => { const call = calls.get(q.id); return planetLink(q, i, k, call, call && Oi.tagSide(q, o.points, size, CALLS[call], nick)); }).join('')}</ul>`).join('')}</div>
      ${chips ? `<div class="topics lit" role="group" aria-label="Turmas">${chips}</div>` : ''}${partNav(parts.length)}
      </section>`;
  };
  // O passeio pelo céu: as estrelas andam mais devagar que os planetas, e as bolinhas contam em que parte você está.
  const paintPan = () => {
    const pan = $('.pan'), at = pan.scrollLeft / pan.clientWidth, n = pan.children.length;
    panAt = Math.round(at);
    if (n < 2) return;
    $('.sky').style.setProperty('--pan', at.toFixed(3));
    $('.spots')?.childNodes.forEach((el, i) => el.classList.toggle('on', i === panAt));
    const count = $('.count b'), [back, next] = document.querySelectorAll('.parts button');
    if (count) count.textContent = panAt + 1;
    back.disabled = panAt < 1; next.disabled = panAt > n - 2;
  };
  const panTo = (part, smooth) => { const pan = $('.pan'); if (pan) { pan.scrollTo({ left: part * pan.clientWidth, behavior: smooth && !calm() ? 'smooth' : 'instant' }); if (!smooth) paintPan(); } };
  document.addEventListener('scroll', e => { if (e.target.className === 'pan') paintPan(); }, true);
  // Acabou de dar um oi: um aviãozinho sai do sol, dá uma volta e chega no planeta, que floresce e desce pra perto.
  let greeted = new Set();
  // Quem nasceu agora sai de perto do sol e sobe pro lugar dele.
  let arrived = null;
  // Acabou de chegar uma turma dos contatos: eles sobem um atrás do outro.
  let brought = false;
  const FLIGHT = 1500, FLOCK = 260;
  const sendPlane = (el, from, to, delay = 0) => {
    const sky = $('.sky'), box = document.createElement('i'), p = find(el.dataset.planet), side = to.x < from.x ? -1 : 1, at = [];
    box.className = 'mail'; box.innerHTML = PLANE; sky.append(box);
    const mid = { x: (from.x + to.x) / 2 + side * 60, y: Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.35 }, r = Math.min(34, Math.hypot(to.x - from.x, to.y - from.y) / 5);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t, loop = Math.max(0, Math.min(1, (t - 0.3) / 0.4)), a = loop * loop * (3 - 2 * loop) * Math.PI * 2;
      at.push({ x: from.x * u * u + 2 * mid.x * u * t + to.x * t * t + Math.sin(a) * r * side, y: from.y * u * u + 2 * mid.y * u * t + to.y * t * t - (1 - Math.cos(a)) * r });
    }
    let turn = 0;
    const frames = at.map((q, i) => {
      const n = at[Math.min(40, i + 1)], m = at[Math.max(0, i - 1)];
      let angle = Math.atan2(n.y - m.y, n.x - m.x);
      while (angle - turn > Math.PI) angle -= Math.PI * 2;
      while (turn - angle > Math.PI) angle += Math.PI * 2;
      turn = angle;
      return { transform: `translate(${q.x}px, ${q.y}px) rotate(${angle}rad) scale(${i < 4 ? 0.3 + i * 0.175 : i > 36 ? 1 - (i - 36) * 0.18 : 1})`, opacity: i > 38 || !i ? 0 : 1 };
    });
    setTimeout(() => Som.play('voo'), delay);
    box.animate(frames, { duration: FLIGHT, delay, easing: 'cubic-bezier(.35,.1,.45,1)', fill: 'both' }).finished.then(() => {
      box.remove();
      held.delete(el.dataset.planet);
      if (!el.isConnected) return;
      Som.play('flor'); if (p) showPic(p);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + 0.3, d = 46 + (i % 3) * 14, petal = document.createElement('i');
        petal.className = 'petal'; petal.textContent = i % 3 ? '🌸' : '💛'; petal.style.cssText = `left:${to.x}px;top:${to.y}px`; sky.append(petal);
        petal.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1, easing: 'cubic-bezier(.2,.7,.3,1)' }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(${(i % 2 ? 1 : -1) * 50}deg)`, opacity: 1, offset: 0.5, easing: 'ease-in' }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * 1.15}px), calc(-50% + ${Math.sin(a) * d + 26}px)) scale(.7)`, opacity: 0 }], { duration: 1500, fill: 'both' }).finished.then(() => petal.remove(), () => petal.remove());
      }
    }, () => { box.remove(); held.delete(el.dataset.planet); });
  };
  const animateSky = () => {
    const now = new Map(), still = calm(), opening = !lastPoints.size, planets = [...main.querySelectorAll('[data-planet]')];
    // Muita gente ganhou o oi de uma vez: só voa aviãozinho pra quem está à vista.
    for (const id of held) if (!planets.some(el => el.dataset.planet === id && Number(el.dataset.part) === panAt)) { held.delete(id); showPic(find(id)); }
    const hello = [...held]; let n = 0;
    for (const el of planets) {
      const id = el.dataset.planet, to = { x: Number(el.dataset.x), y: Number(el.dataset.y), part: el.dataset.part }, before = lastPoints.get(id), moved = before && before.part !== to.part;
      // Mudou de parte: quem ganhou o oi entra por cima, os outros só aparecem.
      const old = moved ? { x: to.x, y: 120 } : before || to;
      now.set(id, to);
      if (still || (opening && Number(to.part) !== panAt)) continue;
      if (!before || (moved && !hello.includes(id))) {
        const sun = $('.sun').style, mine = id === arrived, dx = parseFloat(sun.left) - to.x, dy = parseFloat(sun.top) - 40 - to.y;
        if (mine) { arrived = null; setTimeout(() => Som.play('nasceu'), 700); }
        el.animate(mine ? [{ transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${dx * 0.3 + (dx < 0 ? 40 : -40)}px, ${dy * 0.4}px) scale(.8)`, offset: 0.55 }, { transform: 'none' }]
          : [{ transform: `translate(${dx * 0.18}px, ${dy * 0.18}px) scale(.5)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: mine ? 1500 : 620, delay: mine ? 250 : opening || brought ? 60 * n++ : 0, fill: 'backwards', easing: 'cubic-bezier(.25,.9,.3,1.1)' });
        continue;
      }
      if (Math.hypot(old.x - to.x, old.y - to.y) > 1) el.animate([{ transform: `translate(${old.x - to.x}px, ${old.y - to.y}px)` }, { transform: 'none' }], { duration: 1600, delay: hello.length ? FLIGHT + FLOCK * (hello.length - 1) + 250 : 0, fill: 'backwards', easing: 'cubic-bezier(.3,.7,.2,1)' });
      if (hello.includes(id)) { const sun = $('.sun').style; sendPlane(el, { x: parseFloat(sun.left), y: parseFloat(sun.top) - 40 }, old, FLOCK * hello.indexOf(id)); }
    }
    brought = false;
    if (now.size) lastPoints = now;
  };

  const moving = () => Cofre.move({ people: real().length, apple: isApple, installed: installed(), ...copyInfo() }, Oi.today());
  // Já levou o céu, mas voltou pelo navegador: são duas listas separadas, e o que mudar aqui não chega lá.
  const leftBehind = () => isApple && !installed() && !!copyInfo().moved && real().length > 0;
  const borrowed = Cofre.inside(navigator.userAgent), borrowedText = `Você está dentro do ${borrowed}. O que salvar aqui não aparece no navegador do celular: copie o link e abra por lá.`;
  const moveNotice = () => borrowed && real().length ? `<div class="notice"><span>${borrowedText}</span><span class="pair"><button class="btn small" data-act="leave-copy">Copiar o link</button></span></div>` : leftBehind() ? '<div class="notice"><span>Seu céu agora mora no app da tela de início. O que você mudar aqui não chega lá.</span><span class="pair"><button class="btn plain small" data-act="move-back">Usar aqui</button></span></div>' : moving() ? '<div class="notice"><span>No navegador do iPhone, sua lista pode sumir depois de 7 dias sem visita.</span><span class="pair"><button class="btn plain small" data-act="move-later">Depois</button><button class="btn small" data-act="move">Proteger</button></span></div>' : '';
  const moveDialog = () => open('Leve seu céu pro app', `<div class="stackd"><p>O navegador do iPhone pode apagar o que um site guardou quando ele fica 7 dias sem visita. No app da tela de início, seu céu fica.</p>
    <ol class="how"><li>Baixe a cópia do seu céu.</li><li>Toque em Compartilhar no navegador e depois em “Adicionar à Tela de Início”.</li><li>Abra o app que apareceu lá e toque em “Já tenho um céu”. Ele pede a cópia que você baixou.</li><li>Daí pra frente, abra sempre pelo ícone.</li></ol>
    <button class="btn" data-act="move-copy">Baixar a cópia</button><button class="btn quiet" data-act="move-done">Já levei</button></div>`);
  const haveDialog = () => open('Já tenho um céu', `<div class="stackd"><ol class="how"><li>Abra o Mundim onde o seu céu está hoje: no navegador ou no outro aparelho.</li><li>Lá, vá em Ajustes, depois em Cópia de segurança, e toque em Baixar cópia.</li><li>Volte aqui e escolha o arquivo. O nome dele começa com “da-um-oi-backup”.</li></ol>
    <button class="btn" data-act="import">Escolher o arquivo</button><input type="file" id="file" accept=".json,application/json" hidden></div>`);
  const copyNotice = () => {
    if (borrowed || moving() || leftBehind()) return '';
    const n = real().length, info = copyInfo();
    if (n >= 3 && !info.asked) noteCopy({ asked: Cofre.start(Oi.today()) });
    return Cofre.due({ people: n, ...info }, Oi.today()) ? '<div class="notice"><span>Bora guardar uma cópia do seu céu?</span><span class="pair"><button class="btn plain small" data-act="copy-later">Depois</button><button class="btn small" data-act="export">Guardar</button></span></div>' : '';
  };
  const sampleNotice = () => state.people.some(p => p.sample)
    ? '<div class="notice"><span>Essas pessoas são inventadas. Mexa à vontade.</span><button class="btn small" data-act="clear-samples">Começar o meu céu</button></div>' : '';

  // No iPhone, o app da tela de início guarda dados separados do Safari: melhor instalar antes de cadastrar.
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const onPhone = () => location.protocol === 'https:' && matchMedia('(pointer: coarse)').matches;
  let installEvent = null;
  const installCard = () => {
    if (borrowed) return `<section class="empty install"><h2 style="margin:0">Abra no seu navegador</h2><p class="soft">${borrowedText}</p><button class="btn" data-act="leave-copy">Copiar o link</button></section>`;
    if (installed() || !onPhone() || !(isApple || installEvent) || (isApple && copyInfo().moved)) return '';
    return `<section class="empty install"><h2 style="margin:0">Coloque na tela de início</h2>${isApple && real().length ? '<p class="soft">No navegador, sua lista pode sumir depois de 7 dias sem visita. No app ela fica.</p><button class="btn" data-act="move">Levar meu céu pro app</button>' : isApple
      ? '<p class="soft">Toque em Compartilhar no navegador e depois em “Adicionar à Tela de Início”. Faça isso antes de cadastrar pessoas: no iPhone, o app instalado começa com a lista vazia.</p>'
      : '<p class="soft">Abre como app, em tela cheia, a um toque.</p><button class="btn" data-act="install">Instalar</button>'}</section>`;
  };

  const NUMBERS = ['', 'Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];
  const headline = list => {
    const party = list.filter(i => i.kind === 'birthday');
    if (party.length) return party.length === 1 ? `Hoje é dia de festa pra ${esc(Oi.firstName(party[0].person.name))}` : `Hoje tem ${party.length} festas`;
    const out = list.filter(i => i.kind === 'meet' && !i.plan.days);
    if (out.length) return out.length === 1 ? `Hoje tem rolê com ${out[0].crew.length > 2 ? 'a turma' : crewOf(out[0].crew)}` : `Hoje tem ${out.length} rolês`;
    list = list.filter(i => i.kind !== 'meet');
    const n = new Set(list.filter(i => i.kind !== 'capsule').map(i => i.person.id)).size, dug = list.length && !n;
    return dug ? (list.length === 1 ? 'Chegou o dia de uma cápsula' : 'Chegou o dia das cápsulas') : !n ? 'Tudo florido por aqui' : n > FEW + 2 ? 'Um oi de cada vez' : n === 1 ? 'Um mundinho esperando um oi' : `${NUMBERS[n] || n} mundinhos esperando um oi`;
  };
  // Muita gente esperando vira só um punhado de cartões: festa e recado aparecem sempre, o resto espera em “Mostrar mais”.
  const FEW = 4, SOON = 5;
  let allCards = false, allSoon = false;
  // Neste dia: uma lembrança por vez, com a florzinha dela prensada no cartão. Quem não quer hoje, dispensa.
  const PAST_KEY = 'mundim-lembranca';
  let pastOff = ''; try { pastOff = localStorage.getItem(PAST_KEY) || ''; } catch { /* aparece de novo, sem problema */ }
  const memoryCard = () => {
    const it = pastOff === Oi.today() ? null : Lembranca.of(state.people, Oi.today());
    if (!it) return '';
    const p = it.person, n = esc(Oi.firstName(p.name)), gift = it.kind === 'presente';
    return `<section class="memory" aria-label="Neste dia"><span class="press" aria-hidden="true">${gift ? '🎁' : Jardim.svg(Jardim.flower(it.id))}</span><div><p class="soft">${Lembranca.title(it)} ${gift ? `você deu pra ${n}` : `com ${n}`}</p><h3>${esc(short(it.text))}</h3><div class="row"><button class="btn small" data-act="message" data-id="${p.id}" data-kind="lembranca">Puxar papo</button>${gift ? '' : `<button class="btn quiet small" data-act="recall" data-id="${p.id}" data-item="${it.id}">Ver na história</button>`}</div></div><button class="x" data-act="memory-off" aria-label="Guardar esta lembrança por hoje">×</button></section>`;
  };
  // Uma novidade por vez: a primeira aparece inteira e as outras esperam em linhas, logo embaixo.
  const showcase = year => {
    const letters = mailCard(), past = memoryCard(), it = past && Lembranca.of(state.people, Oi.today()), fresh = album.fresh.length;
    const row = (icon, title, text, way) => { const inner = `<i aria-hidden="true">${icon}</i><span><b>${title}</b><span class="soft">${text}</span></span>`; return way[0] === '#' ? `<a class="goto nook" href="${way}">${inner}</a>` : `<button type="button" class="goto nook" ${way}>${inner}</button>`; };
    const all = [
      letters && [letters, () => ''],
      past && [past, () => row(it.kind === 'presente' ? '🎁' : Jardim.svg(Jardim.flower(it.id)), `${Lembranca.title(it)} com ${esc(Oi.firstName(it.person.name))}`, esc(short(it.text)), it.kind === 'presente' ? `#/p/${it.person.id}` : `data-act="recall" data-id="${it.person.id}" data-item="${it.id}"`)],
      fresh && [albumCard(), () => row(Album.art(album.fresh[0]), 'Álbum do céu', plural(fresh, 'figurinha nova', 'figurinhas novas'), '#/album')],
      year && [yearCard(year), () => row('✨', 'Seu ano no céu', `${plural(year.stars.length, 'conversa', 'conversas')} em ${year.year}`, '#/ano')],
    ].filter(Boolean);
    return all.length ? `<div class="showcase">${all[0][0]}${all.length > 1 ? `<div class="drawers">${all.slice(1).map(q => q[1]()).join('')}</div>` : ''}</div>` : '';
  };
  // ---------- voltar depois de um tempo ----------
  const VISIT_KEY = 'mundim-visita';
  let lastVisit = null;
  try { lastVisit = localStorage.getItem(VISIT_KEY); } catch { /* sem armazenamento */ }
  const visited = () => { lastVisit = Oi.today(); try { localStorage.setItem(VISIT_KEY, lastVisit); } catch { /* fica só na memória */ } };
  const backNow = () => { const who = Volta.check({ people: state.people, last: lastVisit }, Oi.today()); if (!who && lastVisit !== Oi.today()) visited(); return who; };
  const BACK_FEW = 12;
  const backView = who => {
    const head = p => `<label title="${esc(p.name)}"><input type="checkbox" name="who" value="${p.id}"><span>${face(p)}<b>${esc(nick(p))}</b></span></label>`, rest = who.slice(BACK_FEW);
    return `<form class="empty back" data-form="back" novalidate><h2>Com quem você falou nesse tempo?</h2><p class="soft">Marque e os mundinhos florescem agora. Os outros esperam a vez, uns três por dia.</p>
      <div class="heads">${who.slice(0, BACK_FEW).map(head).join('')}</div>${rest.length ? `<details class="more"><summary>Mais ${plural(rest.length, 'pessoa', 'pessoas')}</summary><div class="heads">${rest.map(head).join('')}</div></details>` : ''}
      <button class="btn">Com ninguém ainda</button></form>`;
  };
  const viewToday = () => {
    if (!state.people.length) return welcome(installCard());
    const a = Oi.agenda(state.people, Oi.today()), dated = a.today.filter(it => it.kind !== 'overdue').length, cards = allCards ? a.today : a.today.slice(0, Math.max(FEW, dated + 1)), more = a.today.length - cards.length;
    const day = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).replace('-feira', '');
    const sky = skyView(cards), tour = skyParts().length > 1, yearNote = yearData(Ano.start(state.people, Oi.today())), yearNow = Ano.inSeason(Oi.today()) && yearNote.stars.length > 2;
    const soon = allSoon || a.upcoming.length <= SOON + 1 ? a.upcoming : a.upcoming.slice(0, SOON), later = a.upcoming.length - soon.length;
    const extra = [soon.length ? `<div class="soon"><h2>Vem por aí</h2><ul class="list">${soon.map(upcomingItem).join('')}</ul>${later ? `<button class="btn quiet more-cards" data-act="all-soon">Mostrar mais ${later}</button>` : ''}</div>` : '', copyNotice(), showcase(yearNow ? yearNote : null), outingsView()].filter(Boolean);
    const back = backNow();
    if (back) { const urgent = a.today.filter(it => it.kind !== 'overdue' && !it.stale); return `${sky}<div class="page"><div class="hello"><h1>Que bom te ver de novo</h1><p class="soft">${day}. Seu céu ficou te esperando, e nada se perdeu.</p></div>${sampleNotice() || moveNotice()}<div class="stack">${backView(back)}${urgent.length ? `<section><h2 class="sr">Pra hoje</h2><ul class="cards">${urgent.map(agendaCard).join('')}</ul></section>` : ''}</div></div>`; }
    return `${sky}<div class="page"><div class="hello"><h1>${headline(a.today)}</h1><p class="soft">${day}. ${tour ? `${touch() ? 'Arraste o céu' : 'Use as setas do céu'} pra visitar todo mundo.` : season() ? `${Festas.ALL[season()].hello} <i class="fest" aria-hidden="true">${Festas.ALL[season()].icon}</i>` : 'Quem está no alto do céu espera há mais tempo.'}</p></div>${sampleNotice() || moveNotice()}${yearTurn()}${roundCard()}<div class="today">
      <section><h2 class="sr">Pra hoje</h2>${a.today.length ? `<ul class="cards">${cards.map(agendaCard).join('')}</ul>${more > 0 ? `<button class="btn quiet more-cards" data-act="all-cards">Mostrar mais ${more}</button>` : ''}` : '<div class="empty"><p>Ninguém esperando um oi hoje. Se bater saudade, é só tocar num planeta.</p></div>'}</section>
      ${extra.length ? `<section class="stack">${extra.join('')}</section>` : ''}</div></div>`;
  };
  // Os passeios moram numa gaveta só, depois do que é pra hoje, e aparecem conforme o céu enche.
  const outingsView = () => {
    const pill = (icon, text, to) => (to[0] === '#' ? `<a class="btn quiet small" href="${to}">` : `<button class="btn quiet small" data-act="${to}">`) + `<span aria-hidden="true">${icon}</span> ${text}` + (to[0] === '#' ? '</a>' : '</button>');
    const ride = rideNow(), of = {
      treno: () => pill(ride.icon, ride.name, 'ride'), galera: () => pill('🫶', skyGroup ? 'Encontrei essa turma' : 'Encontrei a galera', 'gang'), fios: () => pill('🧵', 'Quem conhece quem', '#/fios'),
      gazeta: () => pill('🗞️', 'Jornalzinho do céu', '#/gazeta'), sonho: () => pill('🌙', 'Modo sonho', 'dream'), regar: () => pill('💧', 'Cuidar de três amigos', '#/regar'), tudo: () => pill('🗺️', 'Ver tudo', '#/mapa'),
    }, list = Gaveta.outings(state.people.length, { treno: !!ride, sonho: !worldOff, regar: !Regar.isDay(plan, Oi.today()) });
    return list.length ? fold('passeios', `<section class="outings"><h2>Mais coisas pra fazer</h2><div class="met">${list.map(k => of[k]()).join('')}</div></section>`) : '';
  };

  let search = '', listGroup = '', byWait = false, seeking = false;
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const lineUp = who => { const now = Oi.today(); return [...who].sort((a, b) => (byWait ? Oi.status(b, now).ratio - Oi.status(a, now).ratio : 0) || Oi.byName(a, b)); };
  // No pé do mundim, os vizinhos de lista: dá pra passear de um em um sem voltar pro céu. Vale a mesma ordem e a mesma turma da página Pessoas.
  const besideView = p => {
    const { prev, next, at, of } = Gaveta.beside(lineUp(p.group && p.group === listGroup ? inGroup(listGroup) : state.people), p.id), way = (q, cls, text) => q ? `<a class="${cls}" href="#/p/${q.id}">${face(q)}<span><small>${text}</small><b>${esc(nick(q))}</b></span></a>` : '';
    return next ? `<nav class="beside" aria-label="Outros mundins">${way(prev, 'prev', 'Anterior')}${way(next, 'next', at === of ? 'Do começo' : 'Próximo')}</nav>` : '';
  };
  const peopleList = () => {
    const now = Oi.today();
    if (Busca.words(search).length) return foundList();
    // Lista grande de A a Z ganha a letra na margem, igual agenda de papel. Se cada letra teria uma pessoa só, a letra vira enfeite e sai.
    const list = lineUp(inGroup(listGroup)), initial = p => { const c = plain(p.name).replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; }, lettered = !byWait && list.length > 15 && list.length >= new Set(list.map(initial)).size * 2;
    return `<ul class="list">${list.map((p, i) => {
      const s = Oi.status(p, now), far = Fuso.at(p), plan = Role.of(p, now), letter = lettered && (!i || initial(list[i - 1]) !== initial(p)) ? initial(p) : '';
      return `<li${letter ? ` data-letter="${letter}"` : ''}><a class="item" href="#/p/${p.id}">${face(p)}<div><h3>${esc(p.name)}</h3><p class="soft">${p.likes.length ? esc(p.likes.join(', ')) : esc(everyText(p.every))}</p>${plan?.days >= 0 ? `<p class="soft">${plan.icon} ${esc(plan.name)}, ${Role.when(plan, now)}</p>` : ''}${far?.gap ? `<p class="soft">${tick(far, `${far.clock} ${far.there}`)}</p>` : ''}</div><span class="when ${s.due ? 'due' : ''}">${s.days === null ? 'sem oi ainda' : ago(s.days)}</span></a></li>`;
    }).join('')}</ul>`;
  };
  // O que a busca achou em cada pessoa, com o pedaço que combinou marcado.
  const marked = text => Busca.mark(text, search).map(([s, on]) => on ? `<mark>${esc(s)}</mark>` : esc(s)).join('');
  const FOUND = { role: h => [h.plan.icon, Role.when(h.plan, Oi.today())], turma: () => ['✦', ''], lugar: () => ['📍', ''], bicho: h => [Bichos.of(h.pet.kind).icon, Bichos.of(h.pet.kind).name.toLowerCase()], gosto: h => [Gostos.of(h.text).icon, ''], cidade: h => [Fuso.sign(h.now), `${h.now.clock} por lá`], presente: h => ['🎁', h.done ? 'já dado' : 'ideia de presente'], lua: h => ['🌙', Luas.of(h.moon.kind).name.toLowerCase()], nota: () => ['📌', ''], recado: h => ['💌', `agendada pra ${dayMonth(h.date)}`], conversa: h => ['💬', fullDate(h.date)], capsula: h => ['🕰️', `cápsula de ${fullDate(h.date)}`], aniversario: () => ['🎂', ''], saudade: () => ['🥺', ''] };
  const foundList = () => {
    const now = Oi.today(), here = inGroup(listGroup), list = Busca.find(here, search, now), wide = listGroup && !list.length && Busca.find(state.people, search, now).length;
    if (!list.length) return `<div class="empty lost"><p>${wide ? `Ninguém em ${esc(listGroup)}, mas achei fora desta turma.` : `Não achei “${esc(search.trim())}” em ninguém.`}</p>${wide ? '<button type="button" class="btn quiet" data-act="group" data-item="">Procurar em todo mundo</button>' : `<div class="topics">${Busca.ideas(here, now).map(q => `<button type="button" class="topic" data-act="seek" data-item="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}</div>`;
    return `<p class="soft count" role="status">${plural(list.length, 'pessoa', 'pessoas')}</p><ul class="list">${list.map(({ person: p, hits }) => {
      const s = Oi.status(p, now), few = hits.slice(0, 3);
      return `<li><a class="item found" href="#/p/${p.id}">${face(p)}<div><h3>${marked(p.name)}</h3>${few.length ? few.map(h => { const [mark, more] = FOUND[h.kind](h); return `<p><i aria-hidden="true">${mark}</i><span>${h.kind === 'saudade' ? (s.days === null ? 'Esperando o primeiro oi' : `Combinado: ${everyText(p.every)}`) : marked(Busca.snip(short(h.text), search))}${more ? ` <small>${more}</small>` : ''}</span></p>`; }).join('') : `<p class="soft">${p.likes.length ? esc(p.likes.join(', ')) : esc(everyText(p.every))}</p>`}${hits.length > 3 ? `<p class="soft">e mais ${hits.length - 3}</p>` : ''}</div><span class="when ${s.due ? 'due' : ''}">${ago(s.days)}</span></a></li>`;
    }).join('')}</ul>`;
  };
  const viewPeople = () => {
    if (!state.people.length) return welcome('', 'Quem vai morar no seu céu?', 'Aqui fica todo mundo que você colocar, com o que gostam e o que vocês viveram.');
    if (!Oi.groups(state.people).includes(listGroup)) listGroup = '';
    const n = inGroup(listGroup).length, n0 = state.people.length, some = n0 > 2;
    return `${band(listGroup ? `✦ ${esc(listGroup)}` : 'Pessoas', listGroup ? `${plural(n, 'mundinho', 'mundinhos')} nesta turma` : `${plural(n, 'mundinho', 'mundinhos')} no seu céu`)}<div class="page"><div class="stack lista-gente">
      ${n0 < 5 && !search && !seeking ? '' : `<div class="find"><label class="sr" for="q">Buscar por nome, gosto, presente ou lembrança</label><input id="q" type="search" enterkeyhint="search" placeholder="${esc(Busca.ideas(state.people, Oi.today())[0] || 'Buscar')}" value="${esc(search)}" autocomplete="off">${some ? `<label class="sr" for="order">Ordem da lista</label><select id="order"><option value="">A a Z</option><option value="wait" ${byWait ? 'selected' : ''}>Saudade</option></select>` : ''}</div>`}
      ${n0 > 4 || Oi.groups(state.people).length ? `<div class="topics" role="group" aria-label="Turmas">${groupChips(listGroup, 'group')}<button type="button" class="topic more" data-act="new-group">+ Turma</button></div>` : ''}${state.people.length > 1 && !listGroup ? '<a class="btn quiet to-fios" href="#/fios"><i aria-hidden="true">🧵</i> Ver quem conhece quem</a>' : ''}
      <div id="results">${peopleList()}</div>${n0 < 5 && !listGroup ? '<div class="drawers"><button type="button" class="goto" data-act="add"><span><b>Quem mais faz falta?</b><span class="soft">Um primo, alguém da escola, quem mudou de cidade</span></span></button></div>' : ''}${listGroup ? `<div class="row">${n > 1 ? '<button class="btn" data-act="gang">Encontrei essa turma</button><button class="btn quiet" data-act="turma">Postal da turma</button>' : ''}<button class="btn quiet" data-act="edit-group">Mudar esta turma</button></div>` : ''}</div></div>`;
  };

  // O ano é uma roda: hoje fica no alto, cada amigo mora no dia da festa dele.
  const wheelView = () => {
    const w = main.clientWidth, o = Oi.wheel(state.people, Oi.today(), w), { side, size, hub, track } = o, c = side / 2, wide = w >= 860, top = wide ? 84 : 112, h = top + side + (wide ? 50 : 42);
    const on = (days, r = track) => { const a = o.angle(days); return `${(c + Math.sin(a) * r).toFixed(1)} ${(c - Math.cos(a) * r).toFixed(1)}`; };
    const coming = o.points.find(q => q.inDays > 0), party = o.next[0].inDays === 0, names = o.next.map(q => esc(nick(q.person))), few = names.length < 3 ? names.join(' e ') : `${names.length} pessoas`;
    const heart = `${party ? '<b class="word">Hoje!</b><span>festa de' : o.next[0].inDays === 1 ? '<b class="word">Amanhã</b><span>festa de' : `<b>${o.next[0].inDays}</b><span>dias pra festa<br>de`} ${few}</span>`;
    // A bolinha do dia some quando cairia em cima do nome.
    const dot = q => { const [x, y] = on(q.inDays).split(' ').map(Number); return Math.hypot((x - q.x) / 1.6, y - q.y - size / 2 - 7) < 11 ? '' : `<circle class="day" cx="${x}" cy="${y}" r="3.5"/>`; };
    return `<header class="sky band" data-hour="${hour()}" style="height:${h}px">${space(w, h)}<i class="comet" aria-hidden="true"></i>${clouds(w, h)}<div class="band-in"><h1>Aniversários</h1>${o.hidden ? `<p>Mais ${o.hidden} na lista</p>` : ''}</div>
      <div class="wheel" style="top:${top}px;width:${side}px;height:${side}px;--size:${size}px;--hub:${hub}px">
        <svg width="${side}" height="${side}" aria-hidden="true"><circle class="track" cx="${c}" cy="${c}" r="${track}"/>${coming ? `<path class="way" pathLength="1" d="M${on(0)}A${track} ${track} 0 ${coming.inDays > 182 ? 1 : 0} 1 ${on(coming.inDays)}"/>` : ''}
          ${o.points.map(q => q.inDays ? `<path class="ray" d="M${on(q.inDays)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}"/>${dot(q)}` : '').join('')}
          ${o.months.map(m => `<text x="${m.x.toFixed(1)}" y="${(m.y + 4).toFixed(1)}">${m.label}</text>`).join('')}${o.feasts.map(f => `<text class="feast" x="${f.x.toFixed(1)}" y="${(f.y + 6).toFixed(1)}">${f.icon}</text>`).join('')}
          <g class="now" transform="translate(${o.sun.x} ${o.sun.y})"><circle r="13"/><path d="M-4 1q4 4 8 0"/><circle class="eye" cx="-4.5" cy="-3" r="1.4"/><circle class="eye" cx="4.5" cy="-3" r="1.4"/></g></svg>
        ${o.next.length === 1 ? `<a class="hub" href="#/p/${o.next[0].id}">${heart}</a>` : `<p class="hub">${heart}</p>`}
        <ul>${o.points.map((q, i) => `<li><a class="planet" href="#/p/${q.id}" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px;--i:${i}" aria-label="${esc(q.person.name)}, ${dayMonth(q.date)}, ${until(q.inDays)}">${face(q.person)}<span class="name">${esc(nick(q.person))}</span></a></li>`).join('')}</ul></div></header>`;
  };
  // Os rolês em pé, inclusive os que ainda estão longe demais pra tela Hoje.
  const outings = () => { const list = Role.all(state.people, Oi.today()); return list.length ? `<section><h2>${list.length > 1 ? 'Rolês marcados' : 'Rolê marcado'}</h2><ul class="list">${list.map(({ plan, crew }) => upcomingItem({ kind: 'meet', person: crew[0], crew, plan, inDays: plan.days })).join('')}</ul></section>` : ''; };
  const plotting = () => { const it = Cumplices.next(state.people, Oi.today()); return it ? alliesCard(it.p, `Surpresa pra ${esc(nick(it.p))}, ${until(it.days)}`) : ''; };
  const viewDates = () => {
    const now = Oi.today();
    const list = state.people.filter(p => p.birthday).map(p => ({ p, n: Oi.nextBirthday(p.birthday, now) })).sort((a, b) => a.n.inDays - b.n.inDays);
    const missing = state.people.filter(p => !p.birthday);
    if (!state.people.length) return welcome('', 'De quem é o próximo parabéns?', 'Comece por uma pessoa querida. O dia dela fica guardado aqui, com ideias de presente.');
    const months = [];
    for (const x of [...list, ...Luas.parties(state.people, now).map(q => ({ p: q.person, moon: q.moon, n: q }))].sort((a, b) => a.n.inDays - b.n.inDays)) {
      const key = x.n.date.slice(0, 7);
      if (months.at(-1)?.key !== key) months.push({ key, items: [] });
      months.at(-1).items.push(x);
    }
    // Céu cheio: os três primeiros meses ficam abertos, e o resto do ano espera em gavetas.
    const full = months.reduce((n, m) => n + m.items.length, 0) > 10, firsts = m => { const who = m.items.map(x => esc(x.moon ? x.moon.name : nick(x.p))); return who.length > 3 ? `${who.slice(0, 2).join(', ')} e mais ${who.length - 2}` : listed(who); };
    const folded = all => !full || all.length < 5 ? all.join('') : `${all.slice(0, 3).join('')}<div class="drawers">${all.slice(3).map((html, i) => { const m = months[i + 3]; return fold(`mes${'abcdefghijkl'[Number(m.key.slice(5)) - 1]}`, html, firsts(m)); }).join('')}</div>`;
    const tail = missing.length > 6 ? 4 : 6, blank = p => `<li><button type="button" class="item" data-act="born-on" data-id="${p.id}">${face(p)}<div><h3>${esc(p.name)}</h3></div><span class="when">Anotar</span></button></li>`;
    return `${list.length ? wheelView() : band('Aniversários', months.length ? 'Por enquanto, só de gente próxima dos seus amigos' : 'Nenhuma data guardada ainda')}<div class="page">${bagCard()}${plotting()}<div class="stack months">${outings()}${folded(months.map((m, at) => {
      const name = Oi.MONTHS[Number(m.key.slice(5)) - 1];
      return `<section><h2>${name[0].toUpperCase() + name.slice(1)}${m.key.slice(0, 4) !== (months[at - 1]?.key || now).slice(0, 4) ? ` <span class="soft">${m.key.slice(0, 4)}</span>` : ''}</h2><ul class="list">${m.items.map(({ p, n, moon }) => {
        if (moon) return `<li><a class="item" href="#/p/${p.id}"><span class="lua">${moonFace(moon)}</span><div><h3>${esc(moon.name)}</h3><p class="soft">Dia ${Number(n.date.slice(8))}${n.turning ? `, faz ${plural(n.turning, 'ano', 'anos')}` : ''}. Da vida de ${esc(nick(p))}</p></div><span class="when">${away(n.inDays)}</span></a></li>`;
        const ideas = giftIdeas(p);
        return `<li><a class="item" href="#/p/${p.id}">${face(p)}<div><h3>${esc(p.name)}</h3><p class="soft">Dia ${Number(n.date.slice(8))}${n.turning ? `, faz ${plural(n.turning, 'ano', 'anos')}` : ''}${ideas.length ? `. Presente: ${esc(ideas.join(', '))}` : ''}</p></div><span class="when">${away(n.inDays)}</span></a></li>`;
      }).join('')}</ul></section>`;
    }))}
    ${missing.length ? `<section><h2>Falta descobrir a data</h2><ul class="list">${missing.slice(0, tail).map(blank).join('')}</ul>${missing.length > tail ? `<details class="more"><summary>Mais ${missing.length - tail} sem data</summary><ul class="list">${missing.slice(tail).map(blank).join('')}</ul></details>` : ''}<button class="btn quiet under" data-act="contacts">Procurar nos contatos</button></section>` : ''}${months.length ? '<section class="ring"><h2>Pro celular avisar</h2><p class="soft">O Mundim só fala com você quando está aberto. O calendário avisa às 9h do dia, e uma semana antes também, pra dar tempo do presente.</p><button class="btn quiet" data-act="ics">Levar as datas pro calendário</button></section>' : ''}<section><h2>Pra olhar pra trás</h2>${yearCard(yearData(Ano.start(state.people, Oi.today())))}${albumCard()}</section></div></div>`;
  };

  // ---------- mapa do céu ----------
  // Tudo que dá pra fazer, com um toque até lá.
  let landing = null;
  // Quem serve de exemplo: a pessoa com quem você falou por último.
  const lastSeen = () => [...state.people].sort((a, b) => (Oi.status(a, Oi.today()).days ?? 1e6) - (Oi.status(b, Oi.today()).days ?? 1e6))[0];
  const viewMap = () => {
    const p = lastSeen(), row = it => { const inside = `<i class="pin" aria-hidden="true">${it.icon}</i><div><h3>${it.name}</h3><p class="soft">${it.text}</p></div>`; return `<li>${it.to.startsWith('act:') ? `<button type="button" class="item" data-act="${it.to.slice(4)}">${inside}</button>` : it.spot ? `<a class="item" href="${it.to}" data-act="land" data-item="${esc(it.spot)}">${inside}</a>` : `<a class="item" href="${it.to}">${inside}</a>`}</li>`; };
    return `${band('Tudo que dá pra fazer', 'Toque numa linha pra ir até lá.')}<div class="page atlas"><div class="grid">${Mapa.of(p.id, { '3d': !worldOff, correio: !!Correio.open(Oi.today()), turma: state.people.length > 1 }).map((q, i) => { const html = `<section><h2>${q.name}${q.key === 'mundim' ? ` ${esc(nick(p))}` : ''}</h2><ul class="list">${q.of.map(row).join('')}</ul></section>`; return i ? `<div class="drawers">${fold(`mapa${q.key}`, html, `${q.of.slice(0, 2).map(it => it.name).join(', ')} e mais ${q.of.length - 2}`)}</div>` : html; }).join('')}</div></div>`;
  };

  // ---------- fios do céu ----------
  // Todos os planetas e quem conhece quem. on: o planeta aceso. trail: o caminho até ele. link: ligando e soltando fios com o toque. was: como tudo estava antes de mexer.
  let fio = { on: null, trail: [], link: false, was: null, n: 0, spin: false, q: '', wide: false, fan: '' }, teia = null;
  const names = ids => listed(ids.map(find).filter(Boolean).map(nick));
  const clubHue = name => Math.round((Oi.groups(state.people).indexOf(name) * 137.5 + 300) % 360);
  const fioWhy = (it, p) => Fios.kinOf(it.kin)?.line || ({ ponte: 'se conhecem', fio: 'se conhecem', encontro: 'já se encontraram com você', role: 'têm rolê marcado', turma: `são de ${p.group}` })[it.why[0]];
  // Do caminho pra frase: Marina conhece Bia, que conhece Jô.
  const fioTrail = (map, ids) => { const [a, ...rest] = ids.map(find); return rest.length > 4 ? `De ${nick(a)} até ${nick(rest.at(-1))} são ${rest.length} apertos de mão, passando por ${rest.slice(0, -2).map(nick).join(', ')} e ${nick(rest.at(-2))}.` : rest.length === 1 ? `${nick(a)} e ${nick(rest[0])} ${fioWhy(map.get(a.id).get(rest[0].id), a)}.` : `${nick(a)} conhece ${rest.map(nick).join(', que conhece ')}.`; };
  // Nomes com o laço do lado, quem tem laço primeiro: Bia 💛, Jô 🏡 e Téo.
  const kinNames = near => listed([...near].sort((a, b) => !!b.kin - !!a.kin).map(q => `${nick(find(q.id))}${q.kin ? ` ${Fios.kinOf(q.kin).icon}` : ''}`));
  const cameBy = p => { const host = find(p.by), kids = Fios.brought(state.people, p.id); return [host && `Você conheceu ${nick(p)} por ${nick(host)}.`, kids.length && `${nick(p)} trouxe ${names(kids)} pro seu céu.`].filter(Boolean).join(' '); };
  // fan: o gosto aceso no céu, com quem gosta dele. Só vale quando ninguém está aceso.
  const fanNow = () => (fio.on || !fio.fan ? null : Pontes.themes(state.people, Infinity).find(it => it.key === fio.fan) || null);
  const fanCard = ({ key, icon, label, ids }) => {
    const all = ids.map(find), map = Fios.know(state.people), free = all.every(p => !(p.plan && Role.of(p, Oi.today())));
    const apart = ids.flatMap((a, i) => ids.slice(i + 1).filter(b => !map.get(a).has(b)).map(b => [a, b])), text = !apart.length ? 'Todo mundo aqui já se conhece.' : ids.length === 2 ? 'E ainda não se conhecem!' : apart.length === 1 ? `Só ${names(apart[0])} ainda não se conhecem.` : 'O pontilhado liga quem ainda não se conhece.';
    return `<div class="fc-who"><i class="fc-fan" aria-hidden="true">${icon}</i><div><h2>${esc(label)}</h2><p>${esc(listed(all.map(nick)))} ${ids.length === 2 ? 'têm isso em comum' : 'curtem'}. ${esc(text)}</p></div><button class="x" data-act="fio-off" aria-label="Apagar ${esc(label)} no céu">×</button></div>
      <div class="row">${free && ids.length <= 8 ? `<button class="btn small" data-act="huddle" data-id="${ids[0]}" data-item="${ids.slice(1).join(' ')}">Marcar um rolê</button>` : ''}${ids.length === 2 && apart.length ? `<button class="btn quiet small" data-act="bridge" data-id="${ids[0]}" data-item="${ids[1]}">Apresentar</button>` : ''}</div>`;
  };
  // Uma lista do mapa dentro da gaveta: o pedaço da página já existe, aqui vai só o miolo.
  const pocket = (key, html, hint, now) => fold(key, `<section>${html}</section>`, hint, now).slice(9, -10);
  const fansView = () => {
    const top = Pontes.themes(state.people), lit = fanNow(), list = lit && !top.some(it => it.key === lit.key) ? [...top, lit] : top;
    return !list.length ? '' : pocket('gostos', `<h2>Quem gosta do mesmo</h2><p class="soft">Um toque acende quem curte a mesma coisa.</p><div class="topics">${list.map(({ key, icon, label, ids }) => `<button type="button" class="topic" data-act="fio-fan" data-key="${esc(key)}" aria-pressed="${fio.fan === key}">${icon} ${esc(label)} <small>${ids.length}</small></button>`).join('')}</div>`, list.slice(0, 3).map(it => esc(it.label)).join(', '), !!fio.fan);
  };
  const fioCard = () => {
    const p = find(fio.on);
    if (!p) { const fan = fanNow(); return fan ? fanCard(fan) : ''; }
    const n = esc(nick(p)), map = Fios.know(state.people), { near, far } = Fios.circle(map, p.id), from = find(fio.trail[0]), lost = fio.trail.length === 1;
    if (fio.link) return `<div class="fc-who">${face(p)}<div><h2>Quem ${n} conhece?</h2><p>Toque nos planetas. Outro toque solta o fio.</p></div></div><div class="row"><button class="btn small" data-act="fio-done">Pronto</button></div>`;
    const luas = fio.trail.length < 2 && p.moons?.length ? `<div class="fc-far fc-luas"><span>Gente próxima de ${n}</span><div class="topics">${moonChips(p)}</div></div>` : '';
    // Por quem você conheceu essa pessoa, e quem ela trouxe.
    const line = lost ? `${esc(nick(from))} e ${n} ainda não se conhecem.` : fio.trail.length > 1 ? esc(fioTrail(map, fio.trail)) : `${near.length ? `Conhece ${esc(kinNames(near))}.` : 'Por enquanto, só conhece você.'} ${esc(cameBy(p))}`;
    const pair = !lost && fio.trail.length === 2 && map.get(from.id).get(p.id), kins = pair ? `<div class="fc-far fc-kin"><span id="kin-q">Que laço é esse?</span><div class="topics" role="group" aria-labelledby="kin-q">${kinChips('fio-kin', pair.kin)}</div></div>` : '';
    const ways = !lost && fio.trail.length < 2 && far.length ? `<div class="fc-far"><span>Amigos de amigos</span><div class="topics">${far.slice(0, 12).map(q => `<button type="button" class="topic" data-act="fio-way" data-id="${q.id}">${face(find(q.id))}<span>${esc(nick(find(q.id)))} <small>via ${esc(nick(find(q.via[0])))}</small></span></button>`).join('')}</div></div>` : '';
    return `<div class="fc-who">${face(p)}<div><h2>${n}</h2><p>${line}</p></div><button class="x" data-act="fio-off" aria-label="Apagar os fios de ${n}">×</button></div>${ways}${kins}${luas}<div class="row">${lost ? `<button class="btn small" data-act="fio-tie">Ligar os dois</button>` : fio.trail.length > 2 ? '' : state.people.length < 2 ? `<button class="btn small" data-act="add">Chamar mais gente</button>` : `<button class="btn small" data-act="fio-link">Ligar a alguém</button>`}${lost || fio.trail.length > 2 ? `<button class="btn ${lost ? 'quiet ' : ''}small" data-act="bridge" data-id="${from.id}" data-item="${p.id}">Apresentar</button>` : ''}${lost ? '' : `<a class="btn quiet small" href="#/p/${p.id}">Ver o mundim</a>`}</div>`;
  };
  // Passeios prontos pelo céu: um toque acende o caminho.
  const toursView = () => {
    const list = Fios.tours(state.people);
    return !list.length ? '' : pocket('passeios', `<h2>Passeios pelo céu</h2><p class="soft">Um toque acende o caminho.</p><ul class="list">${list.map(({ key, on, ends, trail }) => {
      const [a, b] = (ends || [trail[0], trail.at(-1)]).map(find), it = {
        longe: () => ['Os planetas mais distantes', `De ${nick(a)} até ${nick(b)}, ${trail.length - 1} apertos de mão.`],
        elo: () => [`${nick(find(on))} junta as turmas`, `É por ${nick(find(on))} que ${nick(b)} chega até ${nick(a)}.`],
        fila: () => ['Quem trouxe quem', `${nick(a)} trouxe ${trail.slice(1).map(id => nick(find(id))).join(', que trouxe ')}.`],
      }[key]();
      return `<li><button type="button" class="item" data-act="fio-tour" data-key="${key}">${on ? face(find(on)) : duo(a, b)}<div><h3>${esc(it[0])}</h3><p class="soft">${esc(it[1])}</p></div></button></li>`;
    }).join('')}</ul>`, 'Quem tá longe, quem junta as turmas');
  };
  // Embaixo do céu, a mesma coisa em palavras: serve pra ler rápido e pra quem não enxerga o desenho.
  const FIO_ROWS = 12;
  const fioFound = () => { const words = plain(fio.q).split(/\s+/).filter(Boolean); return [...state.people].sort((a, b) => Oi.byName(a, b)).filter(p => { const text = plain(`${p.name} ${p.group}`); return words.every(w => text.includes(w)); }); };
  const fioRows = () => {
    const map = Fios.know(state.people), list = fioFound(), shown = fio.wide || list.length <= FIO_ROWS + 3 ? list : list.slice(0, FIO_ROWS), more = list.length - shown.length;
    if (!list.length) return `<p class="soft">Ninguém com “${esc(fio.q.trim())}” neste céu.</p>`;
    return `<ul class="list">${shown.map(p => {
      const { near, far } = Fios.circle(map, p.id);
      return `<li><button type="button" class="item" data-act="fio-see" data-id="${p.id}">${face(p)}<div><h3>${esc(p.name)}</h3><p class="soft">${near.length ? `Conhece ${esc(kinNames(near))}` : 'Por enquanto, só conhece você'}</p>${far.length ? `<p class="soft">Amigo de amigo: ${esc(names(far.map(q => q.id)))}</p>` : ''}</div></button></li>`;
    }).join('')}</ul>${more ? `<button type="button" class="btn quiet fio-more" data-act="fio-wide">Mostrar mais ${more}</button>` : ''}`;
  };
  const fioWords = () => {
    const n = Fios.web(state.people).length;
    return `<h2>${n ? plural(n, 'fio entre vocês', 'fios entre vocês') : 'Nenhum fio ainda'}</h2><p class="soft">Quem é da mesma turma ou já se encontrou com você vem ligado. O resto, conte você.</p>${!n && state.people.length > 1 ? '<button type="button" class="btn fio-begin" data-act="fio-begin">Ligar quem se conhece</button>' : ''}${state.people.length > FIO_ROWS ? `<div class="find"><label class="sr" for="fio-q">Achar alguém no céu</label><input id="fio-q" type="search" enterkeyhint="go" placeholder="Achar alguém no céu" value="${esc(fio.q)}" autocomplete="off"></div>` : ''}<div class="fio-rows">${fioRows()}</div>`;
  };
  // Duplas que ainda não se conhecem e já têm assunto. paired: as que você disse que não combinam.
  const PAIR_KEY = 'mundim-pontes';
  let paired = []; try { paired = Pontes.clean(JSON.parse(localStorage.getItem(PAIR_KEY))); } catch { /* todas valem */ }
  const duo = (a, b) => `<span class="twain" aria-hidden="true">${face(a)}<i></i>${face(b)}</span>`;
  const mutual = (a, b) => { const map = Fios.know(state.people); return [...map.get(a.id).keys()].filter(id => map.get(b.id).has(id)); };
  const pairsView = () => {
    const list = Pontes.of(state.people, Oi.today(), paired);
    return !list.length ? '' : pocket('apresentar', `<h2>Apresentar amigos</h2><p class="soft">Iam se dar bem: ainda não se conhecem, mas o assunto já existe.</p><ul class="list">${list.map(({ a, b, both, via }) => `<li><button type="button" class="item" data-act="bridge" data-id="${a.id}" data-item="${b.id}">${duo(a, b)}<div><h3>${esc(nick(a))} e ${esc(nick(b))}</h3><p class="soft">${both.slice(0, 2).map(l => `${l.icon} ${esc(l.text)}`).join(', ')}</p>${via.length ? `<p class="soft">Com a ajuda de ${esc(names(via))}</p>` : ''}</div></button></li>`).join('')}</ul>`, `${esc(nick(list[0].a))} e ${esc(nick(list[0].b))} iam se dar bem`);
  };
  // Será que se conhecem? Uma perguntinha por vez, e cada sim puxa um fio. O que você já respondeu fica só neste aparelho.
  const WONDER_KEY = 'mundim-perguntas', WONDERS = 2000;
  // again: a pergunta que volta pra tela (depois de desfazer ou voltar). back: a última que levou um não.
  let doubt = { done: [], last: [], tied: null, again: '', back: '' }; try { doubt.done = Pontes.clean(JSON.parse(localStorage.getItem(WONDER_KEY)), WONDERS); } catch { /* pergunta de novo */ }
  const wonderNow = () => { const list = Fios.wonder(state.people, doubt.done); return list.find(it => it.key === doubt.again) || list.find(it => !doubt.last.includes(it.a) && !doubt.last.includes(it.b)) || list[0] || null; };
  const kinChips = (act, kin) => Fios.KINS.map(k => `<button type="button" class="topic" data-act="${act}" data-key="${k.key}" aria-pressed="${kin === k.key}"><i aria-hidden="true">${k.icon}</i>${k.name}</button>`).join('');
  const wonderView = () => {
    if (state.people.length < 3) return '';
    const [x, y] = (doubt.tied || []).map(find), knot = x && y && Fios.know(state.people).get(x.id).get(y.id);
    if (knot) return `<h2>Será que se conhecem?</h2><div class="wonder" role="group" aria-label="${esc(nick(x))} e ${esc(nick(y))}">${duo(x, y)}<h3 tabindex="-1">Fio puxado!</h3><p class="soft" id="wonder-q">Que laço ${esc(nick(x))} e ${esc(nick(y))} têm?</p><div class="chips" role="group" aria-labelledby="wonder-q">${kinChips('wonder-kin', knot.kin)}</div><div class="row"><button type="button" class="btn small" data-act="wonder-next">Próxima pergunta</button></div></div>`;
    const back = doubt.back ? '<button type="button" class="btn plain small" data-act="wonder-back">Voltar uma</button>' : '', it = wonderNow();
    if (!it) return back && `<h2>Será que se conhecem?</h2><div class="wonder"><h3 tabindex="-1">Acabaram as perguntas</h3><p class="soft">Quando chegar gente nova, eu fico curioso de novo.</p><div class="row">${back}</div></div>`;
    const [a, b] = [find(it.a), find(it.b)], pals = it.via.slice(0, 2);
    return `<h2>Será que se conhecem?</h2><div class="wonder">${duo(a, b)}<h3 tabindex="-1">${esc(nick(a))} e ${esc(nick(b))}</h3><p class="soft">${pals.length ? `${esc(names(pals))} ${pals.length > 1 ? 'conhecem' : 'conhece'} ${esc(nick(a))} e ${esc(nick(b))}.` : 'Cada sim puxa um fio no seu céu.'}</p><div class="row"><button type="button" class="btn small" data-act="wonder-yes" data-id="${a.id}" data-item="${b.id}">Sim</button><button type="button" class="btn quiet small" data-act="wonder-no" data-id="${a.id}" data-item="${b.id}">Não</button><button type="button" class="btn plain small" data-act="wonder-no" data-id="${a.id}" data-item="${b.id}">Não sei</button>${back}</div></div>`;
  };
  const paintWonder = to => { const box = $('.fio-wonder'); if (!box) return; box.innerHTML = wonderView(); askPics(); $(to, box)?.focus({ preventScroll: true }); };
  // Rodinhas de quem já se conhece e anda sem se ver com você.
  const crewsView = () => {
    const list = Fios.huddles(state.people, Oi.today());
    return !list.length ? '' : pocket('juntar', `<h2>Juntar quem já se conhece</h2><p class="soft">Esse povo já se conhece. Só falta a data.</p><ul class="list">${list.map(({ ids, club, since }) => {
      const all = ids.map(find), some = all.length > 4 ? [...all.slice(0, 3).map(nick), `mais ${all.length - 3}`] : all.map(nick);
      return `<li><button type="button" class="item" data-act="huddle" data-id="${ids[0]}" data-item="${ids.slice(1).join(' ')}"><span class="heap" aria-hidden="true">${all.slice(0, 3).map(face).join('')}</span><div><h3>${club ? esc(club) : esc(listed(some))}</h3><p class="soft">${club ? `${esc(listed(some))}. ` : ''}${since === null ? 'Nenhum encontro anotado ainda.' : `Último encontro ${ago(since)}.`}</p></div></button></li>`;
    }).join('')}</ul>`, 'Esse povo já se conhece. Só falta a data');
  };
  const bridgeDialog = (a, b) => {
    const both = Pontes.shared(a, b), via = mutual(a, b), [m, n] = [a, b].map(p => esc(nick(p))), free = [a, b].every(p => !(p.plan && Role.of(p, Oi.today()))), ids = `data-id="${a.id}" data-item="${b.id}"`;
    open(`Apresentar ${m} e ${n}`, `<div class="stackd bridge">${duo(a, b)}
      <p>${both.length ? `Assunto não falta: ${esc(listed(both.map(l => l.text)))}.` : 'Às vezes é só um palpite, e palpite de amigo costuma dar certo.'}${via.length ? ` ${esc(names(via))} já ${via.length > 1 ? 'conhecem' : 'conhece'} ${m} e ${n}, e pode${via.length > 1 ? 'm' : ''} ajudar.` : ''}</p>
      <div class="ways"><button class="btn" data-act="bridge-ask" ${ids}>Perguntar pra ${m}</button><button class="btn" data-act="bridge-ask" data-id="${b.id}" data-item="${a.id}">Perguntar pra ${n}</button>${free ? `<button class="btn quiet" data-act="bridge-meet" ${ids}>Marcar um rolê a três</button>` : ''}</div>
      <div class="row last"><button class="btn plain" data-act="bridge-done" ${ids}>Já se conhecem</button>${both.length ? `<button class="btn plain" data-act="bridge-off" ${ids}>Não combina</button>` : ''}</div></div>`);
    askPics();
  };
  const fioSize = () => (main.clientWidth >= 860 ? 80 : state.people.length > 14 ? 60 : state.people.length > 7 ? 68 : 78);
  const SNAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.500" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="2.200"/><path d="m4 17 4.500-3.500 3 2.200 4-4.200L20.500 16"/></svg>';
  const fioHint = () => (state.people.length < 2 ? 'Com mais gente no céu, os fios aparecem aqui.' : fio.spin ? 'Arraste pro lado pra girar. Toque em alguém pra trazer pra frente.' : !Fios.web(state.people).length ? 'Quem já se conhece? Conte e nasce um fio.' : 'Toque em alguém pra ver as amizades.');
  // O céu se enchendo de novo, de quem chegou primeiro até hoje. Qualquer toque mostra todo mundo na hora.
  let parade = null;
  const endParade = (text = fioHint()) => { if (!parade) return; clearTimeout(parade); parade = null; teia?.cast(null); const p = $('.fios .band-in p'), b = $('.fio-play'); if (p) p.textContent = text; if (b) { b.classList.remove('on'); b.ariaLabel = b.title = 'Ver a turma chegar'; } };
  const arrival = (it, i) => {
    const n = nick(find(it.id)), at = `${Oi.MONTHS[Number(it.date.slice(5, 7)) - 1].slice(0, 3)} de ${it.date.slice(0, 4)}`, some = it.knows.length > 2 ? [...it.knows.slice(0, 2).map(id => nick(find(id))), `mais ${it.knows.length - 2}`] : it.knows.map(id => nick(find(id)));
    return `${at[0].toUpperCase()}${at.slice(1)}: ${i ? it.by ? `${n} chegou por ${nick(find(it.by))}.` : some.length ? `${n} chegou, e já conhece ${listed(some)}.` : `${n} chegou.` : `tudo começou com ${n}.`}`;
  };
  const startParade = () => {
    if (parade) return endParade();
    const steps = Fios.story(state.people, Oi.today()), p = $('.fios .band-in p'), b = $('.fio-play'), slow = steps.length <= 14, pace = slow ? 1700 : Math.max(240, 15000 / steps.length);
    fio = { ...fio, on: null, trail: [], link: false, fan: '' }; paintFio(); teia.home(); teia.cast([], true); p.textContent = 'Era uma vez um céu vazio…'; b.classList.add('on'); b.ariaLabel = b.title = 'Mostrar todo mundo';
    scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    const next = i => {
      if (i === steps.length) { const n = Fios.web(state.people).length; Som.play('surpresa'); endParade(`Hoje é assim: ${plural(steps.length, 'planeta', 'planetas')}${n ? ` e ${plural(n, 'fio', 'fios')}` : ''}.`); return; }
      teia.cast(steps.slice(0, i + 1).map(q => q.id)); Som.play('toque');
      if (slow) p.textContent = arrival(steps[i], i); else { const text = `${steps[i].date.slice(0, 4)}: ${plural(i + 1, 'planeta', 'planetas')}`; if (p.textContent !== text) p.textContent = text; }
      parade = setTimeout(next, i === steps.length - 1 ? 1900 : pace, i + 1);
    };
    parade = setTimeout(next, 1100, 0);
  };
  const viewFios = () => {
    const w = main.clientWidth, few = state.people.length < 2;
    return `<section class="sky fios" data-hour="${hour()}" aria-label="Quem conhece quem" style="--size:${fioSize()}px">${space(w, 900)}<i class="comet" aria-hidden="true"></i>${clouds(w, 96, 4)}<canvas aria-hidden="true"></canvas>
      <div class="fio-field" role="group" aria-label="Planetas">${sunView({ x: 0, y: 0, r: Math.round(fioSize() * 0.52) })}${state.people.map(p => `<button type="button" class="planet" data-fio="${p.id}">${face(p)}<span class="name">${esc(nick(p))}</span></button>`).join('')}</div>
      <div class="band-in"><h1>Quem conhece quem</h1><p role="status">${fioHint()}</p></div>
      <div class="fio-tools"><button type="button" data-act="fio-zoom" data-to="0.69" aria-label="Afastar">−</button>${few ? '' : `<button type="button" class="fio-play" data-act="fio-play" aria-label="Ver a turma chegar" title="Ver a turma chegar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500Z"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.500" y="6.500" width="11" height="11" rx="2"/></svg><span>Chegada</span></button><button type="button" class="fio-snap" data-act="sky-card" aria-label="Postal de todo mundo" title="Postal de todo mundo">${SNAP}<span>Postal</span></button><button type="button" class="fio-orb" data-act="fio-spin" aria-pressed="${fio.spin}" aria-label="Girar o céu" title="Girar o céu"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.200"/><path d="M8.200 9.600C4.800 10.300 2.500 11.500 2.500 12.900c0 2.100 4.300 3.600 9.500 3.600 1 0 2-.1 2.900-.200M18.800 15.200c1.700-.6 2.700-1.400 2.700-2.300 0-1.400-2.300-2.600-5.700-3.300M12.800 14l2.400 2.300-2.400 2.200"/></svg><span>Girar</span></button>`}<button type="button" data-act="fio-zoom" data-to="1.45" aria-label="Aproximar">+</button></div>
      <div class="fio-card" role="status"></div></section><div class="page"><section class="fio-wonder fio-list">${wonderView()}</section><section class="chest fio-chest"><h2>Juntar a turma</h2><div class="drawers"><section class="fio-crews fio-list">${crewsView()}</section><section class="fio-pairs fio-list">${pairsView()}</section><section class="fio-fans fio-list">${fansView()}</section><section class="fio-tours fio-list">${toursView()}</section></div></section><section class="fio-words">${fioWords()}</section></div>`;
  };
  // O que está aceso, do jeito que a tela dos fios entende.
  const fioLook = () => {
    const fan = fanNow();
    if (fan) { const map = Fios.know(state.people), { ids } = fan; return { on: null, link: false, trail: [], near: new Set(ids), far: new Set(), keys: new Set(ids.flatMap((a, i) => ids.slice(i + 1).filter(b => map.get(a).has(b)).map(b => Fios.key(a, b)))), soft: new Set(), fans: ids }; }
    const map = Fios.know(state.people), on = fio.on, { near, far } = Fios.circle(map, on), trail = fio.trail.length > 1 ? fio.trail : [], keys = trail.length ? trail.slice(1).map((id, i) => Fios.key(trail[i], id)) : near.map(q => Fios.key(on, q.id));
    return { fans: [], on, link: fio.link, trail, near: new Set(trail.length ? trail.filter(id => id !== on) : near.map(q => q.id)), far: new Set(trail.length || fio.link ? [] : far.map(q => q.id)), keys: new Set(keys), soft: new Set(trail.length || fio.link ? [] : far.flatMap(q => q.via.map(v => Fios.key(v, q.id)))) };
  };
  // Um fio do caminho aceso sumiu (desfazer, outra aba, alguém que saiu do céu): procura outro caminho, ou apaga.
  const mendTrail = () => {
    const [from] = fio.trail, map = Fios.know(state.people);
    if (fio.on && !map.has(fio.on)) fio = { ...fio, on: null, trail: [], link: false };
    else if (from && !fio.trail.every((id, i) => map.has(id) && (!i || map.get(id).has(fio.trail[i - 1])))) fio.trail = map.has(from) ? Fios.path(map, from, fio.on) || [from] : [];
  };
  const paintFio = (more = {}) => {
    const root = $('.fios'); if (!root || !teia) return;
    mendTrail(); if (fio.on || !fanNow()) fio.fan = '';
    for (const b of document.querySelectorAll('.fio-fans [data-key]')) b.setAttribute('aria-pressed', b.dataset.key === fio.fan);
    const look = fioLook(), card = $('.fio-card', root), map = Fios.know(state.people);
    const html = fioCard(); if (fioCard.last !== html || !card.firstChild) { card.innerHTML = fioCard.last = html; } root.classList.toggle('lit-up', !!fio.on || !!fio.fan); root.classList.toggle('linking', fio.link);
    for (const el of root.querySelectorAll('[data-fio]')) {
      const id = el.dataset.fio, p = find(id), tied = look.near.has(id), knows = [...map.get(id).keys()];
      el.classList.toggle('on', id === look.on); el.classList.toggle('near', tied); el.classList.toggle('far', look.far.has(id));
      el.setAttribute('aria-pressed', fio.link ? tied : id === look.on);
      el.setAttribute('aria-label', fio.link && id !== look.on ? `${p.name}, ${tied ? 'ligado' : 'sem fio'}` : `${p.name}. ${knows.length ? `Conhece ${names(knows)}` : 'Só conhece você'}`);
    }
    teia.show(look, more); askPics();
  };
  const startFios = () => {
    const root = $('.fios'), size = fioSize(), now = Oi.today(), list = Fios.web(state.people), r = root.getBoundingClientRect();
    if (fio.on && !find(fio.on)) fio = { ...fio, on: null, trail: [], link: false };
    const plan = () => Fios.layout(state.people, Fios.web(state.people), { size, ratio: r.width / Math.max(200, r.height - 210) }), { points, box } = plan();
    teia = Teia.start(root, { size, points, box, list, still: calm(), deep: fio.spin, plan, people: new Map(state.people.map(p => [p.id, { group: p.group, hue: p.group ? clubHue(p.group) : 0, fresh: freshOf(Oi.status(p, now).ratio), moons: (p.moons || []).map(m => ({ name: m.name, hue: Luas.hue(m) })) }])),
      air: () => {
        const card = $('.fio-card', root), head = $('.band-in', root), top = head.offsetTop + $('h1', head).offsetTop + 4, lit = fio.on || fio.fan;
        // Na tela larga o cartão mora do lado, e o céu fica com o resto.
        if (lit && (r.width >= 860 || matchMedia('(orientation: landscape) and (max-height: 560px)').matches)) return r.height < 500 ? [62, 52, card.offsetLeft + card.offsetWidth + 34] : [top, 52, card.offsetLeft + card.offsetWidth + 12];
        return [lit ? top : head.offsetTop + head.offsetHeight + 14, lit ? card.offsetHeight + 22 : 52];
      },
      onTap: id => {
        if (parade) return endParade();
        if (fio.link) {
          if (id === fio.on) return;
          const p = find(fio.on), q = find(id), tied = Fios.know(state.people).get(p.id).has(id);
          (tied ? Fios.cut : Fios.tie)(p, q, state.people); fio.n++; save(); Som.play(tied ? 'toque' : 'nasceu'); teia.threads(Fios.web(state.people)); paintFio({ stay: true }); return;
        }
        // O segundo toque conta o caminho entre os dois. Tocar de novo no mesmo mostra só a volta dele, e depois apaga.
        if (fio.on && id !== fio.on && Fios.circle(Fios.know(state.people), fio.on).near.every(q => q.id !== id) && Fios.path(Fios.know(state.people), fio.on, id)) discover('fios');
        if (id === fio.on) { if (fio.trail.length) fio.trail = []; else fio.on = null; } else { fio.trail = fio.on ? Fios.path(Fios.know(state.people), fio.on, id) || [fio.on] : []; fio.on = id; }
        paintFio();
      },
      onFree: () => { if (parade) return endParade(); if (fio.link || (!fio.on && !fio.fan)) return; fio.on = null; fio.trail = []; fio.fan = ''; paintFio(); } });
    teia.plan = plan;
    if (fio.on || fio.fan) paintFio(); else paintFio({ stay: true });
  };
  // Acabou de mexer nos fios: o céu se arruma, e dá pra desfazer tudo de uma vez.
  const fioSaved = (text, was) => { const { points, box } = teia.plan(); teia.threads(Fios.web(state.people)); teia.settle(points, box); $('.fio-words').innerHTML = fioWords(); $('.fios .band-in p').textContent = fioHint(); $('.fio-wonder').innerHTML = wonderView(); $('.fio-crews').innerHTML = crewsView(); $('.fio-pairs').innerHTML = pairsView(); $('.fio-tours').innerHTML = toursView(); askPics(); paintFio(); undoCopy = was; undoAlbum = album; undoStar = false; toast(text, true); };

  // ---------- sacola de presentes ----------
  const BAG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M17 25l4-15 9 3-2 12Z" fill="#ffcf57"/><path d="M29 25V9h13v16Z" fill="#7fb4ff"/><path d="M35.500 9v16M29 16h13" stroke="#fff" stroke-width="2.500"/><path d="M35.500 9c-6 0-7-6-3-6 2 0 3 3 3 6 0-3 1-6 3-6 4 0 3 6-3 6Z" fill="#ff7a9c"/><path d="M22 24c0-13 20-13 20 0" fill="none" stroke="#b5476b" stroke-width="3" stroke-linecap="round"/><path d="M11 23h42l3 31a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6Z" fill="#ff9dbd"/><path d="M11 23h42l.6 6H10.400Z" fill="#ffc1d5"/><g fill="#5b2440"><circle cx="25" cy="41" r="2.400"/><circle cx="39" cy="41" r="2.400"/></g><path d="M28 46q4 4 8 0" fill="none" stroke="#5b2440" stroke-width="2.200" stroke-linecap="round"/><g fill="#ff6f94" opacity=".6"><circle cx="19" cy="46" r="3"/><circle cx="45" cy="46" r="3"/></g></svg>';
  const bagCard = () => { const n = Sacola.of(state.people, Oi.today()).total; return `<a class="album-card bag-card" href="#/presentes">${BAG}<span><b>Sacola de presentes</b>${n ? `${plural(n, 'ideia guardada', 'ideias guardadas')} pra dar` : 'Ideias pra todo mundo, num lugar só'}</span></a>`; };
  const BARE = 6;
  const viewBag = () => {
    const s = Sacola.of(state.people, Oi.today()), when = r => r.b ? `Aniversário ${until(r.b.inDays)}` : 'Sem data de aniversário';
    const top = r => `<a class="item" href="#/p/${r.p.id}">${face(r.p)}<div><h3>${esc(r.p.name)}</h3><p class="soft">${when(r)}</p></div></a>`;
    const tick = (p, g) => `<label class="check"><input type="checkbox" data-gift="${g.id}" data-id="${p.id}" ${g.done ? 'checked' : ''}><span>${linkify(g.text)}${g.done ? `<span class="soft given">Pra ${esc(nick(p))}${g.doneAt ? `, ${dayMonth(g.doneAt)}${g.doneAt.slice(0, 4) === Oi.today().slice(0, 4) ? '' : ` de ${g.doneAt.slice(0, 4)}`}` : ''}</span>` : ''}</span></label>`;
    const lone = r => `<li class="bagged">${top(r)}<div class="chips">${r.ideas.map(g => `<button type="button" class="idea" data-act="idea" data-id="${r.p.id}" data-text="${esc(g.text)}" aria-label="Guardar pra ${esc(nick(r.p))}: ${esc(g.text)}"><i aria-hidden="true">${g.icon}</i>${esc(g.text)}</button>`).join('')}</div></li>`;
    return `${band('Sacola de presentes', 'Tudo que você anotou pra dar.')}<div class="page gifts"><div class="grid">
      <section><h2>Já escolhidos</h2>${s.picked.length ? `<ul class="list">${s.picked.map(r => `<li class="bagged">${top(r)}${r.items.map(g => tick(r.p, g)).join('')}</li>`).join('')}</ul>` : `<p class="soft">A sacola está vazia. ${s.bare.length ? 'Toque numa ideia pra guardar a primeira, ou anote' : 'Anote'} uma sua.</p>`}
      <div class="row under"><button type="button" class="btn" data-act="keep">Guardar uma ideia</button>${s.picked.length ? '<button type="button" class="btn quiet" data-act="bag-copy">Copiar a lista</button>' : ''}</div>
      ${s.given.length ? `<details class="more"><summary>Já dei ${plural(s.given.length, 'presente', 'presentes')}</summary><ul class="list">${s.given.map(q => `<li class="item">${tick(q.p, q.g)}</li>`).join('')}</ul></details>` : ''}</section>
      ${s.bare.length ? `<section class="ideas-for"><h2>Ainda sem ideia</h2><ul class="list">${s.bare.slice(0, BARE).map(lone).join('')}</ul>${s.bare.length > BARE ? `<details class="more rest"><summary>Mais ${plural(s.bare.length - BARE, 'pessoa', 'pessoas')}</summary><ul class="list">${s.bare.slice(BARE).map(lone).join('')}</ul></details>` : ''}</section>` : ''}
    </div></div>`;
  };

  // ---------- o ano no céu ----------
  // year: o ano escolhido (null = o de agora). star: a estrela que está contando a história. turn: qual leva de lembranças aparece.
  let sky365 = { year: null, star: null, turn: 0 };
  const yearNow = () => { const all = Ano.years(state.people), want = sky365.year; return want && all.includes(want) ? want : Ano.start(state.people, Oi.today()); };
  const yearData = (year = yearNow()) => Ano.of(state.people, year, Oi.today());
  const starWord = n => n === 1 ? 'Uma conversa virou estrela' : `${n} conversas viraram estrelas`;
  const NOTES = 4;
  // A espiral: um pontinho por dia, uma estrela por conversa.
  const galaxy = (d, size, names = true) => {
    const R = size / 2 - 4, tall = Math.round(size * (names ? 0.87 : 1)), at = q => `${(q.x * R).toFixed(1)} ${(q.y * R).toFixed(1)}`, scale = (size < 200 ? 0.5 : d.stars.length > 220 ? 0.66 : d.stars.length > 110 ? 0.82 : 1.05);
    const dots = [[], []]; for (let i = 0; i < d.days; i += names ? 1 : 3) { const q = Ano.spot(i, d.days); dots[i <= d.today ? 0 : 1].push(`M${at(q)}h0`); }
    return `<svg class="galaxy" viewBox="${-size / 2} ${-tall / 2} ${size} ${tall}" width="${size}" height="${tall}" aria-hidden="true"><defs>${TONES.map((c, i) => `<radialGradient id="h${names ? '' : 'm'}${i}"><stop stop-color="${c}" stop-opacity=".85"/><stop offset=".3" stop-color="${c}" stop-opacity=".38"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><path class="days" d="${dots[0].join('')}"/><path class="days next" d="${dots[1].join('')}"/>
      ${names && !d.over ? `<circle class="today" r="6.500" transform="translate(${at(Ano.spot(d.today, d.days))})"/>` : ''}
      ${d.stars.map((s, i) => `<g class="star" data-i="${i}" transform="translate(${at(Ano.spot(s.day, d.days, s.turn))}) scale(${scale})" style="--tone:${tone(s.who[0])};--d:${(s.day / d.days * 2.6).toFixed(2)}s"><g><circle r="${names ? 15 : 10}" fill="url(#h${names ? '' : 'm'}${TONES.indexOf(tone(s.who[0]))})"/><path d="${Ano.SPARK}"/></g></g>`).join('')}
      ${names ? Oi.MONTHS.map((m, i) => { const q = Ano.monthSpot(i, d.days); return `<text class="mo" x="${(q.x * R).toFixed(1)}" y="${(q.y * R + 4).toFixed(1)}">${m.slice(0, 3)}</text>`; }).join('') : ''}
      <text class="yr" y="${names ? 11 : 9}">${d.year}</text></svg>`;
  };
  const HOW = { Pessoalmente: 'cara a cara', 'Ligação': 'por ligação', WhatsApp: 'pelo WhatsApp', 'Rede social': 'na rede social' };
  const starTale = d => {
    const s = d.stars[sky365.star], who = s && listed(s.who.map(q => esc(nick(q))));
    return `<button type="button" data-act="star" data-to="-1" aria-label="Estrela anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <p aria-live="polite">${s ? `<b>${who}</b> <span>${dayMonth(s.date)}${HOW[s.via] ? `, ${HOW[s.via]}` : ''}</span>${s.note ? `<q>${esc(s.note)}</q>` : ''}` : `<b>Toque numa estrela</b><span>cada uma é um papo de vocês</span>`}</p>
      <button type="button" data-act="star" data-to="1" aria-label="Próxima estrela"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  };
  const noteCards = d => { const pages = Math.max(1, Math.ceil(d.memories.length / NOTES)), at = (sky365.turn % pages) * NOTES; return d.memories.slice(at, at + NOTES).map((s, i) => `<li style="--i:${i}"><i aria-hidden="true">${Gostos.of(s.note).kind === 'placa' ? '💬' : Gostos.of(s.note).icon}</i><p>${esc(s.note)}</p><span>${listed(s.who.map(q => esc(nick(q))))}, ${Number(s.date.slice(8))} de ${Oi.MONTHS[Number(s.date.slice(5, 7)) - 1].slice(0, 3)}</span></li>`).join(''); };
  // Doze flores: quanto mais papo, mais alta. Mês quietinho vira broto.
  const flowerBed = d => {
    const w = Math.min(main.clientWidth - 24, 620), h = 190, top = Math.max(...d.months, 1), gap = w / 12, sway = dice(9), now = d.over ? 11 : Number(Oi.today().slice(5, 7)) - 1;
    const one = (n, m) => {
      const x = gap * (m + 0.5), y = h - 34, tall = n ? 26 + 84 * Math.sqrt(n / top) : 9, lean = (sway() - 0.5) * 12, r = n ? 6.5 + 4 * n / top : 0, hue = TONES[(m * 5 + 2) % TONES.length];
      const petals = n ? Array.from({ length: 6 }, (_, i) => `<circle cx="${(Math.cos(i * 1.0472) * r * 0.82).toFixed(1)}" cy="${(Math.sin(i * 1.0472) * r * 0.82).toFixed(1)}" r="${(r * 0.56).toFixed(1)}"/>`).join('') : '';
      return `<g class="bud ${m > now ? 'later' : ''}" style="--i:${m}" transform="translate(${x.toFixed(1)} ${y})"><g><path class="stem" d="M0 3q${lean.toFixed(1)} ${(-tall * 0.55).toFixed(1)} ${(lean * 0.6).toFixed(1)} ${-tall.toFixed(1)}"/>${n ? `<path class="leaf" d="M${(lean * 0.35).toFixed(1)} ${(-tall * 0.35).toFixed(1)}q9-9 13-1q-6 7-13 1Z"/>` : `<path class="leaf" d="M0-7q-8-7-10 0q5 5 10 0ZM0-7q8-7 10 0q-5 5-10 0Z"/>`}<g transform="translate(${(lean * 0.6).toFixed(1)} ${(-tall).toFixed(1)})" fill="${hue}">${petals}${n ? `<circle r="${(r * 0.46).toFixed(1)}" fill="#ffd257"/>` : ''}</g></g></g><text x="${x.toFixed(1)}" y="${h - 6}">${Oi.MONTHS[m][0]}</text>`;
    };
    return `<svg class="bed" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${Oi.MONTHS.map((m, i) => `${m}: ${plural(d.months[i], 'conversa', 'conversas')}`).join('. ')}"><path class="hill" d="M0 ${h - 26}Q${w / 2} ${h - 46} ${w} ${h - 26}V${h}H0Z"/>${d.months.map(one).join('')}</svg>`;
  };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const yearCard = d => `<a class="year-card" href="#/ano">${galaxy(d, 92, false)}<span><b>Seu ano no céu</b>${d.stars.length ? `${starWord(d.stars.length)} em ${d.year}. Vem ver` : `O céu de ${d.year} tá esperando a primeira estrela`}</span></a>`;
  // ---------- álbum do céu ----------
  const albumPages = () => Album.pages(album, state.people, Oi.today());
  const albumCard = () => {
    const all = albumPages().flatMap(q => q.found), news = all.filter(f => f.fresh), fan = [...news, ...all.filter(f => !f.fresh).reverse()].slice(0, 3);
    return `<a class="album-card" href="#/album"><span class="fan" aria-hidden="true">${(fan.length ? fan : [{ id: 'oi' }]).map(f => Album.art(f.id)).join('')}</span><span><b>Álbum do céu</b>${news.length && news.length === all.length ? `Já nasceu com ${plural(all.length, 'figurinha', 'figurinhas')}. Vem ver` : news.length ? `${plural(news.length, 'figurinha nova', 'figurinhas novas')} esperando você` : all.length ? `${plural(all.length, 'figurinha colada', 'figurinhas coladas')}` : 'Esperando a primeira figurinha'}</span></a>`;
  };
  const viewAlbum = () => {
    if (!state.people.length) return welcome();
    const list = albumPages(), all = list.flatMap(q => q.found), n = all.length, mixed = all.some(f => !f.fresh);
    // Quem abriu o álbum já viu as novidades: a etiqueta some na próxima vez.
    if (album.fresh.length) { album = { ...album, fresh: [] }; saveAlbum(); }
    clearTimeout(popTimer); popTimer = 0; popping = []; foundEl.classList.remove('on');
    return `${band('Álbum do céu', n ? `${plural(n, 'figurinha colada', 'figurinhas coladas')}. Nenhuma sai mais daqui.` : 'Cada coisa vivida vira uma figurinha.')}<div class="page"><div class="leaves">${list.map((q, i) => `<section class="album-leaf" data-page="${q.key}"><h2>${q.name}</h2>
      ${q.found.length ? `<ul class="pasted">${q.found.map((f, j) => `<li style="--t:${[-4, 3, -2, 5, -5, 2][(j + i * 2) % 6]}deg;--i:${j}"><button type="button" data-act="figure" data-item="${f.id}">${Album.art(f.id)}<span>${f.name}</span>${f.fresh && mixed ? '<em>nova</em>' : ''}</button></li>`).join('')}</ul>` : ''}
      ${q.clue ? `<p class="clue"><i aria-hidden="true">?</i><span>${q.clue.text}</span></p>` : '<p class="clue whole"><i aria-hidden="true">✨</i><span>Página completa!</span></p>'}</section>`).join('')}</div></div>`;
  };
  // A figurinha de perto: inclina com o dedo e brilha como as raras.
  const figureDialog = id => {
    const f = albumPages().flatMap(q => q.found).find(f => f.id === id); if (!f) return;
    const p = f.who && find(f.who.id);
    open(f.name, `<div class="stackd one-fig"><div class="big-fig"><div class="tilt">${Album.art(id)}<i class="holo" style="--m:url('data:image/svg+xml,${encodeURIComponent(Album.shape(id)).replace(/'/g, '%27')}')"></i></div></div>
      <p class="story">${esc(f.tale(p ? nick(p) : ''))}</p>${f.date ? `<p class="soft">${cap(fullDate(f.date))}</p>` : ''}
      ${p ? `<div class="row"><a class="btn quiet" href="#/p/${p.id}">Ir pro mundim de ${esc(nick(p))}</a></div>` : ''}</div>`);
    Som.play('nasceu');
  };
  const tiltFig = e => {
    const el = e.target.closest?.('.big-fig'); if (!el || calm()) return;
    const b = el.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)), y = Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1));
    el.classList.add('held'); for (const [k, v] of [['--x', x], ['--y', y]]) el.style.setProperty(k, v.toFixed(2));
  };
  dialog.addEventListener('pointermove', tiltFig); dialog.addEventListener('pointerdown', tiltFig);
  dialog.addEventListener('pointerout', e => { const el = e.target.closest?.('.big-fig'); if (el && !el.contains(e.relatedTarget)) { el.classList.remove('held'); el.style.removeProperty('--x'); el.style.removeProperty('--y'); } });

  const viewYear = () => {
    if (!state.people.length) return welcome();
    const d = yearData(), all = [...new Set([Oi.today().slice(0, 4), ...Ano.years(state.people)])].sort().reverse(), w = main.clientWidth, size = Math.min(w - 16, 480, Math.max(300, innerHeight - 330)), next = Number(d.year) + 1, ending = d.over || Oi.today().slice(5) >= '12-01', FACES = 30;
    if (sky365.star >= d.stars.length) sky365.star = null;
    const part = (title, body, cls = '') => `<section class="y-part ${cls}"><h2>${title}</h2>${body}</section>`;
    // Quem recebe o primeiro oi do ano que vem, ou de agora: primeiro quem está com saudade.
    const queue = [...state.people].map(p => ({ p, r: Oi.status(p, Oi.today()).ratio })).sort((a, b) => b.r - a.r).slice(0, 12).map(q => q.p), fresh = d.over ? Oi.today() : `${next}-01-01`;
    return `<article class="sky year" data-hour="noite" data-still><div class="deep">${space(w, Math.max(innerHeight, 500))}<i class="comet" aria-hidden="true"></i></div>
      <div class="y-open"><h1>Seu ano no céu</h1><p>${d.stars.length ? `${starWord(d.stars.length)} em ${d.year}${d.over || ending ? '' : ' até aqui'}.` : `O céu de ${d.year} está esperando a primeira estrela.`}</p>
        ${all.length > 1 ? `<div class="topics years" role="group" aria-label="Ano">${all.map(y => `<button type="button" class="topic" data-act="year" data-item="${y}" aria-pressed="${y === d.year}">${y}</button>`).join('')}</div>` : ''}
        ${galaxy(d, size)}${d.stars.length ? `<div class="tale">${starTale(d)}</div>` : ''}</div>
      ${d.stars.length ? part(d.best === null ? 'Mês a mês' : `${cap(Oi.MONTHS[d.best])} floresceu mais`, flowerBed(d)) : ''}
      ${d.friends.length ? part(d.friends.length > 1 && d.friends.length === state.people.length ? 'Todo mundo brilhou' : 'Quem brilhou no seu céu', `<ul class="y-faces">${d.friends.slice(0, FACES).map(p => `<li><a href="#/p/${p.id}">${face(p)}<span>${esc(nick(p))}</span></a></li>`).join('')}</ul>${d.friends.length > FACES ? `<p>e mais ${d.friends.length - FACES}</p>` : ''}`) : ''}
      ${d.back.length ? part('Fazia tempo, e aí teve papo', `<ul class="y-back">${d.back.map(b => `<li>${face(b.person)}<p><b>${esc(nick(b.person))}</b> floresceu de novo em ${dayMonth(b.date)}, depois de ${span(b.days)}.</p></li>`).join('')}</ul>`) : ''}
      ${d.memories.length ? part('Pra guardar', `<ul class="y-notes">${noteCards(d)}</ul>${d.memories.length > NOTES ? '<button type="button" class="ghosted" data-act="more-notes">Ver outras lembranças</button>' : ''}`) : ''}
      ${d.badges.length ? part('E ainda teve', `<ul class="y-badges">${d.badges.map(b => `<li><i aria-hidden="true">${b.icon}</i><b>${b.n}</b><span>${b.text}</span></li>`).join('')}</ul>`) : ''}
      <section class="y-end"><h2>${ending && !d.over ? `Quem abre ${next} com você?` : 'Quem vai ser a próxima estrela?'}</h2><p>${ending && !d.over ? 'Escolha alguém, e o app lembra você de mandar o primeiro oi do ano.' : 'Toque em alguém pra mandar um oi.'}</p>
        <ul class="y-faces">${queue.map(p => `<li><button type="button" ${ending && !d.over ? `data-act="first-oi" data-date="${fresh}"` : 'data-act="message" data-kind="overdue"'} data-id="${p.id}">${face(p)}<span>${esc(nick(p))}</span></button></li>`).join('')}</ul>
        ${d.stars.length ? '<button type="button" class="btn" data-act="poster">Fazer o cartaz do meu ano</button>' : ''}${sunView({ x: w / 2, y: 0, r: 46 }).replace(/top:0px;/, '')}${clouds(w, 120)}</section></article>`;
  };
  const markStar = () => { const d = yearData(), s = d.stars[sky365.star]; for (const el of main.querySelectorAll('.star.on')) el.classList.remove('on'); const el = s && main.querySelector(`.star[data-i="${sky365.star}"]`); if (el) { el.classList.add('on'); el.parentNode.append(el); } const box = document.createElement('div'); box.innerHTML = starTale(d); $('.tale p').innerHTML = box.querySelector('p').innerHTML; };
  const goStar = i => { const n = yearData().stars.length; sky365.star = ((i % n) + n) % n; Som.play('toque'); markStar(); };
  const posterDialog = async () => {
    const d = yearData(), n = d.stars.length, send = canSend();
    open(`Cartaz de ${d.year}`, `<div class="stackd postal"><canvas id="poster" width="540" height="675" role="img" aria-label="Cartaz com a galáxia do seu ano: ${plural(n, 'conversa', 'conversas')} com ${plural(d.friends.length, 'pessoa', 'pessoas')}"></canvas>
      <p class="soft tipline">Sem o nome de ninguém. Pode postar tranquilo.</p>
      <div class="row">${send ? '<button class="btn" data-act="poster-send">Compartilhar</button>' : ''}<button class="btn ${send ? 'quiet' : ''}" data-act="poster-save">Guardar imagem</button></div><p class="err" role="alert"></p></div>`);
    await document.fonts?.load('600 60px Fredoka').catch(() => {});
    const box = $('#poster'); if (!box) return;
    drawPoster(box, d); box.classList.add('on');
  };
  const drawPoster = (box, d = yearData()) => Ano.poster(box.getContext('2d'), { w: box.width, h: box.height, data: d, tone, line: { title: 'Meu ano no céu', sub: `${plural(d.stars.length, 'conversa', 'conversas')} com ${plural(d.friends.length, 'pessoa querida', 'pessoas queridas')}` } });
  const posterFile = async () => { const [w, h] = Ano.SIZE, big = Object.assign(document.createElement('canvas'), { width: w, height: h }); drawPoster(big); return new File([await new Promise(ok => big.toBlob(ok, 'image/jpeg', 0.93))], `mundim-${yearNow()}.jpg`, { type: 'image/jpeg' }); };

  const cross = p => (list, id, label) => `<button class="x" data-act="remove" data-id="${p.id}" data-list="${list}" data-item="${id}" aria-label="Apagar ${esc(label)}">×</button>`;
  // O que a amizade já construiu. O próximo degrau é surpresa.
  const starLine = p => {
    const n = Vontades.granted(p).length, text = `${plural(n, 'vontade realizada', 'vontades realizadas')}`;
    return !n ? '' : worldOff ? `<p class="soft">⭐ ${text}.</p>` : `<button type="button" class="stars" data-act="show" data-key="estrela"><i aria-hidden="true">⭐</i>${text}</button>`;
  };
  // Os quatro potinhos. poured guarda a altura que você viu por último, pra encher na sua frente depois de um oi.
  const poured = new Map(), INKS = { papo: '#7fb4ff', voz: '#b79bff', abraco: '#ff9dbd', memoria: '#ffcf57' };
  const potsOf = p => Potinhos.of(p, Oi.today(), !!Fuso.at(p));
  const jar = (it, from = it.level, big = '') => { const at = v => (45 * (1 - v)).toFixed(1), id = `pote-${it.key}${big}`; return `<svg class="jar" viewBox="0 0 56 68" aria-hidden="true" style="--ink:${INKS[it.key]};--at:${at(it.level)}px;--was:${at(from)}px"><defs><clipPath id="${id}"><rect x="5" y="13" width="46" height="51" rx="15"/></clipPath></defs><rect class="glass" x="5" y="13" width="46" height="51" rx="15"/><g clip-path="url(#${id})"><g class="juice ${from < it.level ? 'pour' : ''}"><path class="back" d="M-40 19q12-6 24 0t24 0 24 0 24 0 24 0 24 0V120H-40Z"/><path class="front" d="M-40 21q12 5 24 0t24 0 24 0 24 0 24 0 24 0V120H-40Z"/></g></g><path class="shine" d="M13 24v20"/><rect class="cork" x="13" y="4" width="30" height="11" rx="4"/><text x="28" y="49">${it.icon}</text></svg>`; };
  const potsView = p => {
    if (!p.talks.length) return '';
    const list = potsOf(p), was = poured.get(p.id) || list.map(q => q.level);
    if (!poured.has(p.id)) poured.set(p.id, was);
    return fold('potinhos', `<section class="pots" data-id="${p.id}"><h2>Potinhos do mundim</h2><div class="shelf">${list.map((it, i) => `<button type="button" class="pote" data-act="pot" data-id="${p.id}" data-key="${it.key}" aria-label="${it.name}: ${{ cheio: it.level > 0.9 ? 'cheinho' : 'bem servido', metade: 'pela metade', fundinho: 'no fundinho' }[it.mood]}">${jar(it, was[i])}<span aria-hidden="true">${it.name}</span></button>`).join('')}</div></section>`, Potinhos.sum(list));
  };
  // Ele enche quando aparece na tela, não antes.
  // Passou do botão de mandar? Ele acompanha a página, junto com o nome de quem é.
  const sticker = new IntersectionObserver(list => { const bar = $('.stick'), e = list.at(-1); if (!bar) return; const on = !e.isIntersecting && e.boundingClientRect.bottom <= 0; bar.classList.toggle('on', on); bar.inert = !on; });
  const pourer = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { const p = find(e.target.dataset.id); pourer.unobserve(e.target); e.target.classList.add('seen'); if (p) poured.set(p.id, potsOf(p).map(q => q.level)); } }, { threshold: 0.6 });
  const potDialog = (p, key) => {
    const it = potsOf(p).find(q => q.key === key), n = esc(nick(p)), last = Oi.lastTalk(p);
    const say = { papo: ['overdue', `Mandar mensagem`], voz: ['voz', 'Combinar uma ligação'], abraco: ['meet', ''] }[key], did = { papo: ['Já falei', ''], voz: ['Já teve ligação', 'Ligação'], abraco: ['A gente se viu', 'Pessoalmente'] }[key];
    const blank = key === 'memoria' && last && !last.note;
    open(`Potinho de ${it.name.toLowerCase()}`, `<div class="stackd"><div class="idea-star">${jar(it, it.level, '-g')}<p>${Potinhos.tell(it, ago(it.days))}</p><p class="soft">${it.how}</p></div>
      <div class="row">${say ? `${key === 'abraco' ? `<button class="btn" data-act="meet" data-id="${p.id}">${Role.of(p, Oi.today()) ? 'Ver o rolê marcado' : 'Marcar um rolê'}</button>` : `<button class="btn" data-act="message" data-id="${p.id}" data-kind="${say[0]}">${say[1]}</button>`}<button class="btn quiet" data-act="log" data-id="${p.id}" data-via="${did[1]}">${did[0]}</button>` : `<button class="btn" data-act="log" data-id="${p.id}" data-item="${blank ? last.id : ''}">${blank ? 'Contar do último papo' : `Contar uma conversa com ${n}`}</button>`}</div></div>`);
  };

  // O combinado não combina com a vida: sugere outro, com um toque pra trocar e outro pra deixar como está.
  const paceView = p => {
    const it = Ritmo.offer(p, Oi.today());
    if (!it) return '';
    return `<section class="plot pace"><h2>No ritmo de vocês</h2><p>Vocês têm se falado <b>${Ritmo.said(it.days)}</b>, e o combinado é ${everyText(p.every)}. ${it.calm ? 'Trocando, a saudade só bate na hora certa.' : 'Trocando, o app avisa mais cedo se a conversa sumir.'}</p>
      <div class="row"><button class="btn" data-act="pace" data-id="${p.id}" data-item="${it.to}">Combinar ${everyText(it.to)}</button><button class="btn quiet" data-act="pace-keep" data-id="${p.id}">Deixar assim</button></div></section>`;
  };
  const bondView = p => {
    const b = Amizade.of(p);
    const steps = Amizade.STEPS.map((s, i) => {
      const [name, icon] = s.key === 'bicho' ? [b.pet.name, b.pet.icon] : [s.name, s.icon];
      if (i < b.level) return `<li>${worldOff ? `<span class="step on"><i aria-hidden="true">${icon}</i><span class="sr">${name}</span></span>` : `<button type="button" class="step on" data-act="show" data-key="${s.key}" aria-label="Ver ${esc(name)} no planeta"><i aria-hidden="true">${icon}</i></button>`}</li>`;
      const from = i ? Amizade.STEPS[i - 1].days : 0;
      return i === b.level ? `<li><span class="step next" style="--p:${Math.round((b.days - from) / (s.days - from) * 100)}%"><i aria-hidden="true">?</i></span></li>` : '<li><span class="step"></span></li>';
    }).join('');
    const line = !b.days ? 'A primeira conversa planta uma árvore aqui.' : !b.next ? `${plural(b.days, 'dia', 'dias')} de papo. Esse mundim tem de tudo!` : `${plural(b.days, 'dia', 'dias')} de papo. ${b.left === 1 ? 'No próximo' : `Em mais ${b.left}`}, chega uma surpresa.`;
    return fold('bond', `<section class="bond"><h2>O que vocês construíram</h2><ol>${steps}</ol><p class="soft">${line}</p>${starLine(p)}${!worldOff && Filme.of(p, Oi.today()) ? `<button class="btn quiet" data-act="film" data-id="${p.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.500v13l11-6.500z"/></svg>Ver o filme de vocês</button>` : ''}</section>`, b.days ? `${plural(b.days, 'dia', 'dias')} de papo` : 'Começa na primeira conversa');
  };

  // Presentes: ideias pra anotar com um toque e, embaixo, a história do que já foi dado.
  let ideaPage = { id: null, at: 0 };
  const giftView = (p, x) => {
    const open = p.gifts.filter(g => !g.done), given = p.gifts.filter(g => g.done).sort((a, b) => ((a.doneAt || '') < (b.doneAt || '') ? 1 : -1));
    if (ideaPage.id !== p.id) ideaPage = { id: p.id, at: 0 };
    const all = Gostos.gifts(p.likes, p.gifts.map(g => g.text)), from = all.length ? ideaPage.at * 3 % all.length : 0, some = [...all, ...all].slice(from, from + Math.min(3, all.length));
    const row = g => `<li class="item"><label class="check"><input type="checkbox" data-gift="${g.id}" data-id="${p.id}" ${g.done ? 'checked' : ''}><span>${linkify(g.text)}${g.done ? `<span class="soft given">Já dei${g.doneAt ? `, ${dayMonth(g.doneAt)}${g.doneAt.slice(0, 4) === Oi.today().slice(0, 4) ? '' : ` de ${g.doneAt.slice(0, 4)}`}` : ''}</span>` : ''}</span></label>${x('gifts', g.id, short(g.text))}</li>`;
    return `<section class="gifts"><h2>Presentes</h2>${open.length ? `<ul class="list">${open.map(row).join('')}</ul>` : '<p class="soft">Ouviu “eu queria tanto um…”? Guarda aqui. Marque quando já tiver dado.</p>'}
      <form class="inline" data-form="gift" data-id="${p.id}"><input name="text" aria-label="Ideia de presente" placeholder="Nova ideia" maxlength="3000" autocomplete="off"><button class="btn quiet">Guardar</button></form>
      ${some.length ? `<div class="ideas"><p class="soft">Que tal?</p><div class="chips">${some.map(g => `<button type="button" class="idea" data-act="idea" data-id="${p.id}" data-text="${esc(g.text)}"><i aria-hidden="true">${g.icon}</i>${esc(g.text)}</button>`).join('')}${all.length > 3 ? `<button type="button" class="idea more" data-act="ideas" data-id="${p.id}">Outras ideias</button>` : ''}</div></div>` : ''}
      ${given.length ? `<details class="more"><summary>Já dei ${plural(given.length, 'presente', 'presentes')}</summary><ul class="list">${given.map(row).join('')}</ul></details>` : ''}</section>`;
  };

  // ---------- nascimento ----------
  // Passo a passo de quem acabou de chegar: cada resposta muda o planeta na hora. Tudo já fica salvo a cada toque.
  // last e every: o que a pessoa respondeu; undefined enquanto não respondeu.
  let guide = null;
  const LAST = [['0', 'Hoje'], ['7', 'Semana passada'], ['30', 'Mês passado'], ['90', 'Uns 3 meses'], ['180', 'Uns 6 meses'], ['365', 'Mais de um ano'], ['', 'Não lembro']];
  // Um campo só, do jeito que a pessoa escrever. Embaixo, o app repete o que entendeu.
  const heard = b => { if (!b) return ''; const n = Oi.nextBirthday(b, Oi.today()); return `${Quando.say(b)}${n.turning ? `, ${n.inDays ? 'vai fazer' : 'faz'} ${plural(n.turning, 'ano', 'anos')}${n.inDays ? '' : ' hoje'}` : ''}`; };
  const dateField = (b, by) => `<input name="born" ${by} aria-describedby="heard" placeholder="Ex.: 12/3 ou 12 de março" maxlength="40" value="${esc(Quando.say(b))}" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done"><p class="hint heard" id="heard" aria-live="polite">${heard(b)}</p>`;
  const tasteStep = (p, title) => {
      const mine = p.likes, ideas = Gostos.ideas.filter(t => !mine.includes(t)), own = mine.filter(t => !Gostos.ideas.includes(t)), all = [...own, ...Gostos.ideas], shown = guide.more ? all : all.filter((t, i) => i < own.length + 9 || mine.includes(t));
      return { title, sub: 'Cada gosto vira um cantinho no planeta.', done: mine.length > 0, body: `<div class="chips tastes">${shown.map(t => `<button type="button" class="topic" data-act="taste" data-text="${esc(t)}" aria-pressed="${mine.includes(t)}"><i aria-hidden="true">${Gostos.of(t).icon}</i><span>${esc(t[0].toUpperCase() + t.slice(1))}</span></button>`).join('')}${guide.more || !ideas.length ? '' : '<button type="button" class="topic more" data-act="tastes">Mais ideias</button>'}</div>
        <form class="inline" data-form="taste" data-id="${p.id}"><input name="text" aria-label="Outro gosto" placeholder="Outra coisa? Escreva aqui" maxlength="80" autocomplete="off" enterkeyhint="done"><button class="btn quiet">Pôr</button></form>` };
  };
  const partyStep = (p, title, skip) => { const b = Oi.nextBirthday(p.birthday, Oi.today()); return { kind: 'bday', skip, title, sub: b ? b.inDays ? `${b.inDays === 1 ? 'É amanhã' : `Faltam ${b.inDays} dias`}. Na semana da festa, o planeta se enfeita.` : 'É hoje! Olha a festa aí em cima.' : 'Pode ser sem o ano.', done: !!p.birthday, body: `<form data-form="bday" data-id="${p.id}" novalidate>${dateField(p.birthday, 'aria-labelledby="g-title"')}<p class="err" role="alert"></p></form>` }; };
  // Quem chega já pode vir com seus fios. Os mais novos do céu aparecem primeiro: turma costuma chegar junta.
  const knowsStep = p => {
    const n = esc(Oi.firstName(p.name)), knows = Fios.know(state.people).get(p.id), rest = state.people.filter(q => q !== p).reverse(), shown = guide.crowd || rest.length <= 9 ? rest : rest.filter((q, i) => i < 8 || knows.has(q.id));
    return { title: `Quem ${n} já conhece daqui?`, sub: knows.size ? 'Fio amarrado. De vez em quando, um visita o mundim do outro.' : 'Toque em quem for. É assim que o seu céu vira uma turma.', done: knows.size > 0, skip: 'Ninguém ainda', body: `<div class="chips tastes">${shown.map(q => `<button type="button" class="topic friend" data-act="guide-tie" data-id="${q.id}" aria-pressed="${knows.has(q.id)}">${face(q)}<span>${esc(nick(q))}</span></button>`).join('')}${shown.length < rest.length ? '<button type="button" class="topic more" data-act="guide-crowd">Mais gente</button>' : ''}</div>` };
  };
  const GUIDE = [
    p => tasteStep(p, `Do que ${esc(Oi.firstName(p.name))} gosta?`),
    p => ({ title: 'Quando foi o último papo?', sub: 'Mais ou menos já vale.', done: guide.last !== undefined, body: `<form>${pick('g-last', 'Último papo', LAST, guide.last, 'bare')}</form>` }),
    p => ({ title: 'De quanto em quanto tempo quer dar um oi?', sub: 'Passou disso, bate saudade no mundim. Com “Sem pressa”, nunca.', done: true, body: `<form>${pick('g-every', 'Quero conversar', EVERY.map(([v, t]) => [String(v), t]), String(p.every), 'bare')}</form>` }),
    p => partyStep(p, `Quando ${esc(Oi.firstName(p.name))} faz aniversário?`, 'Não sei ainda'),
    knowsStep,
    p => ({ title: `Pronto! ${esc(Oi.firstName(p.name))} tem um mundim`, sub: freshOf(Oi.status(p, Oi.today()).ratio) < 0.8 ? 'Ele tá com saudade. Quer ver ele florescer?' : 'Ele já tá no seu céu. Que tal estrear com um oi?', end: true }),
  ];
  // O amigo que abriu o convite: os mesmos passos, contados por ele. Sem lista, sem conta, sem instalar nada.
  const HOST = [
    p => ({ kind: 'name', title: `Oi${call.name ? `, ${esc(call.name)}` : ''}! Este mundim é seu`, sub: 'Alguém que gosta de você guardou um lugar no céu. Deixe do seu jeito, leva um minutinho.', done: true, go: 'Bora', body: `<form data-form="host" novalidate><div><label for="host-name">Seu nome, do jeito que você gosta</label><input id="host-name" name="name" maxlength="40" value="${esc(call.name || p.name !== 'Você' ? p.name : '')}" autocomplete="off" autocapitalize="words" enterkeyhint="go"></div><p class="err" role="alert"></p></form>` }),
    ...(worldOff ? [] : [p => ({ kind: 'look', title: 'Quem mora aqui é você', sub: 'Toque pra experimentar. Muda na hora.', done: true, body: `${racksTop('<button type="button" class="topic" data-act="surprise"><i aria-hidden="true">🎲</i><span>Surpresa</span></button>')}<div class="racks">${racksOf(p)}</div>` })]),
    p => tasteStep(p, 'Do que você gosta?'),
    p => { const has = p.pets?.length || 0; return { title: 'Tem bichinho em casa?', sub: has ? 'Olha só quem já se mudou.' : 'Ele também mora aqui, com nome e tudo.', done: has > 0, skip: 'Não tenho', body: `<div class="chips">${petChips(p)}</div>${has < Bichos.MAX ? `<button type="button" class="btn quiet" data-act="pet" data-id="${p.id}">${has ? 'Mais um' : 'Tenho, sim!'}</button>` : ''}` }; },
    p => partyStep(p, 'Quando é o seu aniversário?', 'Pular'),
    p => ({ kind: 'town', title: 'Que nome tem esse lugar?', sub: p.world ? `${esc(p.world)}. A placa já tá no quintal.` : 'Escolha um ou invente. É você quem manda aqui.', done: !!p.world, body: `<div class="chips">${townIdeas(p)}</div><form data-form="host-town" novalidate><input id="host-town" name="text" aria-label="Nome do mundim" placeholder="Ou invente um" maxlength="${Batismo.MAX}" value="${esc(p.world || '')}" autocomplete="off" enterkeyhint="go"><p class="err" role="alert"></p></form>` }),
    p => (call.sent ? { title: 'Pronto, foi!', sub: 'Quando abrirem o seu link, este mundim chega no céu de quem te chamou.', body: '<p class="soft">E os seus amigos? Dá pra fazer um céu só seu, com um mundim pra cada um. Fica guardado no seu aparelho, sem conta.</p>', foot: '<a class="btn" href="#/">Fazer o meu céu</a><button class="btn plain" data-act="host-more">Mexer mais um pouco</button>' }
      : { title: `Ficou a sua cara, ${esc(Oi.firstName(p.name))}!`, sub: 'Agora devolva pra quem te chamou.', body: `<div><label for="host-note">Quer mandar um recado junto? <span class="hint">(opcional)</span></label><textarea id="host-note" maxlength="${Convite.NOTE}" rows="2">${esc(call.note)}</textarea></div>`, foot: `${navigator.share && touch() ? '<button class="btn" data-act="host-share">Devolver</button>' : '<a class="btn" target="_blank" rel="noopener noreferrer" data-act="host-wa">Devolver no WhatsApp</a>'}<button class="btn quiet" data-act="host-copy">Copiar link</button><button class="btn plain" data-act="step" data-to="-1">Voltar</button>` }),
  ];
  const hostText = () => `Prontinho, montei meu mundim! Olha como ficou: ${linkTo(`chegou/${Convite.give(call.p, call.note)}`)}`;
  // O que voltou: a pessoa vê o mundim antes e decide se guarda.
  const ARRIVED = [p => {
    const { mine, gains: g, note } = call, n = esc(Oi.firstName(p.name)), seen = Convite.came(mine) && !g.likes.length && !g.look && !g.birthday && !g.world && !g.pets.length;
    const news = [g.look && ['🪞', 'Visual novo'], ...g.likes.map(l => [Gostos.of(l).icon, l[0].toUpperCase() + l.slice(1)]), ...g.pets.map(b => [Bichos.of(b.kind).icon, b.name]), g.world && ['📍', g.world], g.birthday && ['🎂', `${g.birthday.d} de ${Oi.MONTHS[g.birthday.m - 1]}`]].filter(Boolean);
    return { title: seen ? `${n} já está no seu céu` : `${n} montou o próprio mundim!`, sub: seen ? 'Este link você já abriu e guardou.' : mine ? freshOf(Oi.status(mine, Oi.today()).ratio) < 0.8 ? 'Guarde no seu céu e ele floresce na hora.' : 'Olha como ficou. Quer guardar no seu céu?' : 'Ainda não tem ninguém com esse nome no seu céu. Guardar cria um mundim novo.',
      body: `${note ? `<blockquote class="recado"><p>${esc(note)}</p></blockquote>` : ''}${news.length ? `<ul class="chips news" aria-label="O que ${n} contou">${news.map(([i, t]) => `<li class="chip"><span class="see"><i aria-hidden="true">${i}</i>${esc(t)}</span></li>`).join('')}</ul>` : ''}${isApple && !installed() ? `<details class="more"${copyInfo().moved || !real().length ? ' open' : ''}><summary>Seu céu está no app da tela de início?</summary><p class="soft">Copie o link, abra o app, toque em Nova pessoa e depois em Convidar alguém. Lá tem um lugar pra colar.</p><button type="button" class="btn quiet small" data-act="call-link">Copiar o link</button></details>` : ''}`,
      foot: seen ? `<a class="btn" href="#/p/${mine.id}">Ver o mundim</a><a class="btn quiet" href="#/">Meu céu</a>` : '<button class="btn" data-act="bring-in">Guardar no meu céu</button><a class="btn quiet" href="#/">Agora não</a>' };
  }];
  const stepsNow = () => (call ? (call.kind === 'monta' ? HOST : ARRIVED) : state.people.length > 1 ? GUIDE : GUIDE.filter(f => f !== knowsStep)), stepNow = p => stepsNow()[guide.step](p);
  // O espelho aparece tanto no guarda-roupa quanto no passo do visual de quem foi convidado.
  const atMirror = () => place().dress || (call?.kind === 'monta' && !!guide && stepNow(call.p).kind === 'look');
  const guideView = p => {
    const { kind, title, sub, body, done, end, foot, skip = 'Pular', go = 'Continuar' } = stepNow(p), last = stepsNow().length - 1;
    if (foot) return `<div class="id guide" role="group" aria-labelledby="g-title"><div><h1 id="g-title" tabindex="-1">${title}</h1><p class="soft">${sub}</p></div>${body || ''}<div class="row next">${foot}</div></div>`;
    return `<div class="id guide ${kind === 'look' ? 'closet' : ''} ${guide.step ? 'onward' : ''}" role="group" aria-labelledby="g-title">${end ? '' : `<ol class="dots" aria-label="Passo ${guide.step + 1} de ${last}">${Array.from({ length: last }, (_, i) => `<li class="${i <= guide.step ? 'on' : ''}"></li>`).join('')}</ol>`}
      <div><h1 id="g-title" tabindex="-1">${title}</h1><p class="soft">${sub}</p></div>${body || ''}
      <div class="row next">${end ? `<button class="btn" data-act="message" data-id="${p.id}" data-kind="overdue">Dar um oi agora</button><a class="btn quiet" href="#/">Ver meu céu</a></div><div class="row also"><button class="btn plain" data-act="add">Criar outro</button>${worldOff ? '' : `<a class="btn plain" href="#/p/${p.id}/vestir">Vestir</a>`}<button class="btn plain" data-act="meet" data-id="${p.id}">Marcar um rolê</button>`
        : `${guide.step ? '<button class="btn plain" data-act="step" data-to="-1">Voltar</button>' : ''}<button class="btn ${done ? '' : 'quiet'}" data-act="step" data-to="1">${done ? go : skip}</button>`}</div></div>`;
  };
  // Troca só o painel: o planeta continua vivo em cima.
  const paintGuide = (focus = null) => { const p = find(guide.id); $('.guide').outerHTML = guideView(p); if (focus) $(focus)?.focus({ preventScroll: true }); };
  // Resposta dada no mesmo passo: só o recado e o botão mudam, pra não interromper quem está digitando ou clicando.
  const refreshGuide = () => {
    const fresh = document.createElement('template'); fresh.innerHTML = guideView(find(guide.id));
    $('.guide .soft').textContent = fresh.content.querySelector('.soft').textContent;
    const go = $('.guide .next .btn:last-child'), now = fresh.content.querySelector('.next .btn:last-child');
    go.className = now.className; go.textContent = now.textContent;
  };
  let worldTimer = 0;
  const worldSoon = () => { clearTimeout(worldTimer); worldTimer = setTimeout(() => { const p = shownPerson(); if (p) showWorld(p); }, 40); };
  const toggleTaste = (p, text) => { const i = p.likes.indexOf(text); if (i >= 0) p.likes.splice(i, 1); else p.likes.push(text); save(); worldSoon(); };

  // Palpites de gosto pra tocar em vez de escrever, pra quem ainda não tem nenhum. Depois do primeiro, quem puxa assunto é o terreninho.
  const hunches = p => {
    const some = p.likes.length ? [] : Gostos.fresh(p.likes).slice(0, 3);
    return some.length ? `<div class="ideas hunches"><p class="soft">Cada gosto vira um cantinho no planeta. Curte alguma dessas?</p><div class="chips">${some.map(t => `<button type="button" class="idea" data-act="hunch" data-id="${p.id}" data-text="${t}"><i aria-hidden="true">${Gostos.of(t).icon}</i>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>` : '';
  };

  // Quem mais curte as mesmas coisas. Um toque acende o gosto no mapa dos fios.
  const alikeView = p => {
    const list = Pontes.alike(state.people, p);
    return list.length ? `<div class="alike"><p class="soft">Quem mais curte</p><div class="chips">${list.map(({ key, icon, label, ids }) => `<button type="button" class="topic" data-act="fan-go" data-key="${esc(key)}" title="Ver no céu" aria-label="${esc(label)}: ${esc(names(ids))}. Ver no céu"><i aria-hidden="true">${icon}</i><span>${esc(names(ids))}</span></button>`).join('')}</div></div>` : '';
  };

  // ---------- terreninho: uma coisa que você ainda não sabe ----------
  const PLOT_KEY = 'mundim-terreno';
  let asked = {}, plotTurn = { id: null, at: 0 };
  try { asked = Terreno.clean(JSON.parse(localStorage.getItem(PLOT_KEY))); } catch { /* ninguém perguntou nada ainda */ }
  const saveAsked = (id, key) => { asked = { ...asked, [id]: { key, date: Oi.today() } }; try { localStorage.setItem(PLOT_KEY, JSON.stringify(asked)); } catch { /* segue só na memória */ } };
  const plotOf = p => Terreno.of(p, asked[p.id], plotTurn.id === p.id ? plotTurn.at : 0);
  const PLOT = '<svg viewBox="0 0 96 76" aria-hidden="true"><ellipse cx="48" cy="58" rx="45" ry="16" fill="#3fae85"/><ellipse cx="48" cy="53" rx="45" ry="16" fill="#86dcb4"/><ellipse cx="50" cy="55" rx="25" ry="7.500" fill="#c99a6e"/><path d="M40 55h6M54 57h7M46 59h5" stroke="#a87750" stroke-width="2" stroke-linecap="round"/><g fill="#fff6e6"><rect x="8" y="35" width="5" height="19" rx="2.500"/><rect x="19" y="32" width="5" height="19" rx="2.500"/><rect x="74" y="32" width="5" height="19" rx="2.500"/><rect x="85" y="35" width="5" height="19" rx="2.500"/><path d="m9 42 15-3M9 48l15-3M74 39l15 3M74 45l15 3" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/></g><g class="sign"><rect x="46" y="28" width="5" height="27" rx="2" fill="#a87750"/><rect x="31" y="6" width="35" height="26" rx="6" fill="#ffd35c"/><path d="M43.500 15.500c0-7 10.500-6.500 10 0-.3 3.600-5 3.400-5 7" fill="none" stroke="#4a3573" stroke-width="3.400" stroke-linecap="round"/><circle cx="48.500" cy="27.300" r="2" fill="#4a3573"/></g></svg>';
  const plotView = p => {
    if (!p.likes.length) return '';
    const it = plotOf(p), n = esc(nick(p));
    if (!it) return '';
    // Já perguntou: agora é só esperar a resposta, sem insistir.
    const ask = it.asked ? '' : `<button type="button" class="btn" data-act="message" data-id="${p.id}" data-kind="terreno">Perguntar pra ${n}</button>`, know = `<button type="button" class="btn ${it.asked ? '' : 'quiet'}" data-act="plot" data-id="${p.id}">${it.asked ? 'Contar a resposta' : 'Eu já sei'}</button>`;
    return fold('pergunta', `<section class="lots"><h2>Uma pergunta pra ${n}</h2><div class="plot"><div class="lot">${PLOT}<div><p>${it.asked ? `Você perguntou ${ago(Oi.diffDays(it.asked, Oi.today()))}: “${esc(it.ask)}”` : `Tem um terreninho vazio no planeta, esperando uma coisa que você ainda não contou: <b>${it.name.toLowerCase()}</b>.`}</p></div></div>
      <div class="row">${ask}${know}${it.left > 1 ? `<button type="button" class="btn plain" data-act="plot-next" data-id="${p.id}">Outra pergunta</button>` : ''}</div></div></section>`, it.asked ? 'Esperando a resposta' : it.name);
  };
  const plotDialog = p => {
    const it = plotOf(p);
    open(it.name, `<div class="stackd"><p class="soft">De ${esc(nick(p))}. A resposta vira um cantinho no mundim.</p>
      <div class="chips">${it.picks.map(t => `<button type="button" class="idea" data-act="plot-pick" data-id="${p.id}" data-key="${it.key}" data-text="${t}"><i aria-hidden="true">${Gostos.of(t).icon}</i>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
      <form data-form="plot" data-id="${p.id}" data-item="${it.key}" novalidate><div class="inline"><input name="text" aria-label="${it.name}" placeholder="${it.hint}" maxlength="60" autocomplete="off"><button class="btn">Construir</button></div><p class="err" role="alert"></p></form></div>`);
  };
  const build = (p, key, text) => {
    const list = Terreno.answer(Terreno.ASKS.find(q => q.key === key), text).filter(l => !p.likes.includes(l));
    close(); plotTurn = { id: null, at: 0 };
    if (!list.length) return;
    change(() => find(p.id).likes.push(...list), p.likes.length < 8 ? `Nasceu um cantinho: ${Gostos.of(list[0]).place}` : 'Guardado nos gostos');
    if (!worldOff) toWorld();
    discover('terreno');
  };

  // ---------- batismo: o nome do mundim ----------
  let townTurn = 0;
  const townView = p => `<button type="button" class="town${p.world ? '' : ' none'}" data-act="town" data-id="${p.id}"${p.world ? ` aria-label="${esc(p.world)}. Trocar o nome do mundim"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11Z"/><circle cx="12" cy="10" r="2.300"/></svg><span>${p.world ? esc(p.world) : 'Dar um nome pro mundim'}</span></button>`;
  const townIdeas = p => Batismo.page(Batismo.ideas({ id: p.id, nick: Oi.firstName(p.name), kinds: p.likes.map(l => Gostos.of(l).kind), pets: (p.pets || []).map(b => b.name) }), townTurn).map(t => `<button type="button" class="idea" data-act="town-pick" data-text="${esc(t)}" aria-pressed="${t === p.world}">${esc(t)}</button>`).join('') + '<button type="button" class="idea more" data-act="town-more">Mais ideias</button>';
  const townDialog = p => {
    townTurn = 0;
    open(p.world ? 'Trocar o nome do mundim' : 'Dar um nome pro mundim', `<div class="stackd" data-town="${p.id}"><p class="soft">Todo lugar bom tem nome. O de ${esc(nick(p))} sai na placa do quintal, no postal e no modo sonho.</p>
      <div class="chips">${townIdeas(p)}</div>
      <form data-form="town" data-id="${p.id}" novalidate><div class="inline"><input name="text" aria-label="Nome do mundim" placeholder="Ou invente um" maxlength="${Batismo.MAX}" autocomplete="off" value="${esc(p.world || '')}"><button class="btn">Batizar</button></div><p class="err" role="alert"></p></form>
      ${p.world ? `<div class="row"><button type="button" class="btn plain" data-act="town-off" data-id="${p.id}">Tirar o nome</button></div>` : ''}</div>`);
  };
  const pressTown = text => { for (const el of document.querySelectorAll('[data-act="town-pick"]')) el.setAttribute('aria-pressed', el.dataset.text === text); };
  // No convite, quem dá o nome é o próprio amigo. Fica no rascunho dele até devolver.
  const hostTown = text => { const world = Batismo.clean(text); if (world) call.p.world = world; else delete call.p.world; keepCall(); refreshGuide(); };
  const baptize = (id, text) => {
    const name = Batismo.clean(text), was = find(id)?.world || '';
    close();
    if (name === was || !find(id)) return;
    change(() => { const p = find(id); if (name) p.world = name; else delete p.world; }, name ? `Agora esse lugar se chama ${name}` : 'Nome tirado');
    if (!name) return;
    discover('placa');
    // A placa brota no quintal e a vista vai até lá.
    toWorld(); setTimeout(() => { if (shownPerson()?.id === id && !dialog.open) world?.show('placa'); }, 750);
  };

  // ---------- guarda-roupa ----------
  // Na frente do espelho: cada toque veste na hora e já fica salvo. past: os visuais de antes, pra voltar atrás.
  // O mesmo painel serve pra decorar a casa: muda só de onde vêm as opções e onde a escolha fica guardada.
  const KITS = {
    vestir: { parts: Visual.PARTS, field: 'look', clean: Visual.clean, surprise: Visual.surprise, title: n => `Vestir ${n}`, group: 'Parte do visual' },
    decorar: { parts: Visual.HOME, field: 'casa', clean: Visual.cleanHome, surprise: Visual.surpriseHome, title: n => `Decorar a casa de ${n}`, group: 'Parte da casa' },
  };
  let closet = { id: null, kind: 'vestir', rack: 'cabelo', past: [], back: false };
  const racksAt = {}, kit = () => KITS[closet.kind], decorating = () => closet.kind === 'decorar';
  const tilePics = new Map();
  const firstKind = p => p.likes.length ? Gostos.of(p.likes[0]).kind : null;
  const rackView = (p, key, shown = true) => {
    const { name, swatch, of } = kit().parts.find(q => q.key === key), look = p[kit().field] || {}, dye = key === 'tinta', options = decorating() ? kit().parts.find(q => q.key === key).options : Visual.options(key, firstKind(p));
    const drop = (v, hex) => (!v && ['tecido', 'colcha'].includes(key) ? ['var(--tile)', '<i aria-hidden="true">✨</i>'] : [!v && key === 'parede' ? `color-mix(in srgb, ${tone(p)} 58%, #fff4e8)` : hex || v || tone(p), '']);
    return `<fieldset class="${swatch || dye ? 'dyes' : 'tiles'}" data-part="${key}" ${shown ? '' : 'hidden'}><legend class="${of ? 'label' : 'sr'}">${name}</legend>${options.map(([v, text, hex]) => `<label ${swatch || dye ? `title="${text}"` : ''}><input type="radio" name="look-${key}" value="${v}" ${v === (look[key] || '') ? 'checked' : ''}>${swatch || dye ? `<span style="--c:${drop(v, hex)[0]}">${drop(v, hex)[1]}<span class="sr">${text}</span></span>` : `<span><canvas width="168" height="168" data-value="${v}" aria-hidden="true"></canvas>${text}</span>`}</label>`).join('')}</fieldset>`;
  };
  const racksOf = p => decorating() ? kit().parts.filter(q => (q.of || q.key) === closet.rack).map(q => rackView(p, q.key)).join('') : closet.rack === 'cabelo' ? rackView(p, 'cabelo') + rackView(p, 'tinta', !!p.look?.cabelo) : closet.rack === 'rosto' ? rackView(p, 'rosto') + rackView(p, 'barba') + rackView(p, 'tinta', !!p.look?.barba) : rackView(p, closet.rack);
  const racksTop = (first = '') => `<div class="topics" role="group" aria-label="${kit().group}">${first}${kit().parts.filter(q => q.icon).map(q => `<button type="button" class="topic" data-act="rack" data-item="${q.key}" aria-pressed="${q.key === closet.rack}"><i aria-hidden="true">${q.icon}</i><span>${q.name}</span></button>`).join('')}</div>`;
  const closetView = p => `<div class="id guide closet" role="group" aria-labelledby="c-title">
      <h1 id="c-title" tabindex="-1">${kit().title(esc(Oi.firstName(p.name)))}</h1>
      ${racksTop()}
      <div class="racks">${racksOf(p)}</div>
      <div class="row next"><button class="btn" data-act="dressed">Pronto</button><button class="btn quiet" data-act="surprise"><span aria-hidden="true">🎲</span> Surpresa</button><button class="btn quiet back" data-act="unwear" aria-label="Voltar como estava antes" title="Voltar como estava antes" ${closet.past.length ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/></svg></button></div></div>`;
  // As fotinhos: cada opção aparece no corpo dele, com tudo que ele já está vestindo. Uma por quadro, sem travar.
  const hangTiles = () => {
    const p = (atMirror() || place().decor) && shownPerson();
    if (!p || !world) { tilePics.clear(); return; }
    const hang = (el, pic) => { const x = el.getContext('2d'); x.clearRect(0, 0, 168, 168); x.drawImage(pic, 0, 0); el.classList.add('on'); }, tiles = [...main.querySelectorAll('.tiles canvas')], missing = new Map();
    for (const el of tiles) {
      const part = el.closest('fieldset').dataset.part;
      if (decorating()) {
        const { parede, tecido } = p.casa || {}, casa = part === 'luz' ? null : part === 'sofa' ? { parede, tecido } : { parede }, piece = { part, value: el.dataset.value, casa }, key = el.dataset.key = JSON.stringify([tone(p), piece]);
        if (tilePics.has(key)) hang(el, tilePics.get(key)); else missing.set(key, { key, piece });
        continue;
      }
      const look = Visual.clean({ ...p.look, [part]: el.dataset.value }), head = part !== 'roupa', key = el.dataset.key = JSON.stringify([p.id, head, look]);
      if (tilePics.has(key)) hang(el, tilePics.get(key)); else missing.set(key, { key, look, head });
    }
    world.dolls([...missing.values()], 168, (key, pic) => { tilePics.set(key, pic); for (const el of tiles) if (el.dataset.key === key) hang(el, pic); });
  };
  // Tocou num móvel enquanto decora: abre as opções dele.
  const openRack = item => { if (item !== closet.rack) actions.rack({ item }); };
  // Troca o visual inteiro e atualiza o que está na tela, sem tirar o foco de onde ele está.
  const dressUp = (p, look, keep = true) => {
    const { field, clean } = kit();
    if (keep) closet.past.push(p[field] || null);
    const next = clean(look);
    if (next) p[field] = next; else delete p[field];
    save(); showWorld(p);
    for (const el of main.querySelectorAll('.closet input')) { const on = el.value === (next?.[el.name.slice(5)] || ''); if (el.checked !== on) el.checked = on; }
    const dyes = !decorating() && $('.closet [data-part="tinta"]'); if (dyes) dyes.hidden = !next?.[closet.rack === 'rosto' ? 'barba' : 'cabelo'];
    const back = $('.closet .back'); if (back) back.disabled = !closet.past.length;
    hangTiles();
  };

  // ---------- dentro de casa ----------
  const homeView = p => {
    const h = homeOf(p), n = esc(Oi.firstName(p.name)), see = (key, mark, title, text) => `<li><button type="button" class="hang" data-act="peek" data-item="${key}"><i aria-hidden="true">${mark}</i><span>${title ? `<b>${title}</b>` : ''}${esc(text)}</span></button></li>`;
    return `<div class="id guide home-in" role="group" aria-labelledby="h-title">
      <div class="door-row"><div><h1 id="h-title" tabindex="-1">Casa de ${n}</h1><p class="soft">Toque no que quiser ver de perto.</p></div><button class="btn quiet" data-act="leave">Sair</button></div>
      ${visitRow(p)}<button type="button" class="btn quiet paint" data-act="decorate" data-id="${p.id}"><span aria-hidden="true">🎨</span> Decorar a casa</button>
      <section><h2>Na parede</h2>${h.frames.length ? `<ul class="hangs">${h.frames.map((f, i) => see(`quadro:${i}`, f.icon, f.long, f.text)).join('')}</ul>${h.pages > 1 ? '<button type="button" class="btn quiet swap" data-act="swap">Trocar os quadros</button>' : ''}` : `<p class="soft">Ainda sem quadros. Anote o que rolou num papo com ${n} e a lembrança vem pra cá.</p>`}</section>
      <section><h2>Na estante</h2>${h.likes.length || h.gifts.length ? `<ul class="hangs small">${h.likes.map((l, i) => see(`gosto:${i}`, Gostos.of(l.text).icon, '', l.text)).join('')}${h.gifts.map((g, i) => see(`presente:${i}`, '🎁', '', g.text)).join('')}</ul>` : ''}${h.gifts.length ? '' : '<p class="soft">Presente que você der vem morar aqui.</p>'}</section>
      <div class="row next"><button class="btn" data-act="message" data-id="${p.id}" data-kind="overdue">Mandar mensagem</button><button class="btn quiet" data-act="log" data-id="${p.id}">Já falei</button></div></div>`;
  };

  // A história da amizade como uma trepadeira: conversa anotada é flor, conversa sem anotação é folha.
  // sprouting: a que acabou de ser contada, que brota na próxima vez que a lista aparecer.
  let sprouting = null, recalled = null;
  const AHEAD = 5;
  const storyView = (p, x) => {
    const all = Jardim.story(p), planted = new Set(worldOff ? [] : Jardim.bed(p).map(f => f.id)), first = all.at(-1), thisYear = Oi.today().slice(0, 4);
    const lit = sprouting, dear = recalled; sprouting = null;
    let year = thisYear, seen = 0;
    const row = e => {
      const y = e.date.slice(0, 4), head = y !== year ? `<li class="newyear"><b>${year = y}</b></li>` : '', day = dayMonth(e.date);
      if (e.type === 'gap') return `${head}<li class="mark"><p>depois de ${span(e.days)} de saudade</p></li>`;
      if (e.type === 'step') return `${head}<li class="mark"><i aria-hidden="true">${e.step.key === 'bicho' ? Amizade.of(p).pet.icon : e.step.icon}</i><p>${e.step.key === 'bicho' ? `${esc(Amizade.of(p).pet.name)} chegou no mundim` : esc(e.step.news.replace('!', ''))}</p></li>`;
      if (e.type === 'gift') return `${head}<li class="mark"><i aria-hidden="true">🎁</i><p>Você deu: <b>${linkify(e.text)}</b> <small>${day}</small></p></li>`;
      if (e.type === 'capsule') return `${head}<li class="mark"><i aria-hidden="true">🕰️</i><p>Você abriu a cápsula de ${fullDate(e.made)} <small>${day}</small></p></li>`;
      const t = e.talk, crew = together(p, t), via = t.via ? (t.via === 'WhatsApp' ? t.via : t.via.toLowerCase()) : '', label = `conversa de ${fullDate(t.date)}`;
      const sub = [day, esc(via), crew && `com ${crew}`].filter(Boolean).join(', '), knot = e.flower ? Jardim.svg(e.flower) : Jardim.LEAF;
      return `${head}<li class="talk ${e.flower ? 'flower' : 'leaf'} ${t.id === lit ? 'sprout' : ''} ${t.id === dear ? 'dear' : ''}">${planted.has(t.id) ? `<button type="button" class="knot" data-act="show" data-key="flor:${t.id}" aria-label="Ver no jardim a flor da ${label}" title="Ver no jardim">${knot}</button>` : `<span class="knot">${knot}</span>`}
        <button type="button" class="open" data-act="log" data-id="${p.id}" data-item="${t.id}">${t.note ? `<b>${esc(short(t.note))}</b>` : ''}<span class="soft">${sub}${t.note || seen > 2 ? '' : '. Toque pra anotar'}</span>${e.party ? '<span class="soft">🎂 Bem no dia do aniversário</span>' : ''}${t.wish ? `<span class="soft">✨ ${esc(t.wish)}</span>` : ''}</button></li>`;
    };
    const top = [], rest = [];
    for (const e of all) { if (e.type === 'talk') seen++; (seen <= AHEAD ? top : rest).push(row(e)); }
    const start = first ? `<li class="mark start"><i aria-hidden="true">🌱</i><p>Tudo começou em ${fullDate(first.date)}</p></li>` : '', more = Math.max(0, seen - AHEAD);
    return `<section class="story"><h2>História de vocês</h2><div class="vines"><ol><li class="mark bud"><span class="knot">${Jardim.BUD}</span><p>${first ? 'A próxima conversa brota aqui. Se você anotar o que rolou, ela vira flor.' : 'A primeira conversa brota aqui.'}</p></li>${top.join('')}${more ? '' : start}</ol>${more ? `<details class="more" ${rest.join('').includes(' dear"') ? 'open' : ''}><summary>Mais ${plural(more, 'conversa', 'conversas')}</summary><ol>${rest.join('')}${start}</ol></details>` : ''}</div>${postOf(p) === 'lida' ? `<button class="btn quiet" data-act="letter" data-id="${p.id}">Reler a carta do mundim</button>` : ''}</section>`;
  };

  // Cápsulas do tempo: a pronta pede pra abrir, a fechada só mostra a data, a lida pode ser relida.
  const capsuleView = (p, x) => {
    const list = Capsula.all(p, Oi.today()), row = c => {
      if (c.state === 'fechada') return `<li class="item"><span class="pill" style="--tone:${tone(p)}" aria-hidden="true"></span><div><h3>Abre em ${fullDate(c.open)}</h3><p class="soft">Escrita em ${fullDate(c.made)}. ${c.inDays === 1 ? 'Falta 1 dia' : `Faltam ${c.inDays} dias`}.</p></div>${x('capsules', c.id, `cápsula que abre em ${fullDate(c.open)}`)}</li>`;
      return `<li class="item"><span class="pill ${c.state}" style="--tone:${tone(p)}" aria-hidden="true"></span><div><h3>${c.state === 'pronta' ? 'Chegou o dia!' : `Aberta em ${fullDate(c.opened)}`}</h3><p class="soft">Escrita em ${fullDate(c.made)}</p></div><button class="btn small ${c.state === 'pronta' ? '' : 'quiet'}" data-act="capsule-open" data-id="${p.id}" data-item="${c.id}">${c.state === 'pronta' ? 'Abrir' : 'Reler'}</button>${c.state === 'aberta' ? x('capsules', c.id, `cápsula de ${fullDate(c.made)}`) : ''}</li>`;
    }, waiting = list.filter(c => c.state !== 'aberta'), read = list.filter(c => c.state === 'aberta');
    return fold('capsula', `<section class="capsules"><h2>Cápsula do tempo</h2>${waiting.length ? `<ul class="list">${waiting.map(row).join('')}</ul>` : `<p class="soft">Escreva hoje um recado que só abre lá na frente. Até o dia chegar, nem você lê.</p>`}
      ${read.length ? `<details class="more"><summary>Já abertas (${read.length})</summary><ul class="list">${read.map(row).join('')}</ul></details>` : ''}<button class="btn quiet" data-act="capsule" data-id="${p.id}">${list.length ? 'Fazer outra cápsula' : 'Fazer uma cápsula'}</button></section>`, waiting.some(c => c.state === 'pronta') ? 'Chegou o dia!' : waiting.length ? `Abre em ${fullDate(waiting[0].open)}` : 'Um recado que só abre lá na frente', waiting.some(c => c.state === 'pronta'));
  };

  const viewLost = () => `${band('Link pela metade', 'Acontece quando ele quebra no caminho.')}<div class="page"><div class="stack narrow"><section class="empty"><p class="soft">Peça pra mandarem de novo e toque direto no link. Copiar só um pedaço não funciona.</p><a class="btn" href="#/">Ir pro céu</a></section></div></div>`;

  // Os bichos que o amigo tem em casa. No espelho de quem foi convidado, a mesma lista serve de resposta.
  const petChips = p => (p.pets || []).map((b, i) => { const what = `<i aria-hidden="true">${Bichos.of(b.kind).icon}</i>${esc(b.name)}`; return `<span class="chip">${worldOff ? `<span class="see">${what}</span>` : `<button type="button" class="see" data-act="show" data-key="bicho:${i}" title="Ver no mundim">${what}</button>`}<button type="button" class="x" data-act="pet-off" data-id="${p.id}" data-item="${i}" aria-label="Tirar ${esc(b.name)}">×</button></span>`; }).join('');
  const petsView = p => { const n = esc(Oi.firstName(p.name)), has = p.pets?.length || 0; return fold('bichos', `<section class="pets"><h2>Bichinhos</h2>${has ? `<div class="chips">${petChips(p)}</div>` : `<p class="soft">${n} tem bicho em casa? Ele também mora no mundim, com nome e tudo.</p>`}${has < Bichos.MAX ? `<button class="btn quiet" data-act="pet" data-id="${p.id}">${has ? 'Mais um bichinho' : 'Contar do bichinho'}</button>` : ''}</section>`, has ? esc(listed(p.pets.map(b => b.name))) : 'Tem bicho em casa?'); };
  const petForm = p => {
    const first = Bichos.KINDS[0];
    open(call ? 'Seu bichinho' : `Bichinho de ${esc(Oi.firstName(p.name))}`, `<form data-form="pet" data-id="${p.id}" novalidate>
      ${pick('kind', 'Quem é?', Bichos.KINDS.map(k => [k.key, k.name, k.icon]), first.key)}
      <div><label for="pet-name">Nome</label><input id="pet-name" name="name" maxlength="24" placeholder="Ex.: Pipoca" autocomplete="off" autocapitalize="words" enterkeyhint="done"></div>
      <fieldset class="pick furs"><legend class="label">Cor</legend>${Bichos.COLORS.map(([key, name, hex]) => `<label title="${name}"><input type="radio" name="cor" value="${key}" ${key === first.cor ? 'checked' : ''}><span style="--c:${hex}"><b class="sr">${name}</b></span></label>`).join('')}</fieldset>
      <p class="err" role="alert"></p><button class="btn">Trazer pro mundim</button></form>`);
  };
  // As luas: gente da vida dele que você quer lembrar o nome.
  const moonFace = m => `<svg class="moon-face" viewBox="0 0 32 32" aria-hidden="true" style="--h:${Luas.hue(m)}"><circle cx="16" cy="16" r="15"/><g><circle cx="8" cy="9" r="2.600"/><circle cx="24" cy="23" r="2"/><circle cx="24.500" cy="8" r="1.400"/></g><path d="M11 14.500v1.500M21 14.500v1.500M13 19.500q3 2.600 6 0"/></svg>`;
  const moonChips = p => (p.moons || []).map(m => `<button type="button" class="topic moon" data-act="moon" data-id="${p.id}" data-item="${m.id}">${moonFace(m)}<span>${esc(m.name)}${Luas.label(m) ? ` <small>${esc(Luas.label(m))}</small>` : ''}</span></button>`).join('');
  const moonsView = p => { const n = esc(Oi.firstName(p.name)), has = p.moons?.length || 0; return fold('luas', `<section class="moons" id="luas"><h2>Família e gente próxima</h2>${has ? `<div class="chips">${moonChips(p)}</div>` : `<p class="soft">Namoro, filhos, mãe, colega: gente da vida de ${n} que você quer lembrar o nome.</p>`}${has < Luas.MAX ? `<button class="btn quiet" data-act="moon" data-id="${p.id}">${has ? 'Contar de mais alguém' : 'Contar quem é'}</button>` : ''}</section>`, has ? esc(listed(p.moons.map(m => m.name))) : 'Mãe, filhos, namoro'); };
  const moonForm = (p, id) => {
    const m = p.moons?.find(q => q.id === id), n = esc(Oi.firstName(p.name));
    open(m ? esc(m.name) : `Quem faz parte da vida de ${n}?`, `<form data-form="moon" data-id="${p.id}" data-item="${m ? m.id : ''}" novalidate>
      <div><label for="moon-name">Nome</label><input id="moon-name" name="name" maxlength="40" placeholder="Ex.: Duda" value="${esc(m?.name)}" autocomplete="off" autocapitalize="words" enterkeyhint="done"></div>
      ${pick('kind', `Pra ${n} é`, Luas.KINDS.map(k => [k.key, k.name, k.icon]), m ? m.kind : 'amor')}
      <div><label for="moon-what">Pra lembrar <span class="hint">(opcional)</span></label><input id="moon-what" name="what" maxlength="40" placeholder="Ex.: 4 anos, ama dinossauro" value="${esc(m?.what)}" autocomplete="off"></div>
      <div><label for="moon-b">Aniversário <span class="hint">(opcional)</span></label>${dateField(m?.birthday, 'id="moon-b"')}</div>
      <p class="err" role="alert"></p><button class="btn">${m ? 'Salvar' : 'Pôr em volta do mundim'}</button>
      ${m ? `<div class="row"><button type="button" class="btn quiet" data-act="moon-grow" data-id="${p.id}" data-item="${m.id}">🪐 Virar planeta</button><button type="button" class="btn plain" data-act="moon-off" data-id="${p.id}" data-item="${m.id}">Tirar</button></div><p class="hint small">Falando direto com ${esc(m.name)}? Aí merece um planeta só seu, já ligado a ${n}.</p>` : ''}</form>`);
  };
  // Uma perguntinha só, pra quem ainda tem poucos fios. Fica de fora quem o Mundim já está sugerindo apresentar.
  const maybeView = (p, near, pal) => {
    if (near.length > 3 || state.people.length < 3) return '';
    const it = Fios.wonder(state.people, doubt.done).find(q => (q.a === p.id || q.b === p.id) && q.a !== pal?.id && q.b !== pal?.id), q = it && find(it.a === p.id ? it.b : it.a);
    return q ? `<div class="maybe" role="group" aria-labelledby="maybe-q">${face(q)}<p id="maybe-q" tabindex="-1">Será que ${esc(Oi.firstName(p.name))} conhece <b>${esc(nick(q))}</b>?</p><span class="pair"><button type="button" class="btn quiet small" data-act="maybe-yes" data-id="${p.id}" data-item="${q.id}">Sim</button><button type="button" class="btn plain small" data-act="maybe-no" data-id="${p.id}" data-item="${q.id}">Não</button></span></div>` : '';
  };
  // Quem essa pessoa conhece no seu céu, e por quem ela chegou.
  const knowsView = p => {
    if (state.people.length < 2) return '';
    const n = esc(Oi.firstName(p.name)), { near, far } = Fios.circle(Fios.know(state.people), p.id), came = esc(cameBy(p)), it = Pontes.of(state.people, Oi.today(), paired).find(q => q.a === p || q.b === p), pal = it && (it.a === p ? it.b : it.a);
    return fold('conhece', `<section class="knows" id="conhece"><h2>Quem ${n} conhece</h2>${near.length ? `<div class="chips">${near.map(({ id, kin }) => [find(id), Fios.kinOf(kin)]).map(([q, k]) => `<a class="topic friend" href="#/p/${q.id}">${face(q)}<span>${esc(nick(q))}${k ? ` <i role="img" aria-label="${k.name}" title="${k.name}">${k.icon}</i>` : ''}</span></a>`).join('')}</div>` : `<p class="soft">Por enquanto, só você. Se ${n} já conhece alguém do seu céu, puxe um fio.</p>`}${maybeView(p, near, pal)}
      ${came ? `<p class="soft">${came}</p>` : ''}${far.length ? `<p class="soft">Amigo de amigo: ${esc(names(far.map(q => q.id)))}.</p>` : ''}${pal ? `<button type="button" class="match" data-act="bridge" data-id="${p.id}" data-item="${pal.id}">${face(pal)}<span><b>Ia se dar bem com ${esc(nick(pal))}</b>${it.both[0].icon} ${esc(it.both[0].text)} em comum</span></button>` : ''}
      <div class="row under"><a class="btn quiet" href="#/fios/${p.id}">Ver os fios</a><button class="btn plain" data-act="by" data-id="${p.id}">${find(p.by) ? 'Mudar quem apresentou' : 'Quem apresentou?'}</button></div></section>`, near.length ? esc(names(near.slice(0, 3).map(q => q.id))) + (near.length > 3 ? ` e mais ${near.length - 3}` : '') : 'Por enquanto, só você');
  };
  // Os mundins de quem essa pessoa conhece boiam no mesmo céu, presos por um fio de luz. Um toque leva até lá.
  const HOOD = 4;
  const hoodView = p => {
    const near = Fios.circle(Fios.know(state.people), p.id).near.slice(0, HOOD).map(q => find(q.id)).filter(Boolean);
    return near.length ? `<div class="hood threads" aria-hidden="true">${near.map(() => '<i></i>').join('')}</div><nav class="hood" aria-label="Quem ${esc(Oi.firstName(p.name))} conhece">${near.map(q => `<a href="#/p/${q.id}" aria-label="Ir pro mundim de ${esc(nick(q))}">${face(q)}<span>${esc(nick(q))}</span></a>`).join('')}</nav>` : '';
  };
  // Quem também conhece essa pessoa: pra aprontar a festa junto, ou pra saber das novas quando o papo sumiu.
  const alliesText = it => { const all = it.crew.map(nick), some = all.length > 3 ? [...all.slice(0, 2), `mais ${all.length - 2}`] : all; return `${listed(some)} também ${all.length > 1 ? 'conhecem' : 'conhece'}`; };
  const alliesCard = (p, title) => {
    const it = guide || call ? null : Cumplices.of(p, state.people, Oi.today()), n = esc(nick(p));
    return it ? `<button type="button" class="gang-up match" data-act="allies" data-id="${p.id}"><i aria-hidden="true">${{ surpresa: '🤫', hoje: '🎉', novas: '👂' }[it.why]}</i><span><b>${title || { surpresa: 'Aprontar uma surpresa', hoje: 'Festejar em bando', novas: `Pedir notícias de ${n}` }[it.why]}</b>${esc(alliesText(it))} ${n}</span></button>` : '';
  };
  const alliesDialog = p => {
    const it = Cumplices.of(p, state.people, Oi.today()), n = esc(nick(p));
    if (!it) return;
    if (it.crew.length === 1) return messageDialog(it.crew[0], 'cumplice', p.id);
    open(it.why === 'novas' ? `Notícias de ${n}` : `A festa de ${n}`, `<div class="stackd"><p>${{ surpresa: `${it.days === 1 ? 'É amanhã' : `Faltam ${it.days} dias`}, e bico calado com ${n}. Com quem você quer combinar?`, hoje: 'É hoje! Quem você quer chamar pra bagunça?', novas: `Faz ${plural(Oi.status(p, Oi.today()).days, 'dia', 'dias')} sem papo. Quem pode contar as novas?` }[it.why]}</p>
      <ul class="list">${it.crew.map(q => `<li><button type="button" class="item" data-act="allies-ask" data-id="${q.id}" data-item="${p.id}">${face(q)}<div><h3>${esc(q.name)}</h3><p class="soft">${Oi.status(q, Oi.today()).days === null ? 'Ainda sem conversa' : `Vocês se falaram ${ago(Oi.status(q, Oi.today()).days)}`}</p></div></button></li>`).join('')}</ul></div>`);
    askPics();
  };
  const byForm = p => {
    const n = esc(Oi.firstName(p.name)), knows = Fios.know(state.people).get(p.id), list = Fios.hosts(state.people, p.id).sort((a, b) => (b.id === p.by) - (a.id === p.by) || knows.has(b.id) - knows.has(a.id) || Oi.byName(a, b));
    open(`Quem apresentou ${n} pra você?`, `<form data-form="by" data-id="${p.id}" novalidate>
      <fieldset class="crowd"><legend class="sr">Quem apresentou</legend><div class="heads">${list.map(q => `<label title="${esc(q.name)}"><input type="radio" name="who" value="${q.id}" ${q.id === p.by ? 'checked' : ''}><span>${face(q)}<b>${esc(nick(q))}</b></span></label>`).join('')}</div></fieldset>
      ${list.length ? '' : `<p class="soft">Todo mundo que está aqui chegou depois de ${n}.</p>`}
      <p class="err" role="alert"></p><div class="row last">${list.length ? '<button class="btn">Guardar</button>' : ''}${find(p.by) ? `<button type="button" class="btn quiet" data-act="by-off" data-id="${p.id}">Foi direto comigo</button>` : ''}</div></form>`);
    askPics();
  };
  const inviteView = p => { const n = esc(Oi.firstName(p.name)); return fold('convite', `<section class="invite"><h2>Convidar ${n}</h2><p class="soft">${Convite.came(p) ? `${n} já montou o próprio mundim. Dá pra chamar de novo quando quiser.` : `Que tal ${n} montar o próprio mundim? Escolhe o visual, conta do que gosta e devolve pra você.`}</p><button class="btn quiet" data-act="invite" data-id="${p.id}">Mandar o convite</button></section>`, Convite.came(p) ? 'Já montou o próprio mundim' : 'Pra montar o próprio mundim'); };

  // O que vocês falaram por último, bem na hora de escrever de novo.
  const lastTime = p => { const t = p.talks.reduce((top, t) => (t.note && (!top || t.date >= top.date) ? t : top), null); return t ? `<button type="button" class="last-time" data-act="recall" data-id="${p.id}" data-item="${t.id}"><span class="soft">${t.date === Oi.lastTalk(p).date ? 'Da última vez' : cap(fullDate(t.date))}:</span> ${esc(short(t.note))}</button>` : ''; };
  const laterView = (p, list, x) => fold('agendadas', `<section class="later"><h2>Mensagem agendada</h2>${list.length ? `<ul class="list">${list.map(r => `<li class="item"><div><h3>${fullDate(r.date)}</h3><p class="soft">${gist(r)}</p>${r.date >= Oi.today() ? `<button type="button" class="btn plain small in-cal" data-act="to-cal" data-id="msg-${r.id}">Pôr no calendário</button>` : ''}</div>${x('reminders', r.id, r.text)}</li>`).join('')}</ul>` : '<p class="soft">Escreva agora. No dia, ela aparece no Hoje pra você enviar.</p>'}
          <button class="btn quiet" style="margin-top:10px" data-act="schedule" data-id="${p.id}">Agendar mensagem</button></section>`, list.length ? `${list.length > 1 ? `${list.length} marcadas, a próxima` : 'Uma marcada'} pra ${dayMonth(list[0].date)}` : 'Escreva agora, mande no dia');
  // Um assunto com as gavetas dele.
  const chest = (title, list, foot = '') => { const all = list.filter(Boolean); return all.length ? `<section class="chest"><h2>${title}</h2><div class="drawers">${all.join('')}</div>${foot}</section>` : ''; };
  // O que completar enquanto escreve um gosto: primeiro o que outros amigos já curtem, com a mesma grafia, depois as ideias de sempre.
  const knownLikes = p => { const mine = new Set(p.likes.map(plain)), out = new Map(); for (const l of [...state.people.flatMap(q => q.likes), ...Gostos.ideas]) if (l.length <= 40 && !mine.has(plain(l)) && !out.has(plain(l))) out.set(plain(l), l); return [...out.values()].slice(0, 60); };
  const viewPerson = p => {
    const now = Oi.today(), s = Oi.status(p, now), b = Oi.nextBirthday(p.birthday, now), last = Oi.lastTalk(p);
    const reminders = p.reminders.filter(r => !r.done).sort((a, c) => (a.date < c.date ? -1 : 1));
    const x = cross(p);
    const far = Fuso.at(p), w = main.clientWidth, [r, c] = (frames.get(picKey(p)) || '.335 .58').split(' ');
    const fitting = place().dress, inside = place().home, panel = guide || fitting || inside || currentRoute() === 'regar';
    return `<div class="place ${panel ? 'guiding' : ''} ${fitting || atMirror() ? 'fitting' : ''} ${inside ? 'inside' : ''}">${worldOff ? band('') : `<section class="world sky waking" data-hour="${hour(p)}" aria-label="Mundim de ${esc(Oi.firstName(p.name))}">${space(w, 640)}${pics.has(picKey(p)) && !fitting && !inside ? `<img class="wait ${partyToday(p) ? 'party' : ''}" style="--r:${r};--c:${c}" src="${pics.get(picKey(p))}" alt="">` : `<p class="coming" role="status">O mundim de ${esc(nick(p))} está chegando…</p>`}${panel || atMirror() ? '' : hoodView(p)}${clouds(w, 110, 14)}${panel ? '' : `<button class="snap door" data-act="enter" data-id="${p.id}" aria-label="Entrar na casa de ${esc(Oi.firstName(p.name))}" title="Entrar na casa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6.500 20V10.500a5.500 5.500 0 0 1 11 0V20"/><circle cx="14.300" cy="13.500" r=".9" fill="currentColor"/></svg><span>Casa</span></button><button class="snap" data-act="postal" data-id="${p.id}" aria-label="Fazer um postal" title="Fazer um postal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 8h3l1.600-2.500h5.800L16.500 8h3A1.500 1.500 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500v-8A1.500 1.500 0 0 1 4.500 8Z"/><circle cx="12" cy="13.200" r="3.400"/></svg><span>Postal</span></button>`}</section>`}
      ${panel ? `${fitting || place().decor ? closetView(p) : inside ? homeView(p) : guide ? guideView(p) : roundView(p)}</div>` : `<div class="id"><div class="who">${worldOff ? initialsFace(p) : ''}<div><h1>${esc(p.name)}</h1><p class="soft">${last ? `Última conversa ${ago(s.days)}${last.via ? `, ${esc(last.via === 'WhatsApp' ? last.via : last.via.toLowerCase())}` : ''}` : 'Nenhuma conversa ainda'}. Combinado: ${everyText(p.every)}.</p></div><button class="btn plain small fix" data-act="edit" data-id="${p.id}">Editar</button></div>
      <div class="row acts"><button class="btn" data-act="message" data-id="${p.id}" data-kind="overdue"${sendName(p, 'overdue', 'Mandar mensagem')}</button><button class="btn quiet" data-act="log" data-id="${p.id}">Já falei</button>${Role.of(p, now) ? '' : `<button class="btn quiet" data-act="meet" data-id="${p.id}">Marcar um rolê</button>`}</div>
      ${lastTime(p)}${`<div>${b ? `<p class="soft">${bornLine(p, b)}${far?.day > 0 && Oi.nextBirthday(p.birthday, far.date)?.inDays === 0 ? ' Por lá já é o dia!' : ''}</p>` : `<button type="button" class="btn quiet small" data-act="born-on" data-id="${p.id}">Anotar o aniversário</button>`}${far ? `<p class="soft far-off">${tick(far, Fuso.line(far))}</p>` : ''}</div>`}${mailRow(p)}${visitRow(p)}</div></div>
      <div class="stick" inert><button type="button" class="stick-who" data-act="world-up" aria-label="Voltar pro mundim de ${esc(nick(p))}">${face(p)}<b>${esc(nick(p))}</b></button><button class="btn small" data-act="message" data-id="${p.id}" data-kind="overdue"${sendName(p, 'overdue', 'Mandar mensagem')}</button></div>
      <div class="page">${p.plan && Role.of(p, now) ? meetView(p) : ''}${paceView(p)}${alliesCard(p)}<div class="grid"><div class="stack">
        <section><h2>Gosta de</h2><div class="chips">${p.likes.map((l, i) => `<span class="chip">${worldOff ? `<span class="see">${icon(l)}${esc(l)}</span>` : `<button type="button" class="see" data-act="see" data-id="${p.id}" data-item="${i}" title="Ver no planeta">${icon(l)}${esc(l)}</button>`}${x('likes', i, l)}</span>`).join('')}</div>
          <form class="inline" data-form="like" data-id="${p.id}"><input name="text" aria-label="Do que ${esc(p.name)} gosta" placeholder="${p.likes.length ? 'Mais alguma coisa?' : 'Ex.: café, trilhas'}" maxlength="3000" autocomplete="off" list="known-likes"><datalist id="known-likes">${knownLikes(p).map(l => `<option value="${esc(l)}"></option>`).join('')}</datalist><button class="btn quiet">Guardar</button></form>${hunches(p)}${alikeView(p)}</section>
        ${giftView(p, x)}
        <section><h2>Bom lembrar</h2>${p.notes.length ? `<ul class="list">${p.notes.map(n => `<li class="item"><div><p>${linkify(n.text)}</p></div>${x('notes', n.id, short(n.text))}</li>`).join('')}</ul>` : '<p class="soft">Alergias, número do sapato, prova chegando.</p>'}
          <form class="inline" data-form="note" data-id="${p.id}"><input name="text" aria-label="Anotação" placeholder="Nova anotação" maxlength="3000" autocomplete="off"><button class="btn quiet">Guardar</button></form></section>
        ${chest(`A vida de ${esc(nick(p))}`, [moonsView(p), petsView(p), knowsView(p), plotView(p)])}
      </div><div class="stack">
        ${chest('Combinar alguma coisa', [laterView(p, reminders, x), capsuleView(p, x), inviteView(p)])}
        ${chest(`O mundim de ${esc(nick(p))}`, [potsView(p), bondView(p)], `${townView(p)}${worldOff ? '' : `<div class="row"><a class="btn quiet" href="#/p/${p.id}/vestir">Vestir</a><a class="btn quiet" href="#/p/${p.id}/decorar">Decorar a casa</a></div>`}`)}
        ${storyView(p, x)}
      </div></div>${besideView(p)}</div>`}`;
  };

  // ---------- contatos do celular ----------
  // book: o que veio do arquivo ou da agenda, só enquanto esta página está aberta. Nada disso é guardado: só quem for escolhido.
  let book = null;
  const openBook = (list, all = false) => {
    list = Contatos.meet(list, state.people);
    const dated = list.filter(c => c.birthday).length;
    book = { list, dated, show: all ? 'meus' : dated ? 'data' : 'todos', q: '', on: new Set(all ? list.filter(canBring).map(c => c.id) : []) };
    toastEl.classList.remove('on'); render(); scrollTo(0, 0); main.focus({ preventScroll: true });
  };
  const canBring = c => !c.known || c.gains.length > 0;
  const bookShown = () => { const q = plain(book.q.trim()); return book.list.filter(c => (q ? plain(c.name).includes(q) : book.show === 'data' ? c.birthday : book.show === 'meus' ? book.on.has(c.id) : true)); };
  const bookList = () => {
    const list = bookShown(), able = list.filter(canBring), all = able.length > 0 && able.every(c => book.on.has(c.id));
    if (!list.length) return `<div class="empty"><p>${book.q.trim() ? `Ninguém encontrado com “${esc(book.q)}”.` : 'Marque quem você quer trazer e a lista aparece aqui.'}</p></div>`;
    return `${able.length > 1 ? `<button type="button" class="btn plain small every" data-act="book-all" aria-pressed="${all}">${all ? 'Desmarcar' : 'Marcar'} ${list.length === book.list.length ? 'todo mundo' : `estes ${able.length}`}</button>` : ''}<ul class="list book">${list.map(c => {
      const b = c.birthday, bits = [b && `${b.d} de ${Oi.MONTHS[b.m - 1]}`, !b && c.phone].filter(Boolean), old = c.known && (c.gains.length ? `Já tem mundim. Traz o ${c.gains.join(' e o ')}` : 'Já tem mundim');
      return `<li class="item"><label class="check"><input type="checkbox" data-book="${c.id}" ${book.on.has(c.id) ? 'checked' : ''} ${canBring(c) ? '' : 'disabled'}><span class="face" style="--tone:${tone({ id: c.name })}" aria-hidden="true">${esc(Oi.initials(c.name))}</span><span><b>${esc(c.name)}</b>${bits.length || old ? `<span class="soft">${old || esc(bits.join('. '))}</span>` : ''}</span></label></li>`;
    }).join('')}</ul>`;
  };
  const bookChips = () => [['data', '🎂', `Com aniversário (${book.dated})`, book.dated], ['todos', '', `Todos (${book.list.length})`, true], ['meus', '', `Escolhidos (${book.on.size})`, true]].filter(c => c[3]).map(([k, i, text]) => `<button type="button" class="topic" data-act="book-show" data-item="${k}" aria-pressed="${!book.q.trim() && k === book.show}">${i ? `<i aria-hidden="true">${i}</i>` : ''}<span>${text}</span></button>`).join('');
  const bookGo = () => { const n = book.on.size; return `<button class="btn" data-act="book-next" ${n ? '' : 'disabled'}>${n ? `Trazer ${plural(n, 'pessoa', 'pessoas')}` : 'Escolha quem vem'}</button>`; };
  const paintBook = (list = true) => { $('.book-chips').innerHTML = bookChips(); $('.book-go').innerHTML = bookGo(); if (list) $('#results').innerHTML = bookList(); };
  const viewContacts = () => {
    if (!book) return `${band('Trazer dos contatos', 'Só quem você quer por perto')}<div class="page"><div class="stack narrow">
      ${picker() ? '<section class="empty"><h2>Direto da agenda</h2><p class="soft">Marque várias pessoas de uma vez. Por aqui vêm nome e número.</p><button class="btn" data-act="book-pick">Abrir minha agenda</button></section>' : ''}
      <section class="empty"><h2>Pelo arquivo de contatos</h2><p class="soft">Traz também os aniversários que já estão anotados no seu celular.</p>
        <details class="more" ${isApple ? 'open' : ''}><summary>Como pegar no iPhone</summary><ol class="how"><li>Abra o app Contatos e toque em Listas.</li><li>Segure o dedo na lista que quer e escolha Exportar.</li><li>Salve em Arquivos e volte pra cá.</li></ol></details>
        <details class="more" ${/Android/.test(navigator.userAgent) ? 'open' : ''}><summary>Como pegar no Android</summary><ol class="how"><li>Abra o app Contatos do Google.</li><li>Procure “Exportar para arquivo”. Costuma ficar em Organizar, ou em Corrigir e gerenciar.</li><li>Salve o arquivo e volte pra cá.</li></ol></details>
        <button class="btn ${picker() ? 'quiet' : ''}" data-act="book-file">Abrir o arquivo</button><input type="file" id="vcf" accept=".vcf,text/vcard,text/x-vcard" hidden></section>
      <p class="soft">O arquivo é lido aqui mesmo, no seu aparelho. Ele não vai pra internet, e só fica guardado quem você escolher.</p></div></div>`;
    const n = book.list.length;
    return `${band('Quem vem?', `${plural(n, 'contato', 'contatos')}${book.dated ? `, ${book.dated} com aniversário` : ''}`)}<div class="page"><div class="stack narrow" style="gap:16px">
      <div class="find"><label class="sr" for="book-q">Buscar pelo nome</label><input id="book-q" type="search" placeholder="Buscar pelo nome" value="${esc(book.q)}" autocomplete="off"></div>
      <div class="topics book-chips" role="group" aria-label="Quais contatos mostrar">${bookChips()}</div>
      <div id="results">${bookList()}</div><div class="book-go">${bookGo()}</div></div></div>`;
  };
  // Última pergunta antes de criar: onde eles moram no céu e de quanto em quanto tempo.
  const bringForm = () => {
    const n = book.list.filter(c => book.on.has(c.id) && !c.known).length, short = book.list.filter(c => book.on.has(c.id) && !(c.known && find(c.known)?.phone) && isShort(c.phone));
    if (!n) { bring(); return; }
    open(n === 1 ? 'Um mundim novo' : `${n} mundinhos novos`, `<form data-form="bring" novalidate>
      <div><label for="f-every">Quero conversar</label><select id="f-every" name="every">${EVERY.map(([v, t]) => `<option value="${v}" ${v === 30 ? 'selected' : ''}>${t}</option>`).join('')}</select>${CALM_HINT}</div>
      <div><label for="f-group">Turma <span class="hint">(opcional)</span></label><select id="f-group" name="group"><option value="">Nenhuma</option>${[...new Set([...Oi.groups(state.people), ...GROUPS])].map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select></div>
      ${short.length ? `<div><label for="f-ddd">DDD <span class="hint">(opcional)</span></label><input id="f-ddd" name="ddd" type="tel" inputmode="numeric" maxlength="3" placeholder="11" autocomplete="off" aria-describedby="ddd-why"><p class="hint" id="ddd-why">${short.length === 1 ? `O número de ${esc(Oi.firstName(short[0].name))} está sem.` : `${short.length} números estão sem.`} Sem ele, o WhatsApp não acha a pessoa.</p></div>` : ''}
      <p class="soft">Vale pra ${n === 1 ? 'essa pessoa' : 'todos agora'}. Depois dá pra mudar um por um.</p>${n > 3 ? '<p class="soft">Eles vão pedir oi aos poucos, uns três por dia.</p>' : ''}
      <p class="err" role="alert"></p>
      <button class="btn">${n === 1 ? 'Criar o mundim' : `Criar ${n} mundinhos`}</button></form>`);
  };
  // Número guardado sem DDD, coisa de agenda antiga: 8 ou 9 algarismos.
  const isShort = phone => /^\d{8,9}$/.test((phone || '').replace(/\D/g, ''));
  const bring = ({ every = 30, group, ddd = '' } = {}) => {
    const now = Oi.today(), picked = book.list.filter(c => book.on.has(c.id)), fresh = picked.filter(c => !c.known), phoneOf = c => (ddd && isShort(c.phone) ? `(${ddd}) ${c.phone}` : badPhone(c.phone) ? '' : c.phone);
    close(); history.replaceState(null, '', '#/'); brought = true; skyGroup = '';
    change(() => {
      for (const c of picked) { const p = c.known && find(c.known); if (p) { p.birthday ||= c.birthday; p.phone ||= phoneOf(c); } }
      // Os três primeiros já podem pedir um oi. Os outros esperam a vez, pra ninguém abrir o app e achar que está devendo cinquenta conversas.
      state.people.push(...fresh.map((c, i) => Oi.cleanPerson({ name: c.name, phone: phoneOf(c), birthday: c.birthday, every, group, snooze: i < 3 ? null : Oi.addDays(now, Math.min(14, Math.floor(i / 3))) })));
    }, fresh.length ? `${plural(fresh.length, 'mundim nasceu', 'mundinhos nasceram')} no seu céu` : `${plural(picked.length, 'mundim atualizado', 'mundinhos atualizados')}`);
  };

  // ---------- número no ícone ----------
  // Só com o app instalado e só se a pessoa ligar. No iPhone o número precisa da permissão de notificações, pedida na hora de ligar.
  const SEAL_KEY = 'mundim-numero';
  let seal = false;
  try { seal = localStorage.getItem(SEAL_KEY) === '1'; } catch { /* sem armazenamento */ }
  const canSeal = () => 'setAppBadge' in navigator && installed();
  const paintSeal = async () => {
    if (!canSeal()) return;
    const n = seal ? Oi.dated(state.people, Oi.today()) : 0;
    try { await (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()); } catch { /* o aparelho não deixou */ }
  };
  const setSeal = async on => {
    let ok = true;
    if (on && isApple && 'Notification' in window && Notification.permission !== 'granted') { try { ok = await Notification.requestPermission() === 'granted'; } catch { ok = false; } }
    seal = on && ok;
    try { localStorage.setItem(SEAL_KEY, seal ? '1' : '0'); } catch { /* sem armazenamento */ }
    const box = $('#seal'); if (box) box.checked = seal;
    await paintSeal();
    if (!ok) toast('O celular não deixou. Dá pra liberar nas notificações do Mundim, nos Ajustes do aparelho.');
  };

  // Os ajustes em três assuntos: cada linha já conta como está, e abre só quem precisa de explicação.
  const viewSettings = () => {
    const some = state.people.length > 0, saved = copyInfo().file, flip = (id, on, title, text) => `<label class="check switch"><span><b>${title}</b><span class="soft">${text}</span></span><input type="checkbox" role="switch" id="${id}" ${on ? 'checked' : ''}></label>`;
    const go = (title, text, to) => { const inner = `<span><b>${title}</b><span class="soft">${text}</span></span>`; return to[0] === '#' ? `<a class="goto" href="${to}">${inner}</a>` : `<button type="button" class="goto" data-act="${to}">${inner}</button>`; };
    const pocket = (key, title, hint, html) => fold(key, `<section><h2>${title}</h2>${html}</section>`, hint);
    return `${band('Ajustes')}<div class="page"><div class="stack narrow settings">
    <div class="drawers">${go('Como usar o Mundim', 'Tutorial com a Bia, sem salvar nem enviar nada', '#/tutorial')}</div>${installCard()}
    ${some ? '' : '<section class="empty"><h2 style="margin:0">Quer ver como fica cheio?</h2><button class="btn quiet" data-act="samples">Carregar exemplos</button></section>'}
    ${!some ? '' : chest('Lembretes', [
      pocket('avisos', 'Avisos no celular', 'Pelo seu calendário, às 9h', `<p class="soft">Leve aniversários e mensagens agendadas pro seu calendário. Ele avisa às 9h, mesmo com o app fechado. Mudou algo aqui? Baixe de novo.</p><button class="btn" data-act="ics">Baixar calendário</button>`),
      state.people.length > 3 || plan ? go('Cuidar de três amigos', plan ? `${cap(Regar.said(plan))}` : 'Um dia na semana, em dois minutos', 'plan') : '',
      canSeal() ? flip('seal', seal, 'Número no ícone', 'Aniversário, mensagem ou cápsula de hoje. Saudade não conta.') : ''])}
    ${chest('Seu céu', [
      !some ? go('Já tem um céu em outro aparelho?', 'Traga a cópia que você baixou lá', 'import') : pocket('copia', 'Cópia de segurança', saved ? `A última foi ${ago(Math.max(0, Oi.diffDays(saved, Oi.today())))}` : 'Nenhuma guardada fora daqui ainda', '<p class="soft">Tudo fica só neste navegador. Se você limpar os dados dele, perde a lista, então guarde uma cópia fora daqui.</p><div class="row"><button class="btn" data-act="export">Baixar cópia</button><button class="btn quiet" data-act="import">Trazer uma cópia</button></div>'),
      !some && !hasCopies ? '' : go('Voltar no tempo', 'Apagou alguém sem querer? Os últimos dias estão guardados', 'copies'),
      go('Trazer dos contatos', 'Várias pessoas de uma vez, com os aniversários', 'contacts')])}
    ${chest('O app', [flip('sound', Som.on, 'Sons', 'Música de sonho, vento e a vozinha dos mundins'), some ? go('Tudo que dá pra fazer', 'Cada coisa do Mundim, a um toque', '#/mapa') : ''])}
    <input type="file" id="file" accept=".json,application/json" hidden></div></div>`;
  };

  // A barra do celular acompanha a cor do alto da tela.
  const paintBar = (color = getComputedStyle($('.sky')).getPropertyValue('--sky-top').trim()) => {
    for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = color;
  };

  const paintEar = () => { for (const b of document.querySelectorAll('[data-act=sound]')) { b.setAttribute('aria-pressed', Som.on); b.title = Som.on ? 'Desligar sons' : 'Ligar sons'; } };

  // ---------- regar o céu ----------
  // round: a volta de agora. stops: as paradas; base: como cada mundim estava antes, pra saber o que mudou. Uma volta pela metade espera até o fim do dia.
  const PLAN_KEY = 'mundim-ritual';
  let round = null, plan = null;
  try { plan = Regar.clean(JSON.parse(localStorage.getItem(PLAN_KEY))); } catch { /* sem dia combinado */ }
  const savePlan = () => { try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch { /* sem espaço */ } };
  const startRound = () => {
    const now = Oi.today();
    if (round?.day === now && !round.over) { round.stops = round.stops.filter((q, i) => find(q.id) || (i < round.at && round.at--, false)); return; }
    if (round?.over && lastRoute === 'regar') return;
    const stops = Regar.stops(state.people, now);
    round = { day: now, at: 0, stops, base: new Map(stops.map(q => [q.id, Regar.mark(find(q.id))])), over: !stops.length };
  };
  const cared = q => { const p = find(q.id); return !!p && Regar.done(q, p, round.day, round.base.get(q.id)); };
  const roundView = p => {
    const q = round.stops[round.at], now = Oi.today(), n = esc(nick(p)), s = Oi.status(p, now), b = Oi.nextBirthday(p.birthday, now), ok = cared(q), last = round.at === round.stops.length - 1, party = b?.inDays === 0;
    const form = (kind, label, hint) => `<form class="inline" data-form="${kind}" data-id="${p.id}"><input name="text" aria-label="${label}" placeholder="${hint}" maxlength="3000" autocomplete="off" enterkeyhint="done"><button class="btn quiet">Guardar</button></form>`;
    const [title, sub, body] = q.kind === 'oi' ? (ok ? [`${n} floresceu`, 'O céu ficou mais bonito agora mesmo.', '']
      : [party ? `Hoje é o dia de ${n}` : s.days === null ? `O primeiro oi pra ${n}?` : s.due ? `Um oi pra ${n}?` : `Um oi pra ${n}, só porque sim?`,
        party ? 'Um parabéns seu cai bem demais.' : s.days === null ? 'O mundim já está pronto. Só falta a conversa.' : `Último papo ${ago(s.days)}. ${s.due ? 'As flores voltam na hora.' : 'Por aqui segue tudo florido.'}`,
        `<div class="row"><button class="btn" data-act="message" data-id="${p.id}" data-kind="${party ? 'birthday' : 'overdue'}">${party ? 'Dar parabéns' : 'Mandar um oi'}</button><button class="btn quiet" data-act="log" data-id="${p.id}">Já falei</button></div>`])
      : q.kind === 'festa' ? [ok ? `A festa de ${n} está cuidada` : `${cap(until(b.inDays))} tem festa de ${n}`, ok ? 'No dia, o app lembra você.' : 'Adiante uma coisinha agora e fique de boa no dia.',
        `${ok ? '' : `<button class="btn" data-act="round-cake" data-id="${p.id}">Deixar os parabéns prontos</button>`}<div class="ideas">${ok ? '' : '<p class="soft">Ou guarde uma ideia de presente:</p>'}${form('gift', 'Ideia de presente', ok ? 'Mais uma ideia?' : 'Ex.: aquele livro que comentou')}</div>`]
        : [ok ? `Nasceu um cantinho pra ${n}` : `O que ${n} anda curtindo?`, ok ? 'Olha lá em cima.' : p.likes.length ? `Você já contou de ${esc(listed(p.likes))}. O que mais?` : 'Cada gosto vira um cantinho no mundim. Um palpite já vale.', `${form('like', `Do que ${esc(p.name)} gosta`, p.likes.length ? 'Mais alguma coisa?' : 'Ex.: café, trilhas')}${hunches(p)}`];
    return `<div class="id guide watering" role="group" aria-labelledby="g-title"><ol class="dots" aria-label="Mundim ${round.at + 1} de ${round.stops.length}">${round.stops.map((d, i) => `<li class="${cared(d) ? 'on' : i === round.at ? 'here' : ''}"></li>`).join('')}</ol>
      <div><h1 id="g-title" tabindex="-1">${title}</h1><p class="soft">${sub}</p></div>${body}
      <div class="row next">${round.at ? '<button class="btn plain" data-act="round" data-to="-1">Voltar</button>' : ''}<button class="btn ${ok ? '' : 'quiet'}" data-act="round" data-to="1">${ok ? (last ? 'Terminar' : 'Próximo mundim') : last ? 'Hoje não' : 'Hoje não, próximo'}</button></div></div>`;
  };
  const roundHop = to => {
    const paint = () => { round.at += to; if (round.at >= round.stops.length) endRound(); render(); scrollTo(0, 0); ($('#g-title') || main).focus({ preventScroll: true }); };
    if (!document.startViewTransition || calm() || document.hidden) { paint(); return; }
    document.startViewTransition(paint).ready.catch(() => {});
  };
  const endRound = () => {
    round.over = true; round.at = round.stops.length;
    if (plan) { plan.last = Oi.today(); savePlan(); }
    if (round.stops.some(cared)) { Som.play('nasceu'); discover('regador'); }
  };
  const viewWatered = () => {
    const went = round.stops.map(q => ({ p: find(q.id), ok: cared(q) })).filter(q => q.p), n = went.filter(q => q.ok).length;
    const title = n ? 'Céu regado' : went.length ? 'Passeio feito' : 'Tudo regado por aqui', line = n ? `${n === 1 ? 'Um mundinho ganhou' : `${n === 2 ? 'Dois' : 'Três'} mundinhos ganharam`} um cuidado seu.` : went.length ? 'Só passar pra olhar também faz bem.' : 'Você já falou com todo mundo. Que céu bonito.';
    return `${band(title, line)}<div class="page"><div class="stack narrow watered"><div class="shower" aria-hidden="true">${Album.art('regador')}${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
      ${went.length ? `<ul class="went">${went.map(q => `<li><a class="planet" href="#/p/${q.p.id}">${face(q.p)}<span class="name">${esc(nick(q.p))}</span></a></li>`).join('')}</ul>` : ''}
      <section class="empty"><h2>${plan ? `Até ${Regar.DAYS[plan.day][2]}` : 'Quer um dia certo pra isso?'}</h2><p class="soft">${plan ? `Você combinou de cuidar de três amigos ${Regar.said(plan)}.` : 'O calendário do celular chama você uma vez por semana. Pulou uma? Nada acontece.'}</p><button class="btn ${plan ? 'quiet' : ''}" data-act="plan">${plan ? 'Mudar o dia' : 'Escolher dia e hora'}</button></section>
      <a class="btn ${plan ? '' : 'quiet'}" href="#/">Ver meu céu</a></div></div>`;
  };
  // No dia combinado, o Hoje convida. Nos outros dias fica só o botão pequeno.
  const roundCard = () => Regar.isDay(plan, Oi.today()) ? `<a class="water-card" href="#/regar">${Album.art('regador')}<span><b>Hoje é dia de cuidar de três amigos</b>${round?.day === Oi.today() && round.at && !round.over ? 'Você parou no meio. Bora continuar?' : 'Três cuidados pequenos, dois minutinhos.'}</span></a>` : '';
  const planDialog = () => open('Cuidar de três amigos toda semana', `<form data-form="plan" novalidate>${pick('day', 'Que dia', Regar.DAYS.map(d => [d[0], `<abbr title="${d[2]}">${d[1]}</abbr>`]), String(plan?.day ?? 0), 'week')}
    <div><label for="plan-time">Que horas</label><input id="plan-time" type="time" name="time" value="${plan?.time || '19:00'}"></div><p class="err" role="alert"></p>
    <div class="row"><button class="btn" name="to" value="ics">Pôr no calendário</button><button class="btn quiet" name="to" value="google">Google Agenda</button></div>
    <p class="soft">${plan ? 'Já tinha um lembrete no Google Agenda? Apague o antigo por lá.' : 'Quem avisa é o seu calendário, mesmo com o app fechado. Nenhum nome de amigo vai junto.'}</p>${plan ? '<button type="button" class="btn plain" data-act="plan-off">Não quero mais um dia fixo</button>' : ''}</form>`);

  // ---------- correio de festas ----------
  // own: o texto que a pessoa escreveu pra mandar a todos, só desta festa e só neste aparelho.
  const MAIL_KEY = 'mundim-correio';
  let own = null;
  try { own = Correio.clean(JSON.parse(localStorage.getItem(MAIL_KEY))); } catch { /* sem texto próprio */ }
  const saveOwn = () => { try { if (own) localStorage.setItem(MAIL_KEY, JSON.stringify(own)); else localStorage.removeItem(MAIL_KEY); } catch { /* sem espaço */ } };
  const garland = (sent, all) => {
    const { n, lit } = Correio.lamps(sent, all), at = i => { const x = 14 + (i + .5) * 332 / n, k = (x - 14) / 332 * 2 % 1; return [x, 14 + 4 * k * (1 - k) * 22]; }, INKS = ['#ff8fb4', '#ffd35c', '#86dcb4', '#8fc6ff', '#bda4ff'];
    return `<svg class="garland" viewBox="0 0 360 74" role="img" aria-label="${sent} de ${all} ${all === 1 ? 'cartinha entregue' : 'cartinhas entregues'}"><path d="M14 14q83 44 166 0q83 44 166 0" pathLength="1"/>${Array.from({ length: n }, (_, i) => { const [x, y] = at(i); return `<g class="${i < lit ? 'lit' : ''}" style="--c:${INKS[i % INKS.length]};--i:${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="halo" cy="12" r="15"/><rect x="-3" y="-1" width="6" height="6" rx="1.500"/><path class="bulb" d="M0 22c-4.500 0-7-3.600-7-7.500C-7 9.500-3.600 8-2.600 4.500h5.200C3.600 8 7 9.500 7 14.500 7 18.400 4.500 22 0 22Z"/></g>`; }).join('')}</svg>`;
  };
  const SEAL = '<svg class="wax" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3c4 0 5 3 8.500 4s7 0 9 3.500 0 6 1 9.500 4 5 2.500 9-5 4-7 7-2 7-6 8.500-6-1-9.500-1-6 3-10 1-3.500-6-6-8.500-6.500-3-7-7 3-5.500 3.500-9-1-7 2-9.500 6-1 9-3S20 3 24 3Z"/><path class="heart" d="M24 33c-6-4.500-9.500-8-9.500-12.200 0-3.300 2.300-5.300 4.800-5.300 2 0 3.700 1.100 4.700 2.900 1-1.800 2.700-2.900 4.700-2.900 2.500 0 4.800 2 4.800 5.300C33.500 25 30 28.500 24 33Z"/></svg>';
  const viewMail = () => {
    const now = Oi.today(), box = Correio.open(now), list = Correio.letters(state.people, now, own), sent = list.filter(it => it.sent).length, all = list.length, full = sent === all;
    const row = ({ person: p, sent: day, lines }) => { const n = esc(nick(p));
      return `<li class="letter${day ? ' sent' : ''}"><a class="stamp" href="#/p/${p.id}" aria-label="Ir pro mundim de ${n}">${face(p)}</a><div><h2>Pra ${n}</h2>${day ? `<p>${ago(Oi.diffDays(day, now)) === 'hoje' ? 'Recebeu seu oi hoje.' : `Vocês se falaram ${ago(Oi.diffDays(day, now))}.`}</p>` : `<p class="gist">${esc(lines[0])}</p>`}</div>${day ? SEAL : `<div class="row"><button class="btn" data-act="message" data-id="${p.id}" data-kind="correio">Mandar pra ${n}</button><button class="btn plain" data-act="log" data-id="${p.id}">Já falei</button></div>`}</li>`; };
    return `${band(box.title, full ? box.done : 'Uma cartinha pronta pra cada amigo.')}<div class="page"><div class="stack narrow agency">
      <div class="strung">${garland(sent, all)}<p>${full ? 'Varal todo aceso. Todo mundo recebeu seu carinho.' : sent ? `${plural(sent, 'cartinha entregue', 'cartinhas entregues')}. O varal vai acendendo.` : 'Cada cartinha acende uma luz no varal. Mande no seu ritmo.'}</p></div>
      ${full ? '' : `<details class="own" ${own?.key === box.key ? 'open' : ''}><summary>Escrever do meu jeito</summary><form data-form="mail" novalidate><label for="own" class="soft">Escreva uma vez só. Onde estiver [nome], entra o nome de cada pessoa.</label><textarea id="own" name="text" rows="4" maxlength="${Correio.MAX}" placeholder="Ex.: [nome], feliz festas! Que bom ter você por perto.">${esc(own?.key === box.key ? own.text : '')}</textarea><p class="err" role="alert"></p><div class="row"><button class="btn quiet">Usar em todas</button>${own?.key === box.key ? '<button type="button" class="btn plain" data-act="mail-off">Voltar pras prontas</button>' : ''}</div></form></details>`}
      <ul class="letters">${list.map(row).join('')}</ul>
      ${full ? '<a class="btn" href="#/">Ver meu céu</a>' : ''}</div></div>`;
  };
  // Nos dias de festa o Hoje abre a agência. Quando todo mundo recebeu, o cartão sai.
  // ---------- a virada ----------
  const digits = ms => Virada.clock(ms).replace(/\d/g, '<i>$&</i>');
  const yearTurn = () => {
    const v = state.people.length ? Virada.of(state.people) : null;
    if (!v) return '';
    const row = f => { const n = esc(Oi.firstName(f.p.name)), met = f.p.talks.some(t => t.date >= Oi.addDays(Oi.today(), v.turned ? -1 : 0)); return `<li><span>${f.turned ? `<b>${n}</b> já está em ${v.year}, ${f.there}.` : `<b>${n}</b> vira às ${f.clock} daqui, ${f.there}.`}</span>${f.turned && !met ? `<button class="btn small" data-act="message" data-id="${f.p.id}" data-kind="correio">Mandar um oi</button>` : ''}</li>`; };
    return `<section class="virada">${v.turned ? `<h2>Feliz ${v.year}!</h2><p>Tem fogos em todos os mundins.</p>` : `<h2>Contagem pra ${v.year}</h2><time role="timer" aria-live="off">${digits(v.left)}</time>`}${v.far.length ? `<ul>${v.far.slice(0, 4).map(row).join('')}</ul>` : ''}</section>`;
  };
  // Fogos de papel por cima da tela, uma vez só, na hora em que o ano vira com o app aberto.
  const FIRE = ['#ffd76b', '#ff8fa3', '#9fd8ff', '#c9a2ff', '#a7f0c0'];
  const fireworks = () => {
    if (calm()) return;
    const sky = Object.assign(document.createElement('div'), { className: 'fogos' }); sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = Array.from({ length: 9 }, (_, n) => `<b style="left:${12 + (n * 37) % 76}%;top:${10 + (n * 23) % 44}%;--c:${FIRE[n % 5]};--d:${(n * 0.42).toFixed(2)}s">${Array.from({ length: 20 }, (_, i) => `<i style="--a:${i * 18}deg;--r:${74 + (i % 3) * 38}px"></i>`).join('')}</b>`).join('');
    document.body.append(sky); setTimeout(() => sky.remove(), 6200);
  };
  let countdown = 0;
  const countYear = () => {
    clearTimeout(countdown); const el = $('.virada time'); if (!el) return;
    const v = Virada.of(state.people);
    if (v && !v.turned) { el.innerHTML = digits(v.left); countdown = setTimeout(countYear, 1000 - Date.now() % 1000 + 5); return; }
    if (dialog.open || typing()) { el.innerHTML = digits(0); countdown = setTimeout(countYear, 1000); return; }
    render(); if (!v || document.hidden) return;
    fireworks(); Som.play('surpresa'); toast(`Feliz ${v.year}! Que venha cheio de oi.`);
  };

  const mailCard = () => {
    const box = Correio.open(Oi.today()); if (!box) return '';
    const list = Correio.letters(state.people, Oi.today()), left = list.filter(it => !it.sent).length;
    return left ? `<a class="water-card mail-card" href="#/correio">${Album.art('carteiro')}<span><b>${box.title}</b>${left === 1 ? 'Tem uma cartinha pronta, é só mandar.' : `Tem ${left} cartinhas prontas, é só mandar.`}</span></a>` : '';
  };

  // ---------- gazeta do céu ----------
  // guess: os palpites da charada de hoje. Vive só na memória: recarregar começa de novo, e tudo bem.
  let guess = { day: '', no: new Set(), ok: false };
  const quizView = q => {
    if (guess.day !== Oi.today()) guess = { day: Oi.today(), no: new Set(), ok: false };
    const who = find(q.answer), tried = [...guess.no].map(find).filter(Boolean).at(-1);
    return `<h2>Quem é?</h2><p class="gz-clue">${esc(q.clue)}</p><div class="gz-picks" role="group" aria-label="Palpites">${q.options.map(p => `<button type="button" data-act="guess" data-id="${p.id}" class="${guess.ok && p.id === q.answer ? 'yes' : ''}" ${guess.ok || guess.no.has(p.id) ? 'disabled' : ''}>${face(p)}<span>${esc(nick(p))}</span></button>`).join('')}</div>
      <p class="gz-word" role="status">${guess.ok ? `Na mosca! É ${esc(nick(who))}. <a href="#/p/${who.id}">Fazer uma visita</a>` : tried ? `Quase! Não é ${esc(nick(tried))}. Tenta outra vez.` : 'As pistas saíram do que você já guardou aqui.'}</p>`;
  };
  const viewPaper = () => {
    const now = Oi.today(), it = Gazeta.issue(state.people, now, nick), { lead, sky, past } = it, day = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${now}T12:00:00`));
    const star = lead?.who[0], n = star && esc(nick(star)), cheer = lead?.key === 'festa' && !star.talks.some(t => t.date === now);
    return `${band('Jornalzinho do céu', 'O que anda acontecendo nos mundins.')}<div class="page"><article class="gz">
      <p class="gz-line"><span>${day[0].toUpperCase()}${day.slice(1)}</span>${it.special ? `<span class="gz-extra">${it.special.icon} Edição especial: ${it.special.name}</span>` : ''}<span>Edição ${it.number}</span></p>
      ${lead ? `<section class="gz-lead"><a class="gz-photo${lead.who.length > 1 ? ` two${lead.who.length > 2 ? ' three' : ''}` : ''}" href="#/p/${star.id}" aria-label="Ir pro mundim de ${n}">${lead.who.slice(0, 3).map(p => face(p)).join('')}</a><div><h2>${esc(lead.title)}</h2><p>${esc(lead.text)}</p>${cheer ? `<button class="btn" data-act="message" data-id="${star.id}" data-kind="birthday">Dar parabéns</button>` : lead.key === 'role' ? `<button class="btn" data-act="meet" data-id="${star.id}">Ver o rolê</button>` : lead.key === 'ponte' ? `<button class="btn" data-act="bridge" data-id="${star.id}" data-item="${lead.who[1].id}">Fazer as apresentações</button>` : lead.key === 'fios' ? `<button class="btn" data-act="news-tour" data-key="${lead.tour}">Ver o caminho no céu</button>` : `<a class="btn quiet" href="#/p/${star.id}">Ir pro mundim de ${n}</a>`}</div></section>` : ''}
      <div class="gz-cols"><div>
      ${it.briefs.length ? `<section><h2>Notícias curtas</h2><ul class="gz-briefs">${it.briefs.map(s => { const says = `<i aria-hidden="true">${s.icon}</i><span><b>${esc(s.title)}</b> ${esc(s.text)}</span>`; return `<li>${s.key === 'ponte' ? `<button type="button" data-act="bridge" data-id="${s.who[0].id}" data-item="${s.who[1].id}">${says}</button>` : s.key === 'fios' ? `<button type="button" data-act="news-tour" data-key="${s.tour}">${says}</button>` : `<a href="#/p/${s.who[0].id}">${says}</a>`}</li>`; }).join('')}</ul></section>` : ''}
      ${past ? `<section><h2>Do fundo do baú</h2><p class="gz-past"><span class="soft">${Lembranca.title(past)} ${past.kind === 'presente' ? `você deu pra ${esc(nick(past.person))}` : `com ${esc(nick(past.person))}`}</span><b>${esc(short(past.text))}</b></p><button class="btn quiet small" data-act="message" data-id="${past.person.id}" data-kind="lembranca">Puxar papo</button></section>` : ''}
      </div><div>
      <section class="gz-sky"><h2>Previsão do céu</h2><p>${sky.rows.length < state.people.length ? '<i aria-hidden="true">☀️</i> ' : ''}${sky.text}</p>${sky.rows.length ? `<ul>${sky.rows.map(r => `<li><i aria-hidden="true">${r.icon}</i><span><b>${esc(r.title)}</b> ${r.text}</span><button class="btn quiet small" data-act="message" data-id="${r.person.id}" data-kind="overdue" aria-label="Mandar um oi pra ${esc(nick(r.person))}">Dar um oi</button></li>`).join('')}</ul>` : ''}</section>
      ${it.ads.length ? `<section><h2>Classificados</h2><ul class="gz-ads">${it.ads.map(ad => `<li><button type="button" data-act="message" data-id="${ad.person.id}" data-kind="overdue"><i aria-hidden="true">${ad.icon}</i><span><b>${ad.head}</b> ${ad.text}</span><small>Tratar no mundim de ${esc(nick(ad.person))}</small></button></li>`).join('')}</ul></section>` : ''}
      ${it.riddle ? `<section class="gz-quiz">${quizView(it.riddle)}</section>` : ''}
      </div></div><p class="gz-end">Amanhã tem mais.</p></article></div>`;
  };

  // ---------- modo sonho ----------
  // A tela inteira vira céu e a câmera visita um mundim por vez. dream: { queue, id, step, lap, scenes, at, paused, back }.
  const SCENE = 7600, HUSH = 4200;
  let dream = null, awake = null, hushTimer = 0;
  const viewDream = () => {
    const w = main.clientWidth, h = Math.max(innerHeight, screen.height), tool = (act, label, path, more = '') => `<button type="button" class="d-btn" data-act="${act}" aria-label="${label}" title="${label}" ${more}><svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg></button>`;
    return `<section class="dream world sky arriving" data-still data-hour="${dream?.hour || hour()}" aria-label="Modo sonho">${space(Math.round(w * 1.5), h)}${clouds(w, 280, 104)}
      <div class="d-tools">${tool('dream-out', 'Sair do modo sonho', '<path d="M6 6l12 12M18 6 6 18"/>')}<span>${tool('sound', 'Ligar sons', '<circle cx="7" cy="17.500" r="2.400"/><circle cx="16" cy="15.500" r="2.400"/><path d="M9.400 17.500V6l9-2v11.500"/><path class="mute" d="M4 3.500 21 20.500"/>')}${tool('dream-pause', 'Pausar', '<path class="p-on" d="M9 6v12M15 6v12"/><path class="p-off" d="M9 6.500v11l8.500-5.500z"/>', 'aria-pressed="false"')}${tool('dream-next', 'Próximo mundim', '<path d="M18 6v12"/><path d="M6.500 6.500v11l8-5.500z"/>')}</span></div>
      <div class="d-words"><a class="d-name" href="#/"></a><p class="d-line"></p></div></section>`;
  };
  // Dias até o rolê, só na última semana: antes disso o passeio fala de outra coisa.
  const roleIn = p => { const plan = Role.of(p, Oi.today()); return plan && plan.days >= 0 && plan.days <= 7 ? plan.days : null; };
  const dreamOf = p => { const s = Oi.status(p, Oi.today()), a = Amizade.of(p), v = visitOf(p); return { name: Oi.firstName(p.name), days: s.days, fresh: freshOf(s.ratio), party: partyToday(p), soon: soon(p), role: roleIn(p), night: dream.hour === 'noite', likes: p.likes.map(short), pets: p.pets || [], pet: a.level > 1 ? a.pet : null, talked: a.days, memories: Jardim.bed(p).map(f => ({ id: f.id, text: short(f.note), when: fullDate(f.date) })), guest: v ? nick(v.person) : null }; };
  const dreamWords = ({ text, small = '' }) => {
    const line = $('.d-line'); if (!line) return;
    line.classList.add('off');
    setTimeout(() => { line.innerHTML = `${esc(text)}${small ? ` <small>${esc(small)}</small>` : ''}`; line.classList.remove('off'); }, 450);
  };
  // Marca a próxima cena. Tocar no planeta dá mais tempo pra olhar.
  const dreamWait = (ms = SCENE) => { clearTimeout(dream.timer); if (!dream.paused && !document.hidden) dream.timer = setTimeout(dreamStep, ms); };
  const dreamStep = () => {
    if (!dream) return;
    if (dialog.open) { dreamWait(1500); return; }
    if (++dream.at >= dream.scenes.length) { dreamHop(); return; }
    const scene = dream.scenes[dream.at];
    if (!calm() && !world.glimpse(scene.key)) { dreamStep(); return; }
    dreamWords(scene); dreamWait();
  };
  const dreamHop = () => {
    const d = dream, slot = $('.dream');
    clearTimeout(d.timer); slot.classList.add('leaving'); $('.d-words').classList.add('off');
    d.timer = setTimeout(() => { if (dream !== d || !slot.isConnected) return; d.id = null; dreamShow(); }, calm() ? 700 : 1500);
  };
  // Mostra o mundim da vez, ou escolhe o próximo.
  const dreamShow = () => {
    const d = dream, slot = $('.dream');
    if (!d || !slot) return;
    if (!find(d.id)) {
      d.queue = d.queue.filter(find);
      if (!d.queue.length) { d.queue = Sonho.order(state.people.map(p => p.id), d.last); if (d.last) d.lap++; }
      d.id = d.last = d.queue.shift(); d.hour = Sonho.hourAt(d.start, d.step++, d.lap);
    }
    const p = find(d.id), name = nick(p);
    d.scenes = Sonho.scenes(dreamOf(p)); d.at = 0;
    slot.classList.remove('leaving'); slot.classList.add('arriving'); slot.classList.toggle('odd', d.step % 2 === 1); slot.dataset.hour = d.hour;
    Som.scene({ sad: false, night: d.hour === 'noite', dream: true });
    if (world.host.parentElement !== slot) $('.space', slot).after(world.host);
    world.dream(!d.paused); world.glimpse(null);
    world.update({ ...sceneOf(p), hour: d.hour, ready: () => {
      if (dream !== d || !slot.isConnected) return;
      const link = $('.d-name'); link.href = `#/p/${p.id}`; link.textContent = Batismo.sign(p.world, name); link.setAttribute('aria-label', `Visitar ${p.world ? `${p.world}, ` : ''}o mundim de ${name}`);
      $('.d-words').classList.remove('off'); dreamWords(d.scenes[0]);
      requestAnimationFrame(() => requestAnimationFrame(() => slot.classList.remove('arriving')));
      dreamWait();
    } });
  };
  // Sem mexer, os botões somem. Qualquer toque traz de volta.
  const dreamTools = () => { const slot = $('.dream'); if (!slot) return; slot.classList.remove('hush'); clearTimeout(hushTimer); hushTimer = setTimeout(() => { if (!slot.querySelector('.d-tools :focus-visible') && !dream?.paused) slot.classList.add('hush'); }, HUSH); };
  // A tela não apaga enquanto o passeio está aberto, se o aparelho deixar.
  const stayAwake = async () => { try { if (dream && !document.hidden && !awake) { awake = await navigator.wakeLock?.request('screen') || null; awake?.addEventListener('release', () => { awake = null; }); if (!dream) awake?.release(); } } catch { /* bateria baixa ou navegador antigo: segue sem */ } };
  const startDream = () => {
    discover('sonho');
    dream ||= { queue: [], id: null, last: null, step: 0, lap: 0, start: hour(), hour: hour(), scenes: [], at: 0, paused: false, back: lastRoute !== null && lastRoute !== 'sonho' };
    dreamTools(); stayAwake(); paintPause();
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'focusin']) $('.dream').addEventListener(type, dreamTools);
    $('.dream').addEventListener('pointerdown', e => { if (e.target.tagName === 'CANVAS') dreamWait(11000); });
    loadWorld().then(() => { if (dream && $('.dream')) dreamShow(); }).catch(e => { console.warn(e); if ($('.dream')) { dreamOut(true); toast('O céu em 3D não abriu agora. Tenta de novo daqui a pouco?'); } });
  };
  const endDream = () => { if (!dream) return; clearTimeout(dream.timer); clearTimeout(hushTimer); dream = null; awake?.release(); awake = null; world?.dream(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const dreamOut = (home = false) => { if (!home && dream?.back) history.back(); else location.replace('#/'); };
  const paintPause = () => { const b = $('[data-act=dream-pause]'); if (!b) return; b.setAttribute('aria-pressed', dream.paused); b.title = dream.paused ? 'Continuar' : 'Pausar'; b.setAttribute('aria-label', b.title); };
  document.addEventListener('visibilitychange', () => { if (!dream) return; if (document.hidden) clearTimeout(dream.timer); else { stayAwake(); if (world) dreamWait(); } });
  document.addEventListener('fullscreenchange', () => { if (dream && !document.fullscreenElement) dreamOut(); });

  // ---------- filme da amizade ----------
  // O mundim da página volta pro primeiro papo e cresce até hoje. reel: { id, film, ms, last, raf, day, line, done }.
  let reel = null;
  const lapse = days => { const y = Math.floor(days / 365), m = Math.floor((days - y * 365) / 30.4); return !y ? span(days) : plural(y, 'ano', 'anos') + (m ? ` e ${plural(m, 'mês', 'meses')}` : ''); };
  const TALES = {
    comeco: () => 'Tudo começou aqui.', festa: () => '🎂 Papo bem no dia do aniversário', vontade: l => `✨ ${l.text}`, nota: l => `“${short(l.text)}”`,
    saudade: l => `${span(l.days)} de saudade`, volta: () => 'Aí veio um oi, e floresceu tudo de novo', degrau: (l, p) => { const s = Amizade.STEPS.find(q => q.key === l.step), pet = Amizade.of(p).pet; return s.key === 'bicho' ? `${pet.icon} ${pet.name} veio morar aqui` : `${s.icon} ${s.news}`; },
  };
  const filmLine = text => { const el = $('.film p'); if (!el) return; if (calm()) { el.textContent = text; return; } el.classList.add('off'); setTimeout(() => { el.textContent = text; el.classList.remove('off'); }, 220); };
  // Põe o mundim num instante do filme.
  const project = (film, s, ms) => { const b = film.beats[s.beat]; world.film({ beat: s.beat, ratio: s.ratio, at: Math.min(1, ms / film.length), season: Festas.of(s.date), bond: b.bond, garden: b.garden, born: b.born, stars: b.stars, step: b.step }); };
  // Larga o filme e devolve o mundim de agora. quiet: a página vai ser refeita logo em seguida.
  const stopFilm = (quiet = false) => {
    if (!reel) return;
    const p = find(reel.id); cancelAnimationFrame(reel.raf); reel = null;
    $('.film')?.remove(); $('.world')?.classList.remove('filming', 'ended'); world?.film(null);
    if (!quiet && p && place().id === p.id) showWorld(p);
  };
  const filmStep = now => {
    const r = reel, p = r && find(r.id);
    if (!p || !$('.film')) { stopFilm(true); return; }
    r.ms += Math.min(100, now - r.last); r.last = now;
    const { film } = r, s = film.shot(r.ms), month = `${Oi.MONTHS[Number(s.date.slice(5, 7)) - 1]} de ${s.date.slice(0, 4)}`;
    project(film, s, r.ms);
    if (month !== r.day) $('.film b').textContent = r.day = month;
    if (s.line !== r.line) { r.line = s.line; const l = film.lines[s.line]; filmLine(TALES[l.kind](l, p)); }
    $('.film i').style.scale = `${Math.min(1, r.ms / film.length)} 1`;
    if (r.ms < film.length) { r.raf = requestAnimationFrame(filmStep); return; }
    // Fim: o mundim de agora assume o lugar, e a plaquinha conta o que foi.
    r.done = true; $('.world').classList.add('ended'); world.film(null); showWorld(p); Som.play('flor');
    $('.film').classList.add('end'); $('.film b').textContent = 'Hoje'; filmLine(`${plural(film.talked, 'dia', 'dias')} de papo em ${lapse(film.span)}. ${freshOf(s.ratio) < 0.42 ? 'E um oi faz tudo florescer de novo.' : 'E a história continua.'}`);
    $('.film').insertAdjacentHTML('beforeend', '<button type="button" class="x again" data-act="film-again" aria-label="Ver de novo" title="Ver de novo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.200-5.100"/><path d="M4.500 3.500v4.200h4.200"/></svg></button>' + (mime() ? '<button type="button" class="btn small quiet" data-act="movie">Fazer um vídeo pra mandar</button>' : ''));
    discover('filme');
  };
  const startFilm = p => {
    stopFilm(true);
    const film = Filme.of(p, Oi.today()), slot = $('.world');
    if (!film || !slot || !world || world.host.parentElement !== slot) return;
    toastEl.classList.remove('on'); toWorld();
    slot.classList.remove('ended'); slot.classList.add('filming');
    slot.insertAdjacentHTML('beforeend', `<div class="film"><button type="button" class="x" data-act="film-out" aria-label="Fechar o filme">×</button><b></b><p aria-live="polite"></p><span class="reel" aria-hidden="true"><i></i></span></div>`);
    $('.film .x').focus({ preventScroll: true });
    reel = { id: p.id, film, ms: 0, last: performance.now(), raf: 0, day: '', line: -1 };
    reel.raf = requestAnimationFrame(filmStep);
  };

  let lastRoute = null, toTop = false, seenDay = '';
  const currentRoute = () => location.hash.replace(/^#\/?/, '');
  // Página de um amigo: p/<id>. No guarda-roupa dele: p/<id>/vestir. Dentro de casa: p/<id>/casa. Decorando: p/<id>/decorar.
  const place = (route = currentRoute()) => { const [, id = null, more = ''] = route?.match(/^p\/([\w-]+)(?:\/(vestir|casa|decorar))?$/) || []; return { id, more, dress: more === 'vestir', decor: more === 'decorar', home: more === 'casa' || more === 'decorar' }; };
  const shownPerson = () => calling()?.p || find(place().id) || (currentRoute() === 'regar' && round ? find(round.stops[round.at]?.id) : null) || null;
  const PAGES = ['pessoas', 'datas', 'ajustes', 'contatos', 'ano', 'sonho', 'album', 'regar', 'correio', 'gazeta', 'presentes', 'mapa', 'fios', 'tutorial'];
  // De qual lista a pessoa saiu pra visitar alguém, e em que altura estava. Voltar devolve pro mesmo lugar.
  let origin = null;
  const LISTS = { '': 'Mundim', pessoas: 'Pessoas', datas: 'Datas', presentes: 'Sacola', correio: 'Correio', gazeta: 'Jornalzinho', fios: 'Fios' };
  const wide = matchMedia('(min-width: 860px)');
  const viewOops = () => `${band('Opa, tropecei')}<div class="page"><section class="empty"><p>Esta tela não abriu direito. Seus amigos continuam guardados.</p><div class="row"><button class="btn" data-act="again">Tentar de novo</button>${state.people.length ? '<button class="btn quiet" data-act="export">Baixar uma cópia</button>' : ''}</div></section></div>`;
  const render = () => {
    // Atalho do ícone: "Nova pessoa" abre direto na janela.
    const adding = currentRoute() === 'nova';
    if (adding) history.replaceState(null, '', '#/');
    if (currentRoute() === 'regar') startRound();
    // Veio do mundim de alguém: o céu dos fios já abre com essa pessoa acesa.
    const thread = currentRoute().match(/^fios\/([\w-]+)$/);
    if (thread) { history.replaceState(null, '', '#/fios'); fio = { ...fio, on: thread[1], trail: [], link: false, was: null, n: 0, q: '' }; } else if (currentRoute() === 'fios' && lastRoute !== 'fios' && !lastRoute?.startsWith('p/') && !fio.told) fio = { ...fio, on: null, trail: [], link: false, was: null, n: 0, q: '', wide: false, fan: '' };
    endParade(); teia?.stop(); teia = null;
    const route = currentRoute(), person = shownPerson(), fitting = !!person && (place().dress || place().decor), inside = !!person && place().home, before = lastRoute === null ? {} : place(lastRoute);
    if (route.startsWith('p/') && !person) { location.replace('#/pessoas'); return; }
    if (person && lastRoute !== null && !lastRoute.startsWith('p/')) origin = lastRoute in LISTS ? { route: lastRoute, y: scrollY, all: allCards, soon: allSoon } : null;
    const again = !person && lastRoute?.startsWith('p/') && origin?.route === route ? { ...origin, on: before.id } : null;
    if ((fitting || inside) && worldOff) { location.replace(`#/p/${person.id}`); return; }
    if ((route === 'sonho' && worldOff) || (['sonho', 'regar', 'correio', 'gazeta', 'presentes', 'mapa', 'fios'].includes(route) && !state.people.length) || (route === 'correio' && !Correio.open(Oi.today()))) { location.replace('#/'); return; }
    if (route !== 'sonho') endDream();
    stopFilm(true);
    seenDay = Oi.today();
    if (guide && ((guide.call || null) !== call || person?.id !== guide.id || fitting || inside)) guide = null;
    const leavingTour = route !== 'tutorial' && tour;
    if (leavingTour) tour = null;
    if (route === 'tutorial' && !tour) {
      tour = { run: Tutorial.start(), from: ['ajustes', 'mapa', 'pessoas', 'datas'].includes(lastRoute) ? lastRoute : '', name: $('.first #f-name')?.value || '' };
      toastEl.classList.remove('on'); foundEl.classList.remove('on');
    }
    document.body.classList.toggle('touring', !!tour);
    if (call && !guide) { guide = { id: person.id, call, step: Math.min(call.step, stepsNow().length - 1) }; closet = { id: person.id, kind: 'vestir', rack: 'cabelo', past: [], back: false }; toastEl.classList.remove('on'); }
    // Quem você já conhece aparece de perto, de visual novo. Quem é novo chega como todo mundim: nascendo.
    if (call?.mine && !guide.born) { const c = call; guide.born = true; loadWorld().then(() => setTimeout(() => { if (call === c && world?.host.isConnected && !dialog.open) world.thank('Olha eu aqui!'); }, 1300)).catch(() => {}); }
    // Link cortado no caminho: nada pra mostrar, mas dá pra explicar.
    const lost = !call && /^(monta|chegou)\b/.test(route);
    if (fitting && (closet.id !== person.id || before.more !== place().more)) closet = { id: person.id, kind: place().more, rack: racksAt[place().more] || KITS[place().more].parts[0].key, past: [], back: before.id === person.id };
    if (inside && (hall.id !== person.id || !before.home)) hall = { id: person.id, at: 0, back: before.dress && before.id === person.id ? hall.back : before.id === person.id };
    const home = !person && !lost && !PAGES.includes(route) && state.people.length > 0;
    // O aviãozinho só voa quando dá pra ver o céu.
    held = new Set(home && !calm() && !document.hidden && (scrollY < 260 || toTop) ? [...greeted].filter(id => find(id) && lastPoints.has(id)) : []);
    greeted = new Set(); toTop = false;
    if (skyGroup && [...held].some(id => find(id).group !== skyGroup)) skyGroup = '';
    // Voltando de um mundim, o céu abre na parte onde ele mora.
    const back = lastRoute !== route && find(before.id) ? before.id : null;
    if (lastRoute !== route) { allCards = !!again?.all; allSoon = !!again?.soon; }
    document.body.classList.toggle('home', home);
    document.body.classList.toggle('inworld', !!person || route === 'ano'); document.body.classList.toggle('inyear', route === 'ano'); document.body.classList.toggle('dreaming', route === 'sonho');
    document.body.classList.toggle('guided', !!guide || fitting || inside || (!!person && route === 'regar'));
    document.body.classList.toggle('blank', !state.people.length && route !== 'contatos'); document.body.classList.toggle('hosted', call?.kind === 'monta');
    if (route !== 'contatos') book = null;
    // Se uma tela quebrar, ela não pode ficar em branco: os amigos estão guardados e a pessoa precisa saber disso.
    let html; try { html = tour ? viewTutorial() : person ? viewPerson(person) : route === 'pessoas' ? viewPeople() : route === 'datas' ? viewDates() : route === 'presentes' ? viewBag() : route === 'ajustes' ? viewSettings() : route === 'contatos' ? viewContacts() : route === 'ano' ? viewYear() : route === 'album' ? viewAlbum() : route === 'sonho' ? viewDream() : route === 'regar' ? viewWatered() : route === 'correio' ? viewMail() : route === 'gazeta' ? viewPaper() : route === 'mapa' ? viewMap() : route === 'fios' ? viewFios() : lost ? viewLost() : viewToday(); } catch (e) { setTimeout(() => { throw e; }); html = null; }
    main.innerHTML = html ?? viewOops();
    if (leavingTour?.name && $('.first #f-name')) {
      $('#f-name').value = leavingTour.name;
      $('.seed b').textContent = Oi.initials(leavingTour.name);
    }
    if (html === null) { lastRoute = route; for (const a of document.querySelectorAll('[data-tab]')) a.removeAttribute('aria-current'); return; }
    sticker.disconnect(); if ($('.stick')) sticker.observe($('.acts'));
    pourer.disconnect(); if ($('.pots')) pourer.observe($('.pots'));
    const near = [...held][0] || arrived || back;
    if (home) panTo(near ? partOf(near) : Math.min(panAt, $('.pan').children.length - 1));
    paintBar();
    paintEar();
    Som.scene({ sad: !!person && freshOf(Oi.status(person, Oi.today()).ratio) < 0.42, night: hour(person) === 'noite' });
    countYear();
    const tab = route === 'presentes' ? 'datas' : route === 'mapa' ? 'ajustes' : ['regar', 'correio', 'gazeta'].includes(route) ? 'hoje' : person || ['pessoas', 'contatos', 'fios'].includes(route) ? 'pessoas' : ['datas', 'ajustes'].includes(route) ? route : 'hoje';
    for (const a of document.querySelectorAll('[data-tab]')) a.toggleAttribute('aria-current', a.dataset.tab === tab) && a.setAttribute('aria-current', 'page');
    // No espelho e dentro de casa, a setinha volta pro mundim dele, não pro céu.
    const from = person && !wide.matches && !call ? fitting || inside ? place().decor ? 'Casa' : nick(person) : LISTS[origin?.route || ''] : 'Mundim';
    $('.brand').href = place().decor ? `#/p/${person.id}/casa` : fitting || inside ? `#/p/${person.id}` : !wide.matches && person && origin ? `#/${origin.route}` : '#/';
    $('.brand').textContent = from; if (from === 'Mundim') $('.brand').removeAttribute('aria-label'); else $('.brand').setAttribute('aria-label', `Voltar pra ${from}`);
    document.title = tour ? 'Como usar o Mundim · Tutorial' : call?.kind === 'monta' ? 'Seu mundim · Mundim' : person ? `${place().decor ? `Decorar a casa de ${Oi.firstName(person.name)}` : inside ? `Casa de ${Oi.firstName(person.name)}` : fitting ? `Guarda-roupa de ${Oi.firstName(person.name)}` : person.name} · Mundim` : route === 'ano' ? 'Seu ano no céu · Mundim' : route === 'correio' ? `${Correio.open(Oi.today()).title} · Mundim` : route === 'gazeta' ? 'Jornalzinho do céu · Mundim' : route === 'presentes' ? 'Sacola de presentes · Mundim' : route === 'mapa' ? 'Tudo que dá pra fazer · Mundim' : route === 'fios' ? 'Quem conhece quem · Mundim' : route === 'album' ? 'Álbum do céu · Mundim' : route === 'sonho' ? 'Modo sonho · Mundim' : route === 'regar' ? 'Cuidar de três amigos · Mundim' : ({ pessoas: 'Pessoas · Mundim', datas: 'Aniversários · Mundim', ajustes: 'Ajustes · Mundim', contatos: 'Trazer dos contatos · Mundim' })[route] || 'Mundim';
    if (lastRoute !== null && lastRoute !== route) { scrollTo(0, again ? again.y : 0); (seeking && $('#q') || again?.y && $(`.page a[href="#/p/${again.on}"]`) || main).focus({ preventScroll: true }); seeking = false; }
    const lastPage = lastRoute; lastRoute = route; fio.told = false;
    if (!tour) paintSeal();
    animateSky();
    askPics();
    // Contou um papo com a página lá embaixo: ela sobe pra você ver a flor nascer.
    if (person && lastPage === route && talkedFrom.has(person.id) && scrollY > 40) toWorld();
    if (tour) showTutorial(); else if (person) showWorld(person); else if (route === 'sonho') startDream(); else if (route === 'fios') startFios();
    // Saiu do espelho de roupa nova: ele comemora.
    if (person && !fitting && (before.dress || before.decor) && before.id === person.id && closet.past.length) { closet.past = []; world?.thank(before.decor ? 'Minha casa ficou linda!' : 'Amei o visual!'); }
    if (adding) newForm();
    // Veio do mapa: a página desce até a coisa e ela brilha um pouquinho.
    if (landing) {
      const spot = landing; landing = null;
      setTimeout(() => { const el = $(spot, main); if (!el) return; unfold(el); el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el.classList.add('found-it'); setTimeout(() => el.classList.remove('found-it'), 2600); }, calm() ? 60 : 650);
    }
    // Veio de uma lembrança: a página desce até aquela conversa.
    if (recalled) { recalled = null; setTimeout(() => $('.vines .dear')?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }), calm() ? 60 : 650); }
  };

  // ---------- janelas ----------
  const open = (title, body) => {
    stopFilm(); endStudio(); world?.rest(true);
    dialog.innerHTML = `<div class="dhead"><h2 id="dialog-title" tabindex="-1" autofocus>${title}</h2><button class="x" data-act="close" aria-label="Fechar">×</button></div>${body}`;
    if (dialog.open) $('#dialog-title').focus({ preventScroll: true }); else dialog.showModal();
    dialog.scrollTop = 0;
  };
  const close = () => { endStudio(); if (dialog.open) dialog.close(); };

  // ---------- postal ----------
  // O planeta posa num cartão do tamanho de um retrato. A imagem nasce e fica neste aparelho até a pessoa mandar.
  const SKIES = [['manha', '🌅', 'Manhã'], ['dia', '☀️', 'Dia'], ['tarde', '🌇', 'Tarde'], ['noite', '🌙', 'Noite']];
  const skyPicker = () => `<div class="topics skies" role="group" aria-label="Céu do postal">${SKIES.map(([k, i, t]) => `<button type="button" class="topic" data-act="card-sky" data-item="${k}" aria-pressed="false"><i aria-hidden="true">${i}</i><span>${t}</span></button>`).join('')}</div>`;
  const pressSky = on => { for (const el of dialog.querySelectorAll('.skies .topic')) el.setAttribute('aria-pressed', el.dataset.item === on); };
  const SHUFFLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c1.700 0 2.700-1.100 3.500-2.600M13 9.600c.800-1.500 1.800-2.600 3.500-2.600H20M17.500 4 20.500 7l-3 3M17.500 14l3 3-3 3"/></svg>';
  let studio = null;
  const endStudio = () => {
    if (!studio) return;
    const { stage, film, id, cam } = studio; studio = null;
    if (cam?.state === 'recording') cam.stop();
    stage?.close();
    if (film) { world?.film(null); const p = find(id); if (p && place().id === id) showWorld(p); }
  };
  const canSend = () => { try { return !!navigator.canShare?.({ files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } };
  const postalDialog = async p => {
    const name = Oi.firstName(p.name), n = esc(name), date = Oi.today();
    const lines = Postal.lines(name, occasionOf(p), roleCards(p)), send = canSend();
    open(`Postal pra ${n}`, `<div class="stackd postal" data-id="${p.id}">
      <canvas id="card" width="540" height="675" tabindex="0" role="img" aria-label="Postal com o mundim de ${n}. Setas giram, Enter muda a pose"></canvas>
      <p class="soft tipline">Arraste pra girar, toque pra mudar a pose</p>
      <div class="bubble"><label for="card-text" class="sr">Frase do postal</label><input id="card-text" maxlength="70" autocomplete="off" enterkeyhint="done"><button type="button" class="again" data-act="card-line" aria-label="Outra frase" title="Outra frase">${SHUFFLE}</button></div>
      ${skyPicker()}
      <div class="row">${send ? '<button class="btn" data-act="card-send">Mandar postal</button>' : ''}<button class="btn ${send ? 'quiet' : ''}" data-act="card-save">Guardar imagem</button></div><p class="err" role="alert"></p></div>`);
    $('#card-text').value = lines[0];
    const mine = studio = { id: p.id, name, sign: Batismo.sign(p.world, name), date, lines, at: 0, sky: null, stars: 0, hour: hour(p), stage: null };
    pressSky(mine.hour);
    await document.fonts?.load(`600 60px Fredoka`).catch(() => {});
    if (studio !== mine || !world) return;
    const box = $('#card'), pen = box.getContext('2d'), card = Postal.card({ w: box.width, h: box.height, name, date, sign: mine.sign });
    mine.write = () => card.front($('#card-text').value);
    mine.write();
    mine.stage = world.studio({ stage: box, w: box.width, h: box.height, area: Postal.area, hour: mine.hour, onSky: (sky, stars) => { mine.sky = sky; mine.stars = stars; card.back(sky, stars); }, onFrame: planet => card.draw(pen, planet) });
    box.classList.add('on');
  };
  // Postal com vários mundins: cada planeta posa sozinho e entra no mesmo céu, na ordem em que a foto fica pronta.
  // sizes: tamanho da foto de cada um. paint(pena, w, h, gente): como o céu fica. bar: botões a mais. gone: o que dizer depois de mandar e de guardar.
  const crewDialog = async ({ title, label, button, who, sizes, paint, lines, name, sign, gone, bar = '', turn = null }) => {
    const date = Oi.today(), send = canSend(), people = who.map(p => ({ id: p.id, name: nick(p), initials: Oi.initials(p.name), tone: tone(p), image: null }));
    open(title, `<div class="stackd postal">
      <canvas id="poster" class="turma" width="${turn ? 720 : 540}" height="${turn ? 900 : 675}" role="img" aria-label="${esc(label)}"></canvas>
      <p class="soft tipline" role="status">Chamando todo mundo pra foto…</p>
      <div class="bubble"><label for="card-text" class="sr">Frase do postal</label><input id="card-text" maxlength="70" autocomplete="off" enterkeyhint="done"><button type="button" class="again" data-act="card-line" aria-label="Outra frase" title="Outra frase">${SHUFFLE}</button></div>
      ${skyPicker()}${bar}
      <div class="row">${send ? `<button class="btn" data-act="card-send" disabled>${button}</button>` : ''}<button class="btn ${send ? 'quiet' : ''}" data-act="card-save" disabled>Guardar imagem</button>${turn && mime() ? '<button class="btn plain" data-act="sky-roll" disabled>Gravar vídeo girando</button>' : ''}</div><p class="err" role="alert"></p></div>`);
    $('#card-text').value = lines[0];
    const mine = studio = { gone, turn, name, sign, date, lines, at: 0, hour: hour(), stage: null, names: true };
    pressSky(mine.hour);
    await document.fonts?.load('600 60px Fredoka').catch(() => {});
    if (studio !== mine) return;
    const box = $('#poster'), pen = box.getContext('2d'), card = Postal.card({ w: box.width, h: box.height, ...mine }), layer = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); paint(c.getContext('2d'), w, h, people, mine); return c; };
    let planets = layer(box.width, box.height);
    const show = () => card.draw(pen, planets), row = $('.postal .row'), tip = $('.postal .tipline');
    // Depois de gravar, os botões são do vídeo. Mexeu em alguma coisa, aquele vídeo já não vale e o postal volta.
    mine.still = () => { if (!mine.file) return; mine.file = null; row.replaceChildren(...mine.keys); tip.textContent = mine.tip; planets = layer(box.width, box.height); };
    mine.frame = at => { mine.pose = at; paint(planets.getContext('2d'), box.width, box.height, people, mine); mine.pose = null; show(); };
    mine.write = () => { mine.still(); card.front($('#card-text').value); show(); };
    mine.again = () => { mine.still(); planets = layer(box.width, box.height); show(); };
    mine.stage = { hour: at => { mine.still(); [mine.sky, mine.stars] = Turma.SKIES[at]; card.back(mine.sky, mine.stars); show(); }, enlarge: (w, h, use) => use(layer(w, h)), close() {} };
    card.front(lines[0]); mine.stage.hour(mine.hour); box.classList.add('on');
    try {
      await loadWorld();
      for (const [i, p] of who.entries()) {
        await new Promise(ok => setTimeout(ok, 30));
        if (studio !== mine || world.host.isConnected) return;
        // Na foto da turma todo mundo sai florido.
        people[i].image = world.photo({ person: p, tone: tone(p), ratio: 0, birthday: partyToday(p), soon: soon(p), bond: Amizade.of(p), season: season(), pets: petsOf(p) }, Math.round(sizes[i]));
        mine.again();
      }
    } catch (e) { console.warn(e); }
    if (studio !== mine) return;
    $('.postal .tipline').textContent = people.every(q => q.image) ? 'Na foto da turma, todo mundo sai florido.' : 'Os planetas em 3D não abriram aqui, então a turma veio de bolinha.';
    for (const b of dialog.querySelectorAll('.postal .btn')) b.disabled = false;
  };
  const feastLines = (list, always) => Turma.lines({ born: list.filter(partyToday).map(nick), feast: season(), always });
  // O postal da turma: quem mora na mesma constelação.
  const turmaDialog = group => {
    const all = inGroup(group), who = all.slice(0, Turma.MAX), spots = Turma.seats(who.length);
    crewDialog({ title: 'Postal da turma', label: `Postal com os mundins de ${listed(who.map(nick))}`, button: 'Mandar no grupo', who, sizes: spots.map(q => q.r * 2), lines: feastLines(all), name: group, sign: `${group} no Mundim`, gone: ['A turma já está a caminho', 'Postal da turma guardado'],
      paint: (pen, w, h, people) => Turma.paint(pen, { w, h, who: people, rest: all.length - who.length }) });
  };
  // O postal do céu: todo mundo que você conhece, com os fios de quem conhece quem.
  const skyCard = () => {
    const list = Fios.web(state.people), know = Fios.know(state.people, list), now = Oi.today();
    // Se não couber todo mundo, entram os mais ligados e quem apareceu há menos tempo.
    const who = [...state.people].sort((a, b) => know.get(b.id).size - know.get(a.id).size || (Oi.status(a, now).days ?? 1e6) - (Oi.status(b, now).days ?? 1e6)).slice(0, Foto.MAX), ids = new Set(who.map(p => p.id));
    // A arrumação do céu depende da ordem: usa a mesma do mapa.
    const shown = state.people.filter(p => ids.has(p.id)), threads = list.filter(it => ids.has(it.a) && ids.has(it.b)), at = Foto.place(Fios.layout(shown, threads, { size: Foto.SIZE, ratio: Foto.RATIO }).points);
    const more = shown.map(p => ({ group: p.group, hue: p.group ? clubHue(p.group) : 0, moons: (p.moons || []).map(Luas.hue) }));
    crewDialog({ title: 'Postal do céu', label: `Postal com os mundins de ${listed(shown.map(nick))} e os fios entre eles`, button: 'Mandar postal', who: shown, sizes: shown.map(() => at.r * 2.24), lines: feastLines(state.people, Foto.lines(state.people.length, list.length)), name: 'ceu', sign: 'meu céu no Mundim', gone: ['Seu céu já está a caminho', 'Postal do céu guardado'],
      bar: '<label class="check tags"><input type="checkbox" id="card-names" checked><span>Mostrar os nomes</span></label>',
      turn: Foto.carousel(at, id => find(id)?.group, Fios),
      paint: (pen, w, h, people, { names, pose }) => Foto.paint(pen, { w, h, who: people.map((p, i) => ({ ...p, ...more[i] })), list: threads, at: pose || at, bow: Fios.bow, names, rest: state.people.length - shown.length }) });
  };
  // O cartão em tamanho de verdade.
  const cardFile = async () => {
    const [w, h] = Postal.SIZE, { name, date, sign, sky, stars, stage } = studio, big = Object.assign(document.createElement('canvas'), { width: w, height: h }), card = Postal.card({ w, h, name, date, sign });
    card.back(sky, stars); card.front($('#card-text').value); stage.enlarge(w, h, planet => card.draw(big.getContext('2d'), planet));
    const blob = await new Promise(ok => big.toBlob(ok, 'image/jpeg', 0.93));
    return new File([blob], Postal.fileName(name), { type: 'image/jpeg' });
  };
  // ---------- filme em vídeo ----------
  // O mesmo filme no papel do postal, gravado aqui no aparelho pra mandar pra própria pessoa. No fim, tudo floresce: o vídeo já é um oi.
  const FINALE = 3400, TAPES = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = () => { try { return HTMLCanvasElement.prototype.captureStream ? TAPES.find(t => MediaRecorder.isTypeSupported(t)) || '' : ''; } catch { return ''; } };
  const movieDialog = async p => {
    const name = Oi.firstName(p.name), n = esc(name), full = Filme.of(p, Oi.today()), film = Filme.of(p, Oi.today(), { quiet: true });
    if (!film || !world || !mime()) return;
    const secret = full.lines.some(l => l.kind === 'nota' || l.kind === 'vontade');
    open(`Filme pra ${n}`, `<div class="stackd postal movie">
      <canvas id="card" width="720" height="900" role="img" aria-label="Filme do mundim de ${n}"></canvas>
      <p class="soft tipline" role="status">${Math.round((film.length + FINALE) / 1000)} segundos de vocês dois, com um oi no final.</p>
      ${secret ? '<label class="check"><input type="checkbox" id="film-notes"><span>Mostrar o que eu anotei dos papos</span></label>' : ''}
      <div class="row"><button class="btn" data-act="film-roll">Gravar</button></div><p class="err" role="alert"></p></div>`);
    // Mudou a caixinha depois de gravar: aquele vídeo já não vale, grava outro.
    $('#film-notes')?.addEventListener('change', () => { if (!studio?.file) return; studio.file = null; $('.movie .tipline').textContent = 'Mudou o roteiro. Grave de novo pra valer.'; $('.movie .row').innerHTML = '<button class="btn" data-act="film-roll">Gravar</button>'; });
    const mine = studio = { id: p.id, name, film, stage: null, file: null, cam: null };
    await document.fonts?.load('600 60px Fredoka').catch(() => {});
    if (studio !== mine) return;
    const box = $('#card'), pen = box.getContext('2d'), card = Postal.card({ w: box.width, h: box.height, name, date: film.first, sign: Batismo.sign(p.world, name) });
    mine.write = (text, day) => { if (mine.said === text + day) return; mine.said = text + day; card.front(text, day); };
    mine.write('Tudo começou aqui.', film.first);
    mine.stage = world.studio({ stage: box, w: box.width, h: box.height, area: Postal.area, hour: hour(p), film: true, onSky: (sky, stars) => card.back(sky, stars), onFrame: planet => card.draw(pen, planet) });
    project(film, film.shot(0), 0);
    box.classList.add('on');
  };
  // Grava o que aparece no quadro. frame(ms, agora) pinta cada momento, ready(manda) chega com o vídeo pronto em m.file, lost() quando a tela saiu de vista no meio.
  const record = (m, box, { length, tail, frame, ready, lost }) => {
    const type = mime(), bits = [], stream = box.captureStream(30), cam = m.cam = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 });
    let ms = 0, last = performance.now(), cut = false;
    cam.ondataavailable = e => { if (e.data.size) bits.push(e.data); };
    cam.onstop = () => {
      for (const t of stream.getTracks()) t.stop();
      if (studio !== m) return;
      if (cut || !bits.length) { lost(); return; }
      const kind = type.split(';')[0]; m.file = new File(bits, Postal.fileName(m.name).replace('.jpg', `-${tail}.${kind.slice(6)}`), { type: kind });
      ready((() => { try { return !!navigator.canShare?.({ files: [m.file] }); } catch { return false; } })(), kind === 'video/mp4' ? 'Prontinho! Agora é só mandar.' : 'Prontinho! Se o app de mensagens não abrir este vídeo, mande como documento.');
      Som.play('surpresa');
    };
    const step = now => {
      if (studio !== m || cam.state !== 'recording') return;
      // A tela saiu de vista: o vídeo ficaria com um pedaço parado.
      if (now - last > 1500) { cut = true; cam.stop(); return; }
      ms += now - last; last = now; frame(ms, now);
      const bar = $('.postal .reel i'); if (bar) bar.style.scale = `${Math.min(1, ms / length)} 1`;
      if (ms < length) requestAnimationFrame(step); else cam.stop();
    };
    cam.start(500); requestAnimationFrame(now => { last = now; step(now); });
  };
  const REELING = '<span class="reel" role="presentation"><i></i></span>', LOST = 'A gravação parou no meio, porque a tela saiu de vista.';
  // O céu do postal dá uma volta inteira em torno de você.
  const rollSky = () => {
    const m = studio, box = $('#poster'), row = $('.postal .row'), tip = $('.postal .tipline'), knobs = dialog.querySelectorAll('.postal .bubble, .postal .skies, .postal .tags');
    if (!m?.turn || !box || m.cam?.state === 'recording') return;
    if (!m.file) { m.keys = [...row.children]; m.tip = tip.textContent; }
    const lock = on => { for (const el of knobs) el.inert = on; };
    m.file = null; $('.postal .err').textContent = ''; lock(true); row.innerHTML = REELING; tip.textContent = 'Gravando. Deixe esta tela aberta.';
    record(m, box, { length: Foto.REEL, tail: 'girando',
      frame: ms => m.frame(m.turn(...Foto.moment(ms))),
      ready: (send, say) => { lock(false); tip.textContent = say; row.innerHTML = `${send ? '<button class="btn" data-act="tape-send">Mandar o vídeo</button>' : ''}<button class="btn ${send ? 'quiet' : ''}" data-act="tape-save">Guardar vídeo</button><button class="btn plain" data-act="tape-back">Voltar pro postal</button>`; },
      lost: () => { lock(false); m.again(); row.replaceChildren(...m.keys); tip.textContent = `${LOST} Dá pra gravar de novo.`; } });
  };
  const tapeGone = via => { discover('postal'); close(); toast(via ? 'Seu céu já está a caminho' : 'Vídeo do céu guardado'); };
  const rollFilm = () => {
    const m = studio, box = $('#card'), p = m && find(m.id), row = $('.movie .row'), tip = $('.movie .tipline'), err = $('.movie .err');
    if (!m?.film || !m.stage || !p || m.cam?.state === 'recording') return;
    const film = m.film = Filme.of(p, Oi.today(), { quiet: !$('#film-notes')?.checked }), again = say => { tip.textContent = say; row.innerHTML = '<button class="btn" data-act="film-roll">Gravar de novo</button>'; };
    let stamp = 0, day = film.first;
    m.file = null; err.textContent = ''; if ($('#film-notes')) $('#film-notes').disabled = true;
    row.innerHTML = REELING; tip.textContent = 'Gravando. Deixe esta tela aberta.';
    const free = () => { if ($('#film-notes')) $('#film-notes').disabled = false; };
    record(m, box, { length: film.length + FINALE, tail: 'filme',
      frame: (ms, now) => {
        const s = film.shot(Math.min(ms, film.length)), l = film.lines[s.line], over = ms > film.length - 900;
        if (ms < film.length) project(film, s, ms); else world.film({ bloom: true });
        // O carimbo corre com os dias, sem pressa demais pra ler.
        if (now - stamp > 90 || over) { stamp = now; day = s.date; }
        m.write(ms >= film.length ? `Um oi pra você, ${m.name}!` : over ? `${plural(film.talked, 'dia', 'dias')} de papo em ${lapse(film.span)}` : TALES[l.kind](l, p), day);
      },
      ready: (send, say) => { free(); tip.textContent = say; row.innerHTML = `${send ? '<button class="btn" data-act="film-send">Mandar o filme</button>' : ''}<button class="btn ${send ? 'quiet' : ''}" data-act="film-save">Guardar vídeo</button><button class="btn plain" data-act="film-roll">Gravar de novo</button>`; },
      lost: () => { free(); again(LOST); } });
  };
  const filmGone = id => { discover('filme'); state.pending = { id, rid: null, via: 'WhatsApp', card: 'filme' }; save(); setTimeout(askSent, 400); };

  const cardGone = (id, via) => { discover('postal'); if (studio?.gone) { const [sent, kept] = studio.gone; close(); toast(via ? sent : kept); return; } state.pending = { id, rid: null, via, card: true }; save(); setTimeout(askSent, 400); };

  const picker = () => 'contacts' in navigator && 'select' in navigator.contacts;
  const newForm = () => {
    open('Quem vai ganhar um mundim?', `<form data-form="born" novalidate>${picker() ? '<button type="button" class="btn quiet" data-act="pick">Escolher dos meus contatos</button>' : ''}
      <div><label for="f-name">Nome</label><input id="f-name" name="name" maxlength="80" autocomplete="off" autocapitalize="words" enterkeyhint="go"><input type="hidden" id="f-phone" name="phone"></div>
      <p class="err" role="alert"></p><button class="btn">Criar o mundim</button><button type="button" class="btn plain" data-act="contacts">Trazer vários dos contatos</button><button type="button" class="btn plain" data-act="invite">Convidar alguém pra montar o próprio</button></form>`);
    if (!picker()) $('#f-name').focus();
  };
  // Constelação: um grupo de gente que se liga no céu. Cada pessoa mora em uma só.
  const GROUPS = ['Família', 'Faculdade', 'Trabalho', 'Infância', 'Bairro', 'Longe'];
  const groupForm = (name = '') => {
    const used = Oi.groups(state.people), ideas = name ? [] : GROUPS.filter(g => !used.some(u => plain(u) === plain(g)));
    open(name ? `Turma ${esc(name)}` : 'Nova turma', `<form data-form="group" data-id="${esc(name)}" novalidate>
      <div><label for="g-name">Nome</label><input id="g-name" name="name" maxlength="24" value="${esc(name)}" placeholder="Ex.: turma do vôlei" autocomplete="off">${ideas.length ? `<div class="topics names">${ideas.map(g => `<button type="button" class="topic" data-act="group-name" data-text="${g}">${g}</button>`).join('')}</div>` : ''}</div>
      <fieldset class="folks"><legend class="label">Quem faz parte</legend>${[...state.people].sort((a, b) => Oi.byName(a, b)).map(p => `<label class="check"><input type="checkbox" name="who" value="${p.id}" ${name && p.group === name ? 'checked' : ''}>${face(p)}<span>${esc(p.name)}${p.group && p.group !== name ? ` <span class="hint">${esc(p.group)}</span>` : ''}</span></label>`).join('')}</fieldset>
      <label class="check met"><input type="checkbox" name="met" ${name && state.people.some(p => p.group === name && p.loose) ? '' : 'checked'}><span>Esse pessoal se conhece <span class="hint">Desmarque se você só juntou por lugar ou assunto.</span></span></label>
      <p class="err" role="alert"></p>
      <div class="row last"><button class="btn">${name ? 'Salvar' : 'Acender no céu'}</button>${name ? `<button type="button" class="btn danger" data-act="ungroup" data-item="${esc(name)}">Desfazer</button>` : ''}</div></form>`);
  };
  // Só a data que falta, sem abrir o cadastro inteiro. Não sabe? Pergunta dali mesmo.
  const bornForm = p => {
    const n = esc(Oi.firstName(p.name));
    open(`Quando ${n} faz aniversário?`, `<form data-form="born-on" data-id="${p.id}" novalidate>
      <div><label for="b-on">Aniversário <span class="hint">(pode ser sem o ano)</span></label>${dateField(p.birthday, 'id="b-on"')}</div>
      <p class="err" role="alert"></p><div class="row"><button class="btn">Salvar</button><button type="button" class="btn quiet" data-act="message" data-id="${p.id}" data-kind="data">Perguntar pra ${n}</button></div></form>`);
  };
  const personForm = p => {
    const opt = (v, t, sel) => `<option value="${v}" ${sel ? 'selected' : ''}>${t}</option>`;
    const real = Ritmo.real(p, Oi.today()), every = p.every, choices = EVERY.some(e => e[0] === every) ? EVERY : [[every, every === 1 ? 'Todo dia' : `A cada ${every} dias`], ...EVERY];
    open('Editar pessoa', `<form data-form="person" data-id="${p.id}" novalidate>
      <div><label for="f-name">Nome</label><input id="f-name" name="name" maxlength="80" value="${esc(p.name)}" autocomplete="off" autocapitalize="words" required></div>
      <div><label for="f-every">Quero conversar</label><select id="f-every" name="every">${choices.map(([v, t]) => opt(v, t, v === every)).join('')}</select>${CALM_HINT}${real ? `<p class="hint real">Na prática, vocês têm se falado ${Ritmo.said(real.days)}.</p>` : ''}</div>
      <div><label for="f-b">Aniversário <span class="hint">(opcional, com ou sem o ano)</span></label>${dateField(p.birthday, 'id="f-b"')}</div>
      <div><label for="f-phone">WhatsApp <span class="hint">(com DDD, opcional)</span></label><input id="f-phone" name="phone" type="tel" maxlength="30" value="${esc(p.phone)}" autocomplete="off"></div>
      <div><label for="f-group">Turma <span class="hint">(opcional)</span></label><select id="f-group" name="group">${opt('', 'Nenhuma', !p.group)}${[...new Set([...Oi.groups(state.people), ...GROUPS])].map(g => opt(esc(g), esc(g), g === p.group)).join('')}</select></div>
      <div><label for="f-fuso">Onde mora <span class="hint">(se o relógio lá for outro)</span></label><select id="f-fuso" name="fuso">${opt('', 'Mesma hora que eu', !p.fuso)}${Fuso.REGIONS.map(([region, list]) => `<optgroup label="${region}">${list.map(([id, name]) => opt(id, name, id === p.fuso)).join('')}</optgroup>`).join('')}</select></div>
      <button type="button" class="btn danger gone" data-act="delete" data-id="${p.id}">Apagar ${esc(Oi.firstName(p.name))} do céu</button>
      <p class="err" role="alert"></p><button class="btn">Salvar</button></form>`);
  };

  // Escolha de um toque só: bolinhas de verdade por baixo, pra funcionar com teclado e leitor de tela.
  const pick = (name, label, options, value, cls = '') => `<fieldset class="pick ${cls}"><legend class="label">${label}</legend>${options.map(([v, text, i]) => `<label><input type="radio" name="${name}" value="${esc(v)}" ${v === value ? 'checked' : ''}><span>${i ? `<i aria-hidden="true">${i}</i>` : ''}${text}</span></label>`).join('')}</fieldset>`;
  // Registrar uma conversa nova ou, com o número dela, mudar uma que já existe.
  const logForm = (p, id, how, day) => {
    const now = Oi.today(), t = p.talks.find(q => q.id === id), days = t || day ? Oi.diffDays(t ? t.date : day, now) : 0, via = t ? t.via : how || Oi.lastTalk(p)?.via, known = VIAS.some(v => v[0] === via);
    open(t ? `Conversa de ${days === 0 ? 'hoje' : days === 1 ? 'ontem' : fullDate(t.date)}` : `Conversa com ${esc(Oi.firstName(p.name))}`, `<form data-form="log" data-id="${p.id}" data-item="${t ? t.id : ''}" novalidate>
    <div>${pick('when', 'Quando', [['0', 'Hoje'], ['1', 'Ontem'], ['x', 'Outro dia']], days < 2 ? `${days}` : 'x')}<input type="date" name="date" aria-label="Dia da conversa" value="${t ? t.date : day || now}" max="${now}"></div>
    ${pick('via', 'Por onde', VIAS.map(([v, i]) => [v, v, i]), known ? via : t ? '' : 'WhatsApp')}
    <div><label for="l-note">O que rolou <span class="hint">(opcional)</span></label><textarea id="l-note" name="note" rows="2" maxlength="500" placeholder="Ex.: vai mudar de emprego em março">${esc(t?.note)}</textarea><p class="hint small">Vira flor no jardim e quadro na casa de ${esc(Oi.firstName(p.name))}.</p></div>
    ${t || state.people.length < 2 ? '' : '<button type="button" class="btn plain with" data-act="with">Mais alguém estava junto?</button>'}
    ${pick('later', 'Quer perguntar depois como ficou?', [['', 'Não'], ['3', 'Em 3 dias'], ['7', '1 semana'], ['30', '1 mês']], '', 'later')}
    ${t ? `<button type="button" class="btn danger gone" data-act="log-off" data-id="${p.id}" data-item="${t.id}">Apagar esta conversa</button>` : ''}<p class="err" role="alert"></p><button class="btn">${t ? 'Salvar' : 'Guardar'}</button></form>`);
  };

  // Papo com a galera: um encontro só, contado no mundim de cada um que estava lá.
  const together = (p, talk) => { const names = talk.gang ? state.people.filter(q => q !== p && q.talks.some(t => t.gang === talk.gang)).map(q => esc(nick(q))) : []; return listed(names); };
  const listed = names => names.length > 4 ? `${names.slice(0, 3).join(', ')} e mais ${names.length - 3}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0] || '';
  const gangForm = (ids = [], was = {}) => {
    const now = Oi.today(), groups = Oi.groups(state.people), here = new Set(ids), list = [...state.people].sort((a, b) => here.has(b.id) - here.has(a.id) || Oi.byName(a, b));
    open('Encontrei a galera', `<form data-form="gang" novalidate>
      <fieldset class="crowd"><legend class="label">Quem estava junto?</legend>${groups.length ? `<div class="topics" role="group" aria-label="Turmas">${groups.map(g => `<button type="button" class="topic" data-act="gang-group" data-item="${esc(g)}" aria-pressed="false"><i aria-hidden="true">✦</i><span>${esc(g)}</span></button>`).join('')}</div>` : ''}
        <div class="heads">${list.map(p => `<label title="${esc(p.name)}"><input type="checkbox" name="who" value="${p.id}" ${here.has(p.id) ? 'checked' : ''}><span>${face(p)}<b>${esc(nick(p))}</b></span></label>`).join('')}</div></fieldset>
      <div>${pick('when', 'Quando', [['0', 'Hoje'], ['1', 'Ontem'], ['x', 'Outro dia']], was.when || '0')}<input type="date" name="date" aria-label="Dia do encontro" value="${was.date || now}" max="${now}"></div>
      ${pick('via', 'Por onde', VIAS.map(([v, i]) => [v, v, i]), was.via || 'Pessoalmente')}
      <div><label for="l-note">O que rolou <span class="hint">(opcional)</span></label><textarea id="l-note" name="note" rows="2" maxlength="500" placeholder="Ex.: churrasco na laje, choveu e ninguém ligou">${esc(was.note)}</textarea><p class="hint small">Vira flor no jardim e quadro na casa de todo mundo que foi.</p></div>
      <p class="err" role="alert"></p><div class="row last"><button class="btn">Guardar</button></div></form>`);
    paintGang(); askPics();
  };
  const paintGang = () => {
    const f = $('[data-form="gang"]'), on = new Set(new FormData(f).getAll('who')), n = on.size;
    for (const b of f.querySelectorAll('[data-act="gang-group"]')) b.setAttribute('aria-pressed', inGroup(b.dataset.item).every(p => on.has(p.id)));
    $('.last .btn', f).textContent = n > 1 ? `Guardar com ${n} pessoas` : 'Guardar';
    if (n) $('.err', f).textContent = '';
  };

  // As horas de sempre, a um toque. Outra hora continua valendo.
  const HOURS = [['', 'A combinar'], ['12:00', 'Almoço, 12h'], ['16:00', 'Tarde, 16h'], ['20:00', 'Noite, 20h'], ['x', 'Outra hora']];
  // Marcar um rolê. was: o que já estava marcado e vai mudar de dia.
  const meetForm = (p, bring = []) => {
    const now = Oi.today(), was = p.plan && Role.of(p, now) ? p.plan : null, days = Role.days(now), gap = was && Oi.diffDays(now, was.date), list = Role.ideas(p), gone = new Set(was ? Role.mates(p, state.people).map(q => q.id) : bring), pals = Fios.know(state.people).get(p.id), free = state.people.filter(q => q !== p && (gone.has(q.id) || !(q.plan && Role.of(q, now)))).sort((a, b) => gone.has(b.id) - gone.has(a.id) || pals.has(b.id) - pals.has(a.id) || Oi.byName(a, b)), start = was ? (days.some(d => d[0] === `${gap}`) ? `${gap}` : 'x') : (days.find(d => d[1] === 'Sábado') || days.at(-1))[0];
    open(was ? 'Mudar o rolê' : `Rolê com ${esc(Oi.firstName(p.name))}`, `<form data-form="meet" data-id="${p.id}" novalidate>
      <div>${pick('kind', 'O que vai ser?', list.map(k => [k.key, k.name, k.icon]), was ? was.kind : list[0].key, was && list.findIndex(k => k.key === was.kind) > 3 ? '' : 'few').replace('</fieldset>', '<button type="button" class="topic more" data-act="role-more">Mais ideias</button></fieldset>')}<label class="sr" for="m-what">Outro nome pro rolê</label><input id="m-what" name="what" maxlength="${Role.MAX}" autocomplete="off" placeholder="Ou do seu jeito: pastel na feira" value="${esc(was?.what)}"></div>
      <div>${pick('when', 'Que dia?', [...days, ['x', 'Outro dia']], start)}<input type="date" name="date" aria-label="Dia do rolê" min="${now}" value="${was && was.date > now ? was.date : Oi.addDays(now, 7)}"></div>
      <div>${pick('hour', 'Que horas?', HOURS, HOURS.some(h => h[0] === (was?.time || '')) ? was?.time || '' : 'x')}<input type="time" name="time" aria-label="Hora do rolê" value="${was?.time || '19:00'}"></div>
      ${free.length ? `<details class="more" ${gone.size ? 'open' : ''}><summary>Mais alguém vai?</summary><fieldset class="crowd"><legend class="sr">Quem mais vai</legend><div class="heads">${free.map(q => `<label title="${esc(q.name)}"><input type="checkbox" name="mate" value="${q.id}" ${gone.has(q.id) ? 'checked' : ''}><span>${face(q)}<b>${esc(nick(q))}</b></span></label>`).join('')}</div></fieldset></details>` : ''}
      <p class="err" role="alert"></p><div class="row last"><button class="btn" value="call">${was ? 'Salvar e avisar' : 'Marcar e chamar'}</button><button class="btn quiet" value="keep">Só ${was ? 'salvar' : 'marcar'}</button>${was ? `<button type="button" class="btn plain" data-act="meet-off" data-id="${p.id}">Desmarcar</button>` : ''}</div></form>`);
    askPics();
  };

  // Guardar isso: um link ou uma ideia, de quem é e onde fica. touched: o que a pessoa já escolheu, e o palpite não mexe mais.
  let keeping = null, carried = '';
  const KEEPS = [['gift', 'Presente', '🎁'], ['like', 'Gosta disso', '💛'], ['note', 'Bom lembrar', '📌']];
  const keepDialog = (text = '') => {
    if (!state.people.length) { carried = text; open('Guardar isso', `${text ? `<div class="paper"><p>${linkify(text)}</p></div>` : ''}<p>${text ? 'Adicione a pessoa e eu guardo isso no mundim dela.' : 'Primeiro adicione alguém. Depois é só guardar aqui o que você descobrir.'}</p><a class="btn" href="#/nova">Adicionar alguém</a>`); return; }
    const guess = Guarda.who(text, state.people), list = [...state.people].sort((a, b) => (b.id === guess) - (a.id === guess) || Oi.byName(a, b));
    keeping = { who: false, kind: false };
    open('Guardar isso', `<form data-form="keep" novalidate>
      <div><label for="keep-text">Um link ou uma ideia</label><textarea id="keep-text" name="text" rows="3" maxlength="1000" placeholder="Ex.: caneca de gatinho">${esc(text)}</textarea>${!text && navigator.clipboard?.readText ? '<button type="button" class="btn quiet under" data-act="keep-paste">Colar</button>' : ''}</div>
      ${pick('kind', 'O que é?', KEEPS, Guarda.kind(text))}
      <fieldset class="crowd"><legend class="label">De quem é?</legend><div class="heads">${list.map(p => `<label title="${esc(p.name)}"><input type="radio" name="who" value="${p.id}" ${p.id === guess ? 'checked' : ''}><span>${face(p)}<b>${esc(nick(p))}</b></span></label>`).join('')}</div></fieldset>
      <p class="err" role="alert"></p><div class="row last"><button class="btn">Guardar</button></div></form>`);
    paintKeep(); askPics();
  };
  const paintKeep = () => { const f = $('[data-form="keep"]'), p = find(new FormData(f).get('who')); $('.last .btn', f).textContent = p ? `Guardar pra ${nick(p)}` : 'Guardar'; $('.err', f).textContent = ''; };
  const guessKeep = () => {
    const f = $('[data-form="keep"]'), text = f.elements.text.value.trim(), who = Guarda.who(text, state.people);
    if (!keeping.kind) f.elements.kind.value = Guarda.kind(text);
    if (!keeping.who) for (const el of f.querySelectorAll('[name="who"]')) el.checked = el.value === who;
    paintKeep();
  };
  const storeKeep = (p, kind, text) => { quick[kind](p, Guarda.fit(text, kind)); };

  // Um lembrete só no calendário do celular, que avisa mesmo com o app fechado.
  const oneEvent = key => Oi.calendar(state.people, Oi.today(), key).events[0];
  const inCal = (key, label = 'Pôr no calendário') => ({ act: 'to-cal', id: key, item: '', label });
  const calDialog = key => {
    const e = oneEvent(key); if (!e) return;
    const file = first => `<button class="btn ${first ? '' : 'quiet'}" data-act="cal-file" data-id="${esc(key)}">Calendário do ${isApple ? 'aparelho' : 'celular'}</button>`, google = first => `<button class="btn ${first ? '' : 'quiet'}" data-act="cal-google" data-id="${esc(key)}">Google Agenda</button>`;
    open('Pôr no calendário', `<div class="stackd"><p><b>${esc(e.title)}</b><br>${cap(fullDate(e.date))}, às ${(e.time || '09:00').replace(/^0/, '').replace(':00', 'h').replace(':', 'h')}${e.rule ? '. Repete todo ano' : ''}</p>
      <div class="row">${isApple ? file(true) + google(false) : google(true) + file(false)}</div>
      <p class="soft">Assim o celular avisa mesmo com o Mundim fechado. No Google, o nome e as anotações desse lembrete vão pra sua agenda. Mudou de ideia? Apague por lá também.</p></div>`);
  };

  const scheduleForm = (p, date = Oi.addDays(Oi.today(), 1), text = '') => {
    const now = Oi.today(), party = Oi.nextBirthday(p.birthday, now)?.inDays, days = [['1', 'Amanhã'], ['7', 'Em 1 semana'], ['30', 'Em 1 mês'], ...(party > 1 && party !== 7 && party !== 30 ? [[String(party), 'No aniversário', '🎂']] : []), ['x', 'Outro dia']], gap = String(Oi.diffDays(now, date));
    open(`Mensagem pra ${esc(Oi.firstName(p.name))}`, `<form data-form="schedule" data-id="${p.id}" novalidate>
    <div>${pick('when', 'Dia de enviar', days, days.some(q => q[0] === gap) ? gap : 'x')}<input type="date" name="date" aria-label="Dia de enviar" min="${now}" value="${date}"></div>
    <div><label for="s-text">Mensagem</label><textarea id="s-text" name="text" maxlength="1000" placeholder="Ex.: Boa sorte na entrevista hoje!">${esc(text)}</textarea></div>
    <p class="soft">No dia, ela aparece no Hoje pra você enviar.</p><p class="err" role="alert"></p><button class="btn">Agendar</button></form>`);
  };

  const capsuleForm = p => {
    const now = Oi.today(), n = esc(nick(p)), dates = Capsula.dates(p, now);
    open(`Cápsula pra ${n}`, `<form data-form="capsule" data-id="${p.id}" novalidate>
      <div class="topics starts" role="group" aria-label="Ideias pra começar">${Capsula.STARTERS.map(([mark, label], i) => `<button type="button" class="topic" data-act="capsule-start" data-item="${i}"><i aria-hidden="true">${mark}</i><span>${label}</span></button>`).join('')}</div>
      <div><label for="c-text">Seu recado</label><textarea id="c-text" name="text" rows="5" maxlength="1000" placeholder="O que você quer que ${n} saiba lá na frente?"></textarea></div>
      <div>${pick('when', 'Quando abre', [...dates.map(([, label, date]) => [date, label]), ['x', 'Outro dia']], dates[0][2])}<input type="date" name="date" aria-label="Dia de abrir" min="${Oi.addDays(now, 1)}" value="${Capsula.addMonths(now, 3)}"></div>
      <p class="soft">Depois de fechada, ninguém lê até o dia chegar. Aí ela pula no quintal e você decide se manda.</p><p class="err" role="alert"></p><button class="btn">Fechar a cápsula</button></form>`);
  };
  // Abrir é um momento: o recado sai de dentro, com o que a amizade viveu enquanto ele esperava.
  // ---------- voltar no tempo ----------
  let coming = [];
  const copyDay = c => { const n = Oi.diffDays(c.day, Oi.today()); return n === 0 ? `de hoje às ${c.time}` : n === 1 ? `de ontem às ${c.time}` : `de ${fullDate(c.day)}`; };
  const COPY_WHY = { dia: 'Ao abrir o app', apagar: 'Antes de apagar alguém', restaurar: 'Antes de trocar o céu' };
  const copiesDialog = async () => {
    let list = [];
    try { list = await Cofre.list(); } catch { /* navegador sem esse armário */ }
    open('Voltar no tempo', list.length ? `<p class="soft">Escolha um dia pra ver o que tem nele. Nada muda antes de você confirmar.</p><ul class="list copies">${list.map(c => `<li><button class="item" data-act="copy-day" data-item="${c.key}"><div><h3>Céu ${copyDay(c)}</h3><p class="soft">${COPY_WHY[c.why] || 'Cópia'}</p></div><i class="go-in" aria-hidden="true"></i></button></li>`).join('')}</ul>`
      : '<p class="soft">Ainda não tem nenhum dia guardado. O primeiro aparece quando você abrir o app com gente no céu.</p>');
  };
  // Mostra o que muda antes de trazer uma cópia. Céu vazio não tem o que perder: vem direto.
  const MOVED_KEY = 'mundim-mudanca';
  const moveIn = (text, n) => {
    const more = Object.entries(Cofre.unpack(text));
    if (!more.length) return;
    try { for (const [k, v] of more) localStorage.setItem(k, v); sessionStorage.setItem(MOVED_KEY, String(n)); } catch { return; /* sem espaço: as pessoas já vieram */ }
    location.reload();
  };
  const bringBack = (people, title) => {
    if (!people.length) { toast('Essa cópia não tem ninguém. Nada mudou.'); return; }
    if (!real().length) { close(); change(() => { state.people = people; }, `${plural(people.length, 'pessoa', 'pessoas')} de volta no seu céu`); return; }
    coming = people;
    const { back, gone, fewer } = Cofre.compare(real(), people), who = list => esc(listed(list.map(p => p.name)));
    open(title, `<div class="stackd"><p>${plural(people.length, 'pessoa', 'pessoas')} nesta cópia.</p><ul class="facts">${back.length ? `<li><i aria-hidden="true">🪐</i><span>${back.length === 1 ? 'Volta' : 'Voltam'}: ${who(back)}</span></li>` : '<li><i aria-hidden="true">🪐</i><span>Ninguém a mais do que já está aqui</span></li>'}</ul>
      <button class="btn" data-act="copy-join">Juntar com o que está aqui</button><p class="hint small">Nada do que você tem hoje se perde.</p>
      <button class="btn quiet" data-act="copy-swap">Trocar tudo por esta cópia</button><p class="hint small">${gone.length || fewer ? `${[gone.length && `${gone.length === 1 ? 'Sai' : 'Saem'}: ${who(gone)}`, fewer && `${plural(fewer, 'conversa mais nova some', 'conversas mais novas somem')}`].filter(Boolean).join('. ')}.` : 'O céu fica igual ao da cópia.'}</p></div>`);
  };

  const capsuleDialog = (p, id) => {
    const c = p.capsules?.find(q => q.id === id), now = Oi.today();
    if (!c || Capsula.stateOf(c, now) === 'fechada') return;
    const first = !c.opened;
    if (first) { Som.play('surpresa'); toastEl.classList.remove('on'); change(() => { c.opened = now; }, null); }
    const s = Capsula.since(p, c), lived = listed([s.talks && plural(s.talks, 'conversa', 'conversas'), s.notes && plural(s.notes, 'lembrança', 'lembranças'), s.gifts && plural(s.gifts, 'presente', 'presentes')].filter(Boolean));
    open(first ? 'Chegou a hora!' : `Cápsula pra ${esc(nick(p))}`, `<div class="stackd unfold ${first ? 'fresh' : ''}" style="--tone:${tone(p)}">
      <p class="soft">Você guardou isto pra ${esc(nick(p))} em ${fullDate(c.made)}.</p>
      <div class="paper"><p>${linkify(c.text)}</p></div>
      <p class="soft lived">${lived ? `Enquanto ela dormia no quintal: ${lived}.` : 'Boa hora pra mandar um oi.'}</p>
      <div class="row"><button class="btn" data-act="capsule-send" data-id="${p.id}" data-item="${c.id}">Mandar pra ${esc(nick(p))}</button><button class="btn quiet" data-act="close">Guardar comigo</button></div></div>`);
    if (first && world?.host.isConnected) world.thank('Uma carta do passado!');
  };

  let draft = null;
  // Os recados começados e não mandados, um por pessoa.
  const HALF_KEY = 'mundim-rascunhos';
  let halves = {}; try { halves = Rascunho.clean(JSON.parse(localStorage.getItem(HALF_KEY)), Oi.today()); } catch { /* nenhum recado no meio */ }
  const saveHalves = next => { halves = next; try { localStorage.setItem(HALF_KEY, JSON.stringify(halves)); } catch { /* vale só agora */ } };
  const sendName = (p, kind, name) => ` data-name="${name}">${kind && halfOf(p, kind) ? 'Ver rascunho' : name}`;
  const halfOf = (p, kind) => (Rascunho.fits(halves[p.id], kind) ? halves[p.id].text : '');
  const touch = () => matchMedia('(pointer: coarse)').matches;
  // Fechou com recado no meio (ou apagou o que tinha): os botões de mandar da tela contam isso na hora.
  const nameHalf = () => { if (!draft?.kind) return; const p = find(draft.id), on = p && halfOf(p, draft.kind); if (!p) return; for (const b of main.querySelectorAll(`.cards [data-act="message"][data-id="${p.id}"][data-kind="${draft.kind}"]:not([data-rid]), :is(.acts, .stick) [data-act="message"][data-id="${p.id}"][data-kind="${draft.kind}"]`)) b.textContent = on ? 'Ver rascunho' : b.dataset.name; };
  const messageDialog = (p, kind, rid, old = null) => {
    const reminder = p.reminders.find(r => r.id === rid), now = Oi.today(), last = Oi.lastTalk(p), n = esc(Oi.firstName(p.name));
    const mail = kind === 'correio', plan = p.plan && Role.of(p, now), meet = kind === 'meet' && plan, post = kind === 'carta' && Carta.of(p, now), bridge = kind === 'ponte' && find(rid), about = kind === 'cumplice' && find(rid), plot = kind === 'terreno' && plotOf(p), gleam = kind === 'estrela' ? Estrela.idea(now) : Estrela.IDEAS.find(q => q.key === { voz: 'ligar', abraco: 'cafe' }[kind]), realKind = kind === 'overdue' || kind === 'lembranca' || mail || post || bridge || about || plot || gleam || meet || kind === 'data' ? Oi.occasion(p, now) : kind, past = Lembranca.of([p], now), dear = kind === 'lembranca' && !!past, wish = reminder || old || dear || mail || post || bridge || about || plot || gleam || meet || kind === 'data' ? null : Vontades.of(p, now);
    const subjects = Oi.subjects(p, realKind, now, nearOf(p));
    if (reminder) subjects.unshift({ key: 'recado', icon: '📝', label: 'Seu recado', lines: [reminder.text] });
    if (old) subjects.unshift({ key: 'capsula', icon: '🕰️', label: 'Sua cápsula', lines: [Capsula.letter(old), old.text] });
    // Lembrança desses dias: vai na frente quando você veio por ela, e fica por perto nas outras vezes.
    if (past) { const it = { key: 'lembranca', icon: '🌼', label: 'Lembrança', lines: Lembranca.lines(past) }; if (dear) subjects.unshift(it); else subjects.splice(-1, 0, it); }
    // O rolê marcado: o convite, ou a confirmação quando o dia chega perto.
    if (plan && plan.days >= 0) { const it = { key: 'role', icon: plan.icon, label: 'Rolê', lines: Role.lines(p, now, listed(Role.mates(p, state.people).map(nick))) }; if (meet) subjects.unshift(it); else subjects.splice(-1, 0, it); }
    // Quem está de visita hoje rende um convite pra três.
    const mate = Visitas.of(p, state.people, now)?.person;
    if (mate) { const who = nick(mate), at = subjects.findIndex(t => t.key === 'oi'), it = { key: 'juntos', icon: '👋', label: `Juntar com ${who}`, lines: [`Oi, ${Oi.firstName(p.name)}! Bora marcar alguma coisa com ${who}? Já tô imaginando nós três.`, `${Oi.firstName(p.name)}, e se a gente chamasse ${who} pra um café essa semana?`, `Oi, ${Oi.firstName(p.name)}! Tava aqui pensando em você e em ${who}. Quando a gente se junta?`] }; if (at > 0) subjects.splice(at, 0, it); else subjects.push(it); }
    // A vontade do dia vai na frente, já com a fala que combina.
    const wished = wish ? subjects.findIndex(t => t.key === wish.key) : -1;
    if (wished >= 0) subjects.unshift({ ...subjects.splice(wished, 1)[0], wish: true });
    // Veio do correio: a cartinha vai na frente, com a frase que estava na lista.
    if (mail) { const it = Correio.letters(state.people, now, own).find(q => q.person === p), i = subjects.findIndex(t => t.key === 'festa'); if (it && i >= 0) subjects.unshift({ ...subjects.splice(i, 1)[0], lines: it.lines }); }
    // Veio da carta: a pergunta de quem mora no mundim abre a conversa.
    if (post) { const who = Oi.firstName(p.name); subjects.unshift({ key: 'carta', icon: '💌', label: 'Da carta', lines: [`Oi, ${who}! ${post.ask}`, `${who}, fiquei com uma pergunta na cabeça: ${post.ask[0].toLowerCase()}${post.ask.slice(1)}`] }); }
    // Veio dos fios: apresentar alguém.
    if (bridge) subjects.unshift({ key: 'ponte', icon: '🤝', label: `Apresentar ${nick(bridge)}`, lines: Pontes.lines(Oi.firstName(p.name), nick(bridge), Pontes.shared(p, bridge)[0]?.a) });
    // Veio de alguém em comum: a festa, ou as novas.
    if (about) { const why = Cumplices.of(about, state.people, now)?.why || 'novas', b = Oi.nextBirthday(about.birthday, now); subjects.unshift({ key: 'cumplice', icon: { surpresa: '🤫', hoje: '🎉', novas: '👂' }[why], label: why === 'novas' ? `Notícias de ${nick(about)}` : `Festa de ${nick(about)}`, lines: Cumplices.lines(why, Oi.firstName(p.name), nick(about), { date: b?.date, now, gift: about.gifts.find(g => !g.done && g.text.length <= 60 && !/https?:/.test(g.text))?.text }) }); }
    // Veio do terreninho: a pergunta que falta responder.
    if (plot) subjects.unshift({ key: 'terreno', plot: plot.key, icon: plot.icon, label: plot.name, lines: Terreno.lines(plot, Oi.firstName(p.name)) });
    // Falta a data do aniversário: a pergunta já vai pronta.
    if (kind === 'data') { const who = Oi.firstName(p.name); subjects.unshift({ key: 'data', icon: '🎂', label: 'Aniversário', lines: [`Oi, ${who}! Que dia é o seu aniversário mesmo? Quero anotar pra nunca mais esquecer.`, `${who}, pergunta importante: quando é o seu aniversário? Esse ano eu não passo batido.`, `Oi, ${who}! Tô anotando a data de todo mundo que eu gosto. Qual é a sua?`] }); }
    // Veio da estrela caída: o jeito diferente de hoje vai na frente.
    if (gleam) subjects.unshift({ key: kind, icon: gleam.icon, label: gleam.title, lines: Estrela.lines(gleam, Oi.firstName(p.name)) });
    if (draft?.clip) URL.revokeObjectURL(draft.clip.url);
    const there = Fuso.note(Fuso.at(p), Oi.firstName(p.name));
    // Ficou um recado no meio da última vez: ele abre a janela, do jeito que estava.
    const half = rid || old ? '' : halfOf(p, kind); if (half) subjects.unshift({ key: 'meu', icon: '✏️', label: 'Rascunho', lines: [half] });
    draft = { kind: rid || old ? '' : kind, id: p.id, rid: (!bridge && !about && rid) || null, subjects, at: 0, lines: subjects.map((t, i) => (t.wish ? wish.at : 0)), given: '' };
    const memo = dear ? `${Lembranca.title(past)}: “${esc(past.text)}”` : reminder?.about ? `Você queria saber como ficou: “${esc(reminder.about)}”` : last?.note ? `Da última vez: “${esc(last.note)}”` : '';
    open(`Mensagem pra ${n}`, `<div class="stackd">
      ${wished >= 0 || memo || there ? `<div class="memo">${wished >= 0 ? `<p class="wish"><i aria-hidden="true">💭</i>${esc(wish.text)}</p>` : ''}${memo ? `<p>${memo}</p>` : ''}${there ? `<p>${tick(Fuso.at(p), there)}</p>` : ''}</div>` : ''}
      <div class="topics" role="group" aria-label="Assunto"></div>
      <div class="bubble"><label for="msg" class="sr">Mensagem</label><textarea id="msg" maxlength="2000"></textarea><button type="button" class="again" data-act="another">Outra ideia</button></div>
      ${clipRow(p)}
      <div class="row"><a class="btn" id="wa" target="_blank" rel="noopener noreferrer" data-act="whatsapp">Abrir no WhatsApp</a><button class="btn" data-act="clip-send" hidden>Mandar com o postal</button><button class="btn quiet" data-act="copy">Copiar</button>${p.phone && touch() ? `<a class="btn quiet" href="tel:+${Oi.phoneDigits(p.phone)}" data-act="call">Ligar</a>` : ''}${navigator.share && touch() ? '<button class="btn quiet" data-act="share">Outro app</button>' : ''}</div>
      ${p.phone && !badPhone(p.phone) ? '' : `<details class="number"><summary>${p.phone ? `O número de ${n} está sem o DDD. Completar?` : `Sem número salvo. Guardar o de ${n}?`}</summary><form class="inline" data-form="phone" data-id="${p.id}" novalidate><input name="phone" type="tel" aria-label="WhatsApp com DDD" placeholder="WhatsApp com DDD" maxlength="30" autocomplete="off" value="${esc(p.phone)}"><button class="btn quiet">Guardar</button></form><p class="err" role="alert"></p></details>`}</div>`);
    writeDraft();
  };

  // O postal que vai junto: uma foto pronta, que a pessoa troca tocando nela.
  const occasionOf = p => [{ birthday: 'aniversario', belated: 'atrasado' }[Oi.occasion(p, Oi.today())], Festas.wish(Oi.today(), Oi.firstName(p.name))?.key].filter(Boolean);
  const roleCards = p => { const plan = Role.of(p, Oi.today()); return plan && plan.days >= 0 ? Role.cards(p.plan, Oi.today()) : []; };
  const clipRow = p => (worldOff ? '' : `<div class="clip"><label class="check switch">${face(p)}<span><b>Juntar um postal</b><span class="soft">Uma foto do mundim vai com a mensagem</span></span><input type="checkbox" role="switch" id="clip"></label><div class="clipped" hidden></div></div>`);
  const clipCard = async turn => {
    const mine = draft, p = find(mine.id), box = $('.clipped', dialog), lines = Postal.lines(Oi.firstName(p.name), occasionOf(p), roleCards(p), mine.subjects[mine.at].key === 'role'), text = lines[turn % lines.length], [w, h] = Postal.SIZE;
    if (!mine.clip) { box.hidden = false; box.innerHTML = '<p class="soft" role="status">Tirando a foto…</p>'; }
    try {
      await Promise.all([loadWorld(), document.fonts?.load('600 60px Fredoka').catch(() => {})]);
      await new Promise(ok => setTimeout(ok, 30));
      if (draft !== mine || !box.isConnected || !$('#clip').checked) return;
      const big = Object.assign(document.createElement('canvas'), { width: w, height: h }), card = Postal.card({ w, h, name: Oi.firstName(p.name), date: Oi.today(), sign: Batismo.sign(p.world, Oi.firstName(p.name)) });
      card.front(text);
      if (!world.postcard({ person: p, tone: tone(p), birthday: partyToday(p), soon: soon(p), bond: Amizade.of(p), season: season(), pets: petsOf(p), picnic: picnicOf(p) }, { w, h, area: Postal.area, hour: hour(p), turn, onSky: card.back }, planet => card.draw(big.getContext('2d'), planet))) throw new Error('postal');
      const send = canSend(), make = type => new Promise(ok => big.toBlob(ok, type, 0.93)), jpg = await make('image/jpeg'), png = !send && window.ClipboardItem ? await make('image/png') : null;
      if (draft !== mine || !box.isConnected || !$('#clip').checked) return;
      if (mine.clip) URL.revokeObjectURL(mine.clip.url);
      mine.clip = { turn, send, png, url: URL.createObjectURL(jpg), file: new File([jpg], Postal.fileName(Oi.firstName(p.name)), { type: 'image/jpeg' }) };
      box.innerHTML = `<button type="button" class="shot" data-act="clip-next" aria-label="Trocar o postal. Agora: ${esc(text)}"><img src="${mine.clip.url}" width="96" height="120" alt=""></button><p class="soft">Toque na foto pra trocar a frase e a pose. ${send ? 'O texto também fica copiado: se o app levar só a foto, é só colar.' : png ? 'Ao abrir o WhatsApp, o postal fica copiado: é só colar na conversa.' : 'Ao abrir o WhatsApp, o postal vai pros seus downloads.'}</p>`;
      clipButtons();
    } catch (e) { console.warn(e); if (box.isConnected) { mine.clip = null; box.innerHTML = '<p class="soft" role="status">A foto não saiu desta vez. A mensagem vai do mesmo jeito.</p>'; clipButtons(); } }
  };
  const clipButtons = () => { const on = !!draft.clip?.send; $('#wa').hidden = on; $('[data-act="clip-send"]', dialog).hidden = !on; const other = $('[data-act="share"]', dialog); if (other) other.hidden = on; };
  const clipOff = () => { if (draft.clip) URL.revokeObjectURL(draft.clip.url); draft.clip = null; const box = $('.clipped', dialog); box.hidden = true; box.innerHTML = ''; clipButtons(); };
  const writeDraft = () => {
    const now = draft.subjects[draft.at], el = $('#msg');
    el.value = draft.given = now.lines[draft.lines[draft.at] % now.lines.length];
    $('.topics', dialog).innerHTML = draft.subjects.map((t, i) => `<button type="button" class="topic" data-act="topic" data-item="${i}" aria-pressed="${i === draft.at}"><i aria-hidden="true">${t.icon}</i><span>${esc(t.label)}</span></button>`).join('');
    $('.again').hidden = now.lines.length < 2;
    syncLink();
  };
  // Quem já escreveu do próprio jeito não perde o texto ao espiar outro assunto.
  const keepMine = () => {
    const text = $('#msg').value;
    if (text === draft.given || !text.trim()) return 0;
    const i = draft.subjects.findIndex(t => t.key === 'meu');
    if (i >= 0) { draft.subjects[i].lines = [text]; return 0; }
    draft.subjects.unshift({ key: 'meu', icon: '✏️', label: 'Seu texto', lines: [text] }); draft.lines.unshift(0); draft.at++;
    return 1;
  };
  const syncLink = () => { const p = draft && find(draft.id), a = $('#wa'); if (p && a) a.href = Oi.waLink(p.phone, $('#msg').value.trim()); };
  const PLANE = '<svg class="plane" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M11 0-9-9-4 0Z"/><path class="fold" d="M11 0-9 9-4 0Z"/></svg>';
  const askSent = () => {
    if (tour) return;
    const p = state.pending && find(state.pending.id);
    if (!p) { state.pending = null; return; }
    const n = esc(Oi.firstName(p.name)), call = state.pending.via === 'Ligação';
    open(call ? `Conseguiu falar com ${n}?` : `Mandou ${state.pending.card === 'filme' ? 'o filme' : state.pending.card ? 'o postal' : 'a mensagem'} pra ${n}?`, `<div class="stackd"><div class="asking">${face(p)}${PLANE}<p class="soft">Se ${call ? 'conversaram' : 'mandou'}, o mundim de ${n} floresce agora${state.pending.wish ? ' e ganha uma estrela' : ''}.</p></div><div class="row"><button class="btn" data-act="sent">${call ? 'Sim, falei' : 'Sim, mandei'}</button><button class="btn quiet" data-act="not-sent">Ainda não</button></div></div>`);
  };
  const markPending = (via = 'WhatsApp') => { const t = draft.subjects[draft.at]; state.pending = { id: draft.id, rid: draft.rid, via, ...(t.wish && { wish: `${t.icon} ${t.label}` }), ...(t.key === 'estrela' && { star: true }), ...(t.plot && { plot: t.plot }) }; save(); if (t.key === 'ponte') discover('apresentar'); setTimeout(askSent, 400); };

  const brim = p => { if (Potinhos.full(potsOf(p))) setTimeout(() => discover('potes'), 900); };
  const addTalk = (p, talk, rid) => {
    if (halves[p.id]) saveHalves(Rascunho.drop(halves, p.id));
    guide = null;
    if (p.plan && talk.via === 'Pessoalmente' && talk.date >= p.plan.date) { delete p.plan; setTimeout(() => discover('role'), 1600); }
    // O planeta mostra o antes e floresce na próxima vez que aparecer.
    const was = talkedFrom.get(p.id) || { bond: Amizade.of(p), garden: Jardim.bed(p).map(f => f.id) };
    if (talk.date === Oi.today()) was.ratio ??= Oi.status(p, Oi.today()).ratio;
    talkedFrom.set(p.id, was);
    if (talk.wish) was.wish = Vontades.DONE[p.talks.length % Vontades.DONE.length];
    if (talk.date === Oi.today()) greeted.add(p.id);
    const id = Oi.uid();
    p.talks.push({ id, note: '', ...talk }); sprouting = id;
    p.snooze = null;
    const r = p.reminders.find(q => q.id === rid);
    if (r) r.done = true;
    brim(p);
    return id;
  };
  // Registra e oferece, no aviso, anotar o que rolou.
  const logTalk = (p, talk, rid, message) => {
    const extra = { act: 'log', label: 'Anotar', id: p.id };
    change(() => { extra.item = addTalk(p, talk, rid); }, message, extra);
  };
  // No app instalado do iPhone o download comum falha: usa a folha de compartilhar.
  const deliver = async (name, text, type) => {
    if (isApple && installed() && navigator.canShare) {
      const file = new File([text], name, { type });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
      }
    }
    download(name, text, type);
    return true;
  };
  const download = (name, text, type) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  // Fila de botões que rola pro lado: o escolhido fica à vista.
  const showChip = () => $('.topic[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const toWorld = () => $('.world')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });

  // Convite pra pessoa montar o próprio mundim. Só o primeiro nome dela vai no link.
  const inviteDialog = p => {
    const n = p && esc(Oi.firstName(p.name)), lines = p ? `Oi, ${Oi.firstName(p.name)}! Tô fazendo um céu em que cada amigo tem um planetinha, e o seu tá esperando por você. Monta do seu jeito? Leva um minutinho.` : 'Oi! Tô fazendo um céu em que cada amigo tem um planetinha, e quero o seu nele. Monta do seu jeito? Leva um minutinho.';
    open(p ? `Convidar ${n}` : 'Convidar alguém', `<div class="stackd" data-invite="${p?.id || ''}">
      <p class="soft">${p ? n : 'Quem receber'} escolhe o visual, conta do que gosta e devolve pra você. Sem conta e sem instalar nada.</p>
      <div class="bubble"><label for="i-text" class="sr">Convite</label><textarea id="i-text" maxlength="600" rows="4">${esc(lines)}</textarea></div>
      <p class="hint">O link vai no fim da mensagem. Quem abrir vê só o próprio mundim, nada da sua lista.</p>
      <div class="row"><a class="btn" target="_blank" rel="noopener noreferrer" data-act="invite-wa">Abrir no WhatsApp</a><button class="btn quiet" data-act="invite-copy">Copiar</button>${navigator.share && touch() ? '<button class="btn quiet" data-act="invite-share">Outro app</button>' : ''}</div>
      <details class="number"><summary>Já recebeu o link de volta?</summary><p class="soft">Em geral é só tocar nele. Se abrir em outro lugar, cole aqui.</p><form class="inline" data-form="arrived" novalidate><input name="text" aria-label="Link que voltou" placeholder="Cole a mensagem ou o link" autocomplete="off"><button class="btn quiet">Abrir</button></form><p class="err" role="alert"></p></details></div>`);
  };
  const invited = () => find($('[data-invite]', dialog)?.dataset.invite) || null, inviteText = () => `${$('#i-text').value.trim()} ${linkTo(`monta/${Convite.ask(invited())}`)}`.trim();
  // Mandou o convite: isso também é um oi.
  const inviteGone = p => { if (!p) { close(); return; } state.pending = { id: p.id, rid: null, via: 'WhatsApp' }; save(); setTimeout(askSent, 400); };
  const copyText = async (text, box) => { try { await navigator.clipboard.writeText(text); return true; } catch { const el = Object.assign(document.createElement('textarea'), { value: text }); el.style.cssText = 'position:fixed;opacity:0'; box.append(el); el.select(); const ok = document.execCommand('copy'); el.remove(); return ok; } };
  const hostGone = () => { call.sent = true; keepCall(); paintGuide('#g-title'); world?.thank('Adorei meu mundim!'); };

  // ---------- ações ----------
  const actions = {
    'tour-step': d => {
      tour.run = Tutorial.move(tour.run, Number(d.to));
      paintTour('', Tutorial.steps[tour.run.at] === 'flor');
    },
    'tour-like': d => { tour.run = Tutorial.choose(tour.run, Number(d.item)); paintTour(`[data-act="tour-like"][data-item="${d.item}"]`); },
    'tour-pace': d => { tour.run.every = Number(d.item); paintTour(`[data-act="tour-pace"][data-item="${d.item}"]`); },
    'tour-idea': () => {
      tour.run.message = null; tour.run.idea++;
      $('#tour-msg').value = Tutorial.frame(tour.run, Oi.today()).message;
    },
    'tour-replay': () => { tour.run = Tutorial.start(); paintTour(); },
    // Tela cheia só funciona no próprio toque. No iPhone não existe pra página, e o céu ocupa a janela.
    round: d => roundHop(Number(d.to)),
    'round-cake': d => { const p = find(d.id), b = Oi.nextBirthday(p.birthday, Oi.today()); scheduleForm(p, b.date, Oi.subjects(p, 'birthday', b.date).find(s => s.key === 'niver').lines[0]); },
    plan: () => planDialog(),
    'mail-off': () => { own = null; saveOwn(); render(); toast('As frases prontas voltaram.'); },
    'plan-off': () => { plan = null; savePlan(); close(); render(); toast('Combinado. O lembrete que já está no calendário você apaga por lá.'); },
    'fio-play': () => { Som.play('toque'); startParade(); },
    'fio-zoom': d => teia?.zoom(Number(d.to)),
    'fio-spin': () => { endParade(); fio.spin = !fio.spin; $('.fio-orb').setAttribute('aria-pressed', fio.spin); if (fio.spin) discover('girar'); Som.play(fio.spin ? 'voo' : 'toque'); $('.fios .band-in p').textContent = fioHint(); teia.spin(fio.spin); },
    'fan-go': d => { fio = { ...fio, on: null, trail: [], link: false, was: null, fan: d.key }; location.hash = '#/fios'; },
    'fio-fan': d => { endParade(); fio = { ...fio, on: null, trail: [], link: false, fan: d.key === fio.fan ? '' : d.key }; Som.play(fio.fan ? 'voo' : 'toque'); paintFio(); if (fio.fan) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); },
    'fio-off': () => { const id = fio.on; fio.on = null; fio.trail = []; fio.fan = ''; paintFio(); $(`[data-fio="${id}"]`)?.focus({ preventScroll: true }); },
    'fio-way': d => { discover('fios'); fio.trail = Fios.path(Fios.know(state.people), fio.on, d.id) || []; fio.on = d.id; Som.play('toque'); paintFio(); $('.fio-card .btn')?.focus({ preventScroll: true }); },
    'fio-wide': () => { fio.wide = true; $('.fio-rows').innerHTML = fioRows(); askPics(); document.querySelectorAll('.fio-rows .item')[FIO_ROWS]?.focus({ preventScroll: true }); },
    'fio-see': d => { endParade(); fio = { ...fio, on: d.id, trail: [], link: false }; Som.play('toque'); paintFio(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); },
    'news-tour': d => { const it = Fios.tours(state.people).find(q => q.key === d.key); if (!it) return; discover('fios'); fio = { ...fio, on: it.on || it.trail.at(-1), trail: it.trail || [], link: false, was: null, fan: '', told: true }; location.hash = '#/fios'; },
    'fio-tour': d => { const it = Fios.tours(state.people).find(q => q.key === d.key); if (!it) return; endParade(); discover('fios'); fio = { ...fio, on: it.on || it.trail.at(-1), trail: it.trail || [], link: false }; Som.play('voo'); paintFio(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); },
    'fio-begin': d => { endParade(); fio = { ...fio, on: state.people.at(-1).id, link: false }; actions['fio-link'](d); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); },
    'fio-link': () => { fio = { ...fio, link: true, trail: [], n: 0, was: JSON.stringify(state) }; Som.play('toque'); paintFio(); $('.fio-card .btn')?.focus({ preventScroll: true }); },
    bridge: d => { const [a, b] = [find(d.id), find(d.item)]; if (a && b) bridgeDialog(a, b); },
    allies: d => alliesDialog(find(d.id)),
    'allies-ask': d => { close(); messageDialog(find(d.id), 'cumplice', d.item); },
    'bridge-ask': d => { close(); messageDialog(find(d.id), 'ponte', d.item); },
    huddle: d => meetForm(find(d.id), d.item.split(' ')),
    'bridge-meet': d => { close(); meetForm(find(d.id), [d.item]); },
    'bridge-done': d => {
      const [a, b] = [find(d.id), find(d.item)], was = JSON.stringify(state); close();
      if (currentRoute() !== 'fios') { change(() => Fios.tie(a, b, state.people), `${nick(a)} e ${nick(b)}: fio amarrado`); Som.play('nasceu'); return; }
      Fios.tie(a, b, state.people); save(); Object.assign(fio, { on: b.id, trail: [a.id, b.id], link: false }); Som.play('nasceu'); fioSaved(`${nick(a)} e ${nick(b)}: fio amarrado`, was); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    },
    'bridge-off': d => { paired = Pontes.clean([...paired, Fios.key(d.id, d.item)]); try { localStorage.setItem(PAIR_KEY, JSON.stringify(paired)); } catch { /* a ideia volta outro dia */ } close(); if ($('.fio-pairs')) { $('.fio-crews').innerHTML = crewsView(); $('.fio-pairs').innerHTML = pairsView(); askPics(); } else render(); toast('Combinado, não sugiro mais'); },
    'fio-done': () => { const { was, n } = fio; fio = { ...fio, link: false, was: null, n: 0 }; if (n && was !== JSON.stringify(state)) fioSaved('Fios guardados', was); else paintFio(); },
    'fio-kin': d => { const [a, b] = [find(fio.trail[0]), find(fio.on)], was = JSON.stringify(state); if (!a || !b) return; const same = Fios.know(state.people).get(a.id).get(b.id)?.kin === d.key; Fios.bind(a, b, same ? '' : d.key, state.people); save(); Som.play(same ? 'toque' : 'nasceu'); fioSaved(same ? 'Laço apagado. O fio continua' : `${nick(a)} e ${nick(b)}: ${Fios.kinOf(d.key).name.toLowerCase()} ${Fios.kinOf(d.key).icon}`, was); $(`.fc-kin [data-key="${d.key}"]`)?.focus({ preventScroll: true }); },
    'wonder-yes': d => { const [a, b] = [find(d.id), find(d.item)], was = JSON.stringify(state); if (!a || !b) return; Fios.tie(a, b, state.people); save(); doubt = { ...doubt, tied: [a.id, b.id], last: [a.id, b.id], again: Fios.key(a.id, b.id), back: '' }; discover('duvida'); Som.play('nasceu'); fioSaved(`${nick(a)} e ${nick(b)}: fio puxado`, was); $('.fio-wonder h3')?.focus({ preventScroll: true }); },
    'wonder-no': d => { doubt = { done: Pontes.clean([...doubt.done, Fios.key(d.id, d.item)], WONDERS), last: [d.id, d.item], tied: null, again: '', back: Fios.key(d.id, d.item) }; try { localStorage.setItem(WONDER_KEY, JSON.stringify(doubt.done)); } catch { /* pergunta outro dia */ } Som.play('toque'); paintWonder('h3'); },
    'wonder-next': () => { doubt.tied = null; doubt.again = ''; Som.play('toque'); paintWonder('h3'); },
    'maybe-yes': d => { const [a, b] = [find(d.id), find(d.item)]; if (!a || !b) return; change(() => Fios.tie(a, b, state.people), `${nick(a)} e ${nick(b)}: fio puxado`); discover('duvida'); Som.play('nasceu'); ($('#maybe-q') || $('.knows .btn'))?.focus({ preventScroll: true }); },
    'maybe-no': d => { doubt = { ...doubt, done: Pontes.clean([...doubt.done, Fios.key(d.id, d.item)], WONDERS), again: '', back: Fios.key(d.id, d.item) }; try { localStorage.setItem(WONDER_KEY, JSON.stringify(doubt.done)); } catch { /* pergunta outro dia */ } Som.play('toque'); const box = $('.knows'); if (box) { box.outerHTML = knowsView(find(d.id)); askPics(); } ($('#maybe-q') || $('.knows .btn'))?.focus({ preventScroll: true }); },
    'wonder-back': () => { doubt = { done: doubt.done.filter(k => k !== doubt.back), last: [], tied: null, again: doubt.back, back: '' }; try { localStorage.setItem(WONDER_KEY, JSON.stringify(doubt.done)); } catch { /* segue só na memória */ } Som.play('toque'); paintWonder('h3'); },
    'wonder-kin': d => { const [a, b] = doubt.tied.map(find), was = JSON.stringify(state), same = Fios.know(state.people).get(a.id).get(b.id)?.kin === d.key; Fios.bind(a, b, same ? '' : d.key, state.people); save(); Som.play(same ? 'toque' : 'nasceu'); fioSaved(same ? 'Laço apagado. O fio continua' : `${nick(a)} e ${nick(b)}: ${Fios.kinOf(d.key).name.toLowerCase()} ${Fios.kinOf(d.key).icon}`, was); $('.fio-wonder [data-act="wonder-next"]')?.focus({ preventScroll: true }); },
    'fio-tie': () => { const [a, b] = [find(fio.trail[0]), find(fio.on)], was = JSON.stringify(state); if (!a || !b) return; Fios.tie(a, b, state.people); save(); fio.trail = [a.id, b.id]; Som.play('nasceu'); fioSaved(`${nick(a)} e ${nick(b)}: fio amarrado`, was); },
    dream: () => { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); location.hash = '#/sonho'; },
    'dream-out': () => dreamOut(),
    film: d => startFilm(find(d.id)),
    movie: () => movieDialog(find(place().id)),
    'film-roll': rollFilm,
    'film-send': async () => {
      if (!studio?.file) return;
      const { id, file } = studio;
      try { await navigator.share({ files: [file] }); filmGone(id); } catch (e) { if (e.name !== 'AbortError') { console.warn(e); const err = $('.movie .err'); if (err) err.textContent = 'Não consegui abrir a lista de apps. Use "Guardar vídeo" e mande de lá.'; } }
    },
    'film-save': async () => {
      if (!studio?.file) return;
      const { id, file } = studio;
      if (await deliver(file.name, file, file.type)) filmGone(id);
    },
    'film-again': () => startFilm(find(place().id)),
    'film-out': () => { stopFilm(); $('[data-act=film]')?.focus({ preventScroll: true }); },
    'dream-next': () => { if (world && dream && !$('.dream').matches('.leaving, .arriving')) { Som.play('toque'); dreamHop(); } },
    'dream-pause': () => { dream.paused = !dream.paused; world?.dream(!dream.paused); paintPause(); dreamTools(); if (dream.paused) clearTimeout(dream.timer); else dreamWait(3000); },
    add: () => newForm(),
    invite: d => inviteDialog(d.id ? find(d.id) : null),
    'invite-wa': (d, el) => { const p = invited(), phone = p && Oi.phoneDigits(p.phone); el.href = phone ? Oi.waLink(p.phone, inviteText()) : Oi.waLink('', inviteText()); inviteGone(p); },
    'invite-copy': async () => { const p = invited(); if (await copyText(inviteText(), dialog)) { if (p) inviteGone(p); else { close(); toast('Convite copiado'); } } else toast('Não consegui copiar neste navegador.'); },
    'invite-share': async () => { const p = invited(); try { await navigator.share({ text: inviteText() }); inviteGone(p); } catch (e) { if (e.name !== 'AbortError') toast('Não consegui abrir a lista de apps. Use Copiar.'); } },
    'host-wa': (d, el) => { el.href = Oi.waLink('', hostText()); setTimeout(hostGone, 400); },
    'host-copy': async () => { if (await copyText(hostText(), document.body)) { hostGone(); toast('Link copiado. Agora é só colar na conversa'); } else toast('Não consegui copiar neste navegador.'); },
    'host-share': async () => { try { await navigator.share({ text: hostText() }); hostGone(); } catch (e) { if (e.name !== 'AbortError') toast('Não consegui abrir a lista de apps. Use Copiar link.'); } },
    'host-more': () => { call.sent = false; guide.step = call.step = 0; keepCall(); paintGuide('#g-title'); showWorld(call.p); },
    'leave-copy': async () => { toast(await copyText(location.origin + location.pathname, document.body) ? 'Link copiado. Agora é só colar no navegador' : 'Não consegui copiar daqui.'); },
    'call-link': async () => { toast(await copyText(location.href, document.body) ? 'Link copiado' : 'Não consegui copiar neste navegador.'); },
    'bring-in': () => {
      const { guest, note } = call, mine = Convite.target(state.people, guest), id = mine?.id || guest.id, n = Oi.firstName((mine || guest).name);
      call = guide = null; history.replaceState(null, '', `#/p/${id}`);
      change(() => {
        const p = mine || Oi.cleanPerson({ id, name: guest.name, every: 30 });
        if (!mine) state.people.push(p);
        addTalk(p, { date: Oi.today(), via: '', note: Convite.story(note) });
        Convite.join(p, guest);
      }, mine ? `Mundim de ${n} atualizado` : `O mundim de ${n} chegou no seu céu`);
      scrollTo(0, 0);
    },
    step: d => {
      const p = find(guide.id), to = Number(d.to), { kind } = stepNow(p);
      if (kind === 'name' && !$('#host-name').value.trim()) { $('.guide .err').textContent = 'Escreva um nome, pode ser apelido.'; $('#host-name').focus(); return; }
      // Data pela metade: avisa antes de seguir.
      if (kind === 'bday' && to > 0) { const f = $('[data-form="bday"]'), wrong = readBirthday(new FormData(f)).error; if (wrong) { $('.err', f).textContent = wrong[0]; f.elements[wrong[1]].focus(); return; } }
      guide.step = Math.max(0, Math.min(stepsNow().length - 1, guide.step + to));
      if (call) { call.step = guide.step; keepCall(); $('.place').classList.toggle('fitting', atMirror()); }
      Som.play('toque'); paintGuide('#g-title'); $('.guide').classList.add('turn'); askPics(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); showWorld(p);
    },
    taste: d => { toggleTaste(find(guide.id), d.text); paintGuide(`[data-act="taste"][data-text="${CSS.escape(d.text)}"]`); },
    rack: d => { if (!shownPerson()) return; closet.rack = racksAt[closet.kind] = d.item; Som.play('toque'); for (const el of main.querySelectorAll('.closet .topic')) el.setAttribute('aria-pressed', el.dataset.item === d.item); $('.racks').innerHTML = racksOf(shownPerson()); scrollTo(0, 0); $('.closet').scrollTop = 0; showChip(); hangTiles(); },
    surprise: () => { const p = shownPerson(), { surprise } = kit(); let look = surprise(); while (!look) look = surprise(); Som.play('surpresa'); dressUp(p, look); },
    unwear: () => { const p = shownPerson(); if (!closet.past.length) return; Som.play('toque'); dressUp(p, closet.past.pop(), false); if ($('.closet .back').disabled) $('.closet [data-act="dressed"]').focus({ preventScroll: true }); },
    dressed: () => { if (closet.back) history.back(); else location.replace(`#/p/${closet.id}${decorating() ? '/casa' : ''}`); },
    decorate: d => { location.hash = `#/p/${d.id}/decorar`; },
    enter: d => { if (world?.host.isConnected) world.enter(); else location.hash = `#/p/${d.id}/casa`; },
    leave: () => { Som.play('porta'); if (hall.back) history.back(); else location.replace(`#/p/${hall.id}`); },
    peek: d => { world?.show(d.item); },
    swap: () => { const p = shownPerson(), h = homeOf(p); hall.at = (h.at + 1) % h.pages; Som.play('toque'); const own = $('.home-in'), at = [own.scrollTop, scrollY]; own.outerHTML = homeView(p); $('.home-in').scrollTop = at[0]; scrollTo(0, at[1]); showWorld(p); $('.swap').focus({ preventScroll: true }); },
    'guide-tie': d => { const p = find(guide.id), q = find(d.id); Fios.linked(p, q, state.people) ? Fios.cut(p, q, state.people) : Fios.tie(p, q, state.people); save(); Som.play('toque'); paintGuide(`[data-act="guide-tie"][data-id="${CSS.escape(d.id)}"]`); worldSoon(); },
    'guide-crowd': () => { guide.crowd = true; paintGuide('.tastes .topic:nth-child(9)'); askPics(); },
    tastes: () => { guide.more = true; paintGuide('.tastes .topic:nth-child(10)'); },
    sound: () => { Som.set(!Som.on); paintEar(); const box = $('#sound'); if (box) box.checked = Som.on; },
    edit: d => personForm(find(d.id)),
    'role-more': (d, el) => { const box = (el || $('[data-act="role-more"]')).closest('.pick'); box.classList.remove('few'); $('label:nth-of-type(5) input', box).focus(); },
    'born-on': d => bornForm(find(d.id)),
    pan: d => panTo(panAt + Number(d.to), true),
    constellation: d => { skyGroup = d.item; panAt = 0; Som.play('toque'); render(); $(`.lit .topic[data-item="${CSS.escape(d.item)}"]`)?.focus({ preventScroll: true }); showChip(); },
    'world-up': () => { toWorld(); $('.acts .btn')?.focus({ preventScroll: true }); },
    seek: d => { search = d.item; $('#q').value = search; $('#results').innerHTML = peopleList(); askPics(); Som.play('toque'); $('#q').focus({ preventScroll: true }); },
    group: d => { listGroup = d.item; render(); $(`.topic[data-item="${CSS.escape(d.item)}"]`)?.focus({ preventScroll: true }); showChip(); },
    'new-group': () => groupForm(),
    'edit-group': () => groupForm(listGroup),
    'group-name': d => { $('#g-name').value = d.text; },
    ungroup: d => { close(); change(() => { for (const p of state.people) if (p.group === d.item) { delete p.group; delete p.loose; } }, 'Turma desfeita. As pessoas continuam no céu'); },
    'all-soon': () => { allSoon = true; render(); main.querySelectorAll('.soon li')[SOON]?.querySelector('a, button')?.focus({ preventScroll: true }); },
    'all-cards': () => { const n = main.querySelectorAll('.cards .card').length; allCards = true; render(); main.querySelectorAll('.cards .card')[n]?.querySelector('.btn').focus({ preventScroll: true }); },
    log: d => { toastEl.classList.remove('on'); logForm(find(d.id), d.item, d.via); },
    pot: d => potDialog(find(d.id), d.key),
    gang: () => { const g = currentRoute() === 'pessoas' ? listGroup : skyGroup; gangForm(g ? inGroup(g).map(p => p.id) : []); },
    'gang-group': d => { const boxes = inGroup(d.item).map(p => $(`.heads [value="${p.id}"]`)), all = boxes.every(b => b.checked); for (const b of boxes) b.checked = !all; paintGang(); },
    with: (d, el) => { const f = new FormData(el.form); gangForm([el.form.dataset.id], Object.fromEntries(['when', 'date', 'via', 'note'].map(k => [k, f.get(k)]))); },
    contacts: () => { close(); if (currentRoute() === 'contatos') { book = null; render(); } else location.hash = '#/contatos'; },
    'book-file': () => $('#vcf').click(),
    'book-pick': async () => {
      try { const list = (await navigator.contacts.select(['name', 'tel'], { multiple: true })).filter(c => c.name?.[0]?.trim()).map(c => ({ name: c.name[0].trim().slice(0, 80), phone: (c.tel?.[0] || '').slice(0, 30), birthday: null })); if (list.length) openBook(Contatos.tidy(list), true); } catch { toast('Não consegui abrir a agenda. Tente pelo arquivo.'); }
    },
    'book-show': d => { book.show = d.item; book.q = ''; $('#book-q').value = ''; paintBook(); $(`.book-chips [data-item="${d.item}"]`).focus({ preventScroll: true }); showChip(); },
    'book-all': () => { const able = bookShown().filter(canBring), all = able.every(c => book.on.has(c.id)); for (const c of able) if (all) book.on.delete(c.id); else book.on.add(c.id); paintBook(); ($('.every') || $('#book-q')).focus({ preventScroll: true }); },
    'book-next': () => bringForm(),
    schedule: d => scheduleForm(find(d.id)),
    meet: d => meetForm(find(d.id)),
    'meet-done': d => {
      const p = find(d.id), rest = Role.mates(p, state.people), ago = Oi.diffDays(p.plan.date, Oi.today());
      if (rest.length) gangForm([p, ...rest].map(q => q.id), { when: ago < 2 ? `${ago}` : 'x', date: p.plan.date, via: 'Pessoalmente' }); else logForm(p, null, 'Pessoalmente', p.plan.date);
    },
    'meet-off': d => { close(); change(() => { const p = find(d.id); for (const q of [p, ...Role.mates(p, state.people)]) delete q.plan; }, 'Rolê desmarcado'); },
    'to-cal': d => calDialog(d.id),
    'cal-file': d => { deliver('mundim-lembrete.ics', Oi.calendar(state.people, Oi.today(), d.id).text, 'text/calendar'); close(); toast('Abra o arquivo pra pôr no calendário.'); },
    'cal-google': d => { const e = oneEvent(d.id); close(); if (e) window.open(Oi.googleLink(e), '_blank', 'noopener'); toast('Falta só salvar no Google Agenda.'); },
    capsule: d => { const p = find(d.id); if (Capsula.full(p)) { toast(`O quintal já tem ${Capsula.MAX} cápsulas esperando. Abra uma antes.`); return; } capsuleForm(p); },
    'capsule-start': d => { const el = $('#c-text'), text = Capsula.STARTERS[d.item][2], blank = !el.value.trim() || Capsula.STARTERS.some(s => s[2].trim() === el.value.trim()); el.value = blank ? text : `${el.value.trimEnd()}\n\n${text}`; el.focus(); el.setSelectionRange(el.value.length, el.value.length); el.scrollTop = el.scrollHeight; },
    'capsule-open': d => capsuleDialog(find(d.id), d.item),
    letter: d => letterDialog(find(d.id)),
    fallen: () => starDialog(),
    ride: () => rideDialog(),
    'fallen-next': () => { wisher.at++; starDialog(); $('[data-act="fallen-next"]', dialog)?.focus({ preventScroll: true }); },
    'capsule-send': d => { const p = find(d.id); messageDialog(p, 'overdue', null, p.capsules.find(c => c.id === d.item)); },
    year: d => { sky365 = { year: d.item, star: null, turn: 0 }; Som.play('toque'); render(); $(`.years .topic[data-item="${d.item}"]`)?.focus({ preventScroll: true }); },
    star: d => goStar(sky365.star === null ? (d.to > 0 ? 0 : -1) : sky365.star + Number(d.to)),
    'more-notes': () => { sky365.turn++; Som.play('toque'); $('.y-notes').innerHTML = noteCards(yearData()); },
    'first-oi': d => { const p = find(d.id); scheduleForm(p, d.date, Festas.wish(d.date, Oi.firstName(p.name))?.lines[0]); },
    figure: d => figureDialog(d.item),
    poster: () => { Som.play('surpresa'); posterDialog(); },
    'poster-save': async () => { const file = await posterFile(); await deliver(file.name, file, file.type); },
    'poster-send': async () => { try { await navigator.share({ files: [await posterFile()] }); } catch (e) { if (e.name !== 'AbortError') { const err = $('.postal .err'); if (err) err.textContent = 'Não consegui abrir a lista de apps. Use "Guardar imagem".'; } } },
    message: d => messageDialog(find(d.id), d.kind, d.rid),
    guess: d => {
      const q = Gazeta.issue(state.people, Oi.today(), nick).riddle; if (!q || guess.ok) return;
      if (d.id === q.answer) { guess.ok = true; Som.play('surpresa'); discover('gazeta'); } else { guess.no.add(d.id); Som.play('toque'); }
      $('.gz-quiz').innerHTML = quizView(q); askPics(); (guess.ok ? $('.gz-word a') : $('.gz-picks button:not(:disabled)'))?.focus({ preventScroll: true });
    },
    postal: d => { Som.play('toque'); postalDialog(find(d.id)); },
    turma: () => { Som.play('toque'); turmaDialog(listGroup); },
    'sky-card': () => { Som.play('toque'); skyCard(); },
    'sky-roll': rollSky,
    'tape-back': () => { if (studio?.again) { studio.again(); $('.postal [data-act="sky-roll"]')?.focus({ preventScroll: true }); } },
    'tape-send': async () => {
      if (!studio?.file) return;
      try { await navigator.share({ files: [studio.file] }); tapeGone(true); } catch (e) { if (e.name !== 'AbortError') { console.warn(e); const err = $('.postal .err'); if (err) err.textContent = 'Não consegui abrir a lista de apps. Use "Guardar vídeo" e mande de lá.'; } }
    },
    'tape-save': async () => {
      if (!studio?.file) return;
      const { file } = studio;
      if (await deliver(file.name, file, file.type)) tapeGone(false);
    },
    'card-line': () => { if (!studio?.write) return; $('#card-text').value = studio.lines[++studio.at % studio.lines.length]; studio.write(); },
    'card-sky': d => { if (!studio?.stage) return; studio.hour = d.item; studio.stage.hour(d.item); pressSky(d.item); },
    'card-send': async () => {
      if (!studio?.stage) return;
      const { id } = studio;
      try { const file = await cardFile(); await navigator.share({ files: [file] }); cardGone(id, 'WhatsApp'); } catch (e) { if (e.name !== 'AbortError') { console.warn(e); const err = $('.postal .err'); if (err) err.textContent = 'Não consegui abrir a lista de apps. Use "Guardar imagem" e mande de lá.'; } }
    },
    'card-save': async () => {
      if (!studio?.stage) return;
      const { id, gone } = studio, file = await cardFile();
      if (await deliver(file.name, file, file.type)) cardGone(id, gone ? '' : 'WhatsApp');
    },
    close,
    undo: () => { if (!undoCopy) return; state = JSON.parse(undoCopy); undoCopy = null; if (undoAlbum) { album = undoAlbum; undoAlbum = null; saveAlbum(); } if (undoStar) { undoStar = false; saveStar({ ...fallen, home: false }); } talkedFrom.clear(); save(); toastEl.classList.remove('on'); render(); },
    samples: () => change(() => { state.people.push(...Oi.samples(Oi.today()).filter(p => !find(p.id))); }, null),
    'clear-samples': () => change(() => { state.people = state.people.filter(p => !p.sample); }, 'Exemplos apagados'),
    talked: async (d, el) => {
      const p = find(d.id), card = el.closest('.card');
      if (card.classList.contains('gone')) return;
      card.classList.add('gone');
      if (!calm()) await card.animate({ transform: ['none', 'scale(.94) translateY(-10px)'], opacity: [1, 0] }, { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      logTalk(p, { date: Oi.today(), via: '' }, d.rid, 'Conversa guardada');
    },
    'let-go': d => { const p = find(d.id); change(() => { p.reminders = p.reminders.filter(r => r.id !== d.rid); }, 'Mensagem dispensada'); },
    snooze: d => { const p = find(d.id); change(() => { p.snooze = Oi.addDays(Oi.today(), 1); }, `${Oi.firstName(p.name)} volta pra lista amanhã`, { act: 'snooze-week', id: p.id, item: '', label: 'Em 1 semana' }); },
    'snooze-week': d => { const p = find(d.id); if (p) change(() => { p.snooze = Oi.addDays(Oi.today(), 7); }, `${Oi.firstName(p.name)} volta pra lista em 1 semana`); },
    topic: d => { const moved = keepMine(), i = Number(d.item) + moved; if (i === draft.at) draft.lines[i]++; draft.at = i; writeDraft(); $(`.topic[data-item="${i}"]`, dialog).focus(); },
    another: () => { keepMine(); draft.lines[draft.at]++; writeDraft(); },
    copy: async () => {
      const el = $('#msg');
      try { await navigator.clipboard.writeText(el.value); } catch { el.select(); if (!document.execCommand('copy')) { toast('Não consegui copiar. O texto está selecionado pra você copiar.'); return; } }
      markPending();
    },
    whatsapp: async (d, el, e) => {
      syncLink();
      const c = draft.clip, href = el.href;
      if (!c) { markPending(); return; }
      if (!c.png) { download(c.file.name, c.file, c.file.type); markPending(); return; }
      // A cópia precisa da página em primeiro plano: primeiro copia, depois abre a conversa.
      e.preventDefault();
      const copied = await navigator.clipboard.write([new ClipboardItem({ 'image/png': c.png })]).then(() => true, () => false);
      if (!copied) download(c.file.name, c.file, c.file.type);
      const tab = window.open(href, '_blank');
      if (!tab) { c.png = null; draft.clip = null; toast('O navegador segurou a janela. O postal já está copiado: toque de novo em "Abrir no WhatsApp".'); return; }
      tab.opener = null; markPending();
    },
    'clip-next': () => { if (draft.clip) clipCard(draft.clip.turn + 1); },
    'clip-send': async () => {
      const text = $('#msg').value.trim();
      try {
        const going = navigator.share({ files: [draft.clip.file], text });
        navigator.clipboard?.writeText(text).catch(() => {});
        await going; markPending('');
      } catch (e) { if (e.name !== 'AbortError') { console.warn(e); clipOff(); $('#clip').checked = false; toast('Não consegui juntar o postal. A mensagem segue sozinha.'); } }
    },
    call: () => markPending('Ligação'),
    share: async () => { try { await navigator.share({ text: $('#msg').value.trim() }); markPending(''); } catch { /* desistiu */ } },
    sent: () => {
      const { id, rid, via = 'WhatsApp', wish, star, plot } = state.pending, p = find(id);
      state.pending = null;
      close();
      if ($('.sun')) { toTop = true; scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
      const mail = currentRoute() === 'correio';
      if (star) { saveStar({ date: Oi.today(), home: true }); rising = true; }
      if (plot) { saveAsked(id, plot); plotTurn = { id: null, at: 0 }; }
      logTalk(p, { date: Oi.today(), via, ...(wish && { wish }) }, rid, wish ? 'Vontade realizada!' : star ? 'A estrelinha voltou pro céu!' : mail ? 'Cartinha entregue' : 'Conversa guardada');
      if (mail) discover('carteiro');
    },
    'not-sent': () => { state.pending = null; save(); close(); },
    delete: d => { const p = find(d.id); close(); if (!p.sample) keepCopy('apagar'); change(() => { state.people = state.people.filter(q => q !== p); }, `${Oi.firstName(p.name)} saiu da lista`); },
    see: d => {
      stopFilm();
      const like = find(d.id).likes[Number(d.item)];
      toWorld();
      if (world && !world.see(like)) toast('Esse ainda não coube no planeta. Os 8 primeiros gostos ganham cantinho.');
    },
    ideas: d => { ideaPage.at++; $('.gifts').outerHTML = giftView(find(d.id), cross(find(d.id))); $('.idea.more')?.focus({ preventScroll: true }); },
    hunch: d => { change(() => quick.like(find(d.id), d.text), null); ($('.hunches .idea') || $('[data-form="like"] input')).focus({ preventScroll: true }); if ($('.world')) toWorld(); },
    plot: d => plotDialog(find(d.id)),
    town: d => townDialog(find(d.id)),
    'town-pick': d => { const box = $('#host-town') || $('[data-form="town"] input', dialog); box.value = d.text; if (box.id) hostTown(d.text); pressTown(d.text); },
    'town-more': () => { const host = $('#host-town') && $('.guide'), root = host || dialog; townTurn++; $('.chips', root).innerHTML = townIdeas(host ? call.p : find($('[data-town]', dialog).dataset.town)); $('[data-act="town-more"]', root).focus({ preventScroll: true }); },
    'town-off': d => baptize(d.id, ''),
    pace: d => change(() => { const p = find(d.id); p.every = Number(d.item); p.pace = Oi.today(); }, `Combinado novo: ${everyText(Number(d.item))}`),
    'pace-keep': d => change(() => { find(d.id).pace = Oi.today(); }, 'Combinado mantido'),
    'plot-pick': d => build(find(d.id), d.key, d.text),
    'plot-next': d => { plotTurn = { id: d.id, at: (plotTurn.id === d.id ? plotTurn.at : 0) + 1 }; $('.lots').outerHTML = plotView(find(d.id)); $('.lots [data-act="plot-next"]')?.focus({ preventScroll: true }); },
    idea: d => { change(() => quick.gift(find(d.id), d.text), 'Guardado nos presentes'); ($('.gifts .idea') || $('[data-form="gift"] input') || main).focus({ preventScroll: true }); },
    keep: () => keepDialog(),
    'keep-paste': async () => {
      const box = $('#keep-text'), text = Guarda.join({ text: await navigator.clipboard.readText().catch(() => '') });
      if (!box.isConnected) return;
      if (text) { box.value = [box.value.trim(), text].filter(Boolean).join(' ').slice(0, 1000); guessKeep(); } else toast('Não achei nada copiado. Se tiver, segure o dedo no campo e toque em Colar.');
      box.focus();
    },
    'bag-copy': async () => { toast(await copyText(Sacola.text(Sacola.of(state.people, Oi.today()).picked), document.body) ? 'Lista copiada' : 'Não consegui copiar daqui.'); },
    show: d => { stopFilm(); toWorld(); if (world?.show(d.key)) discover(d.key === 'visita' ? 'visita' : d.key.startsWith('bicho') ? 'cafune' : `canto:${d.key.split(':')[0]}`); },
    pet: d => petForm(find(d.id)),
    moon: d => moonForm(find(d.id), d.item),
    by: d => byForm(find(d.id)),
    'by-off': d => { const p = find(d.id); close(); change(() => Fios.by(p, null), 'Anotado'); },
    'moon-off': d => { const p = find(d.id), m = p.moons.find(q => q.id === d.item); close(); change(() => { p.moons = p.moons.filter(q => q !== m); if (!p.moons.length) delete p.moons; }, `${m.name} saiu de perto`); },
    'moon-grow': d => {
      const p = find(d.id), m = p.moons.find(q => q.id === d.item), was = JSON.stringify(state), q = Oi.cleanPerson({ name: m.name, birthday: m.birthday, every: 30, by: p.id, notes: m.what ? [{ text: m.what, date: Oi.today() }] : [] });
      // Já tem planeta com esse nome? Então é só ligar os dois.
      const twin = state.people.find(o => o !== p && plain(o.name) === plain(m.name)), leave = () => { p.moons = p.moons.filter(o => o !== m); if (!p.moons.length) delete p.moons; };
      close();
      if (twin) { change(() => { leave(); if (Fios.know(state.people).get(p.id).get(twin.id)?.kin) return; Fios.bind(p, twin, Fios.fromMoon(m.kind), state.people); }, `${m.name} já tinha planeta. Liguei os dois`); return; }
      leave(); state.people.push(q); Fios.bind(p, q, Fios.fromMoon(m.kind), state.people);
      if (!save()) { state = JSON.parse(was); return; }
      guide = { id: q.id, step: 0 }; arrived = q.id; Som.play('nasceu'); location.hash = `#/p/${q.id}`;
    },
    'pet-off': d => {
      const p = find(d.id), i = Number(d.item), name = p.pets[i].name, off = () => { p.pets.splice(i, 1); if (!p.pets.length) delete p.pets; };
      if (guide) { off(); save(); paintGuide('#g-title'); worldSoon(); } else { change(off, `${name} saiu do mundim`); $('.pets .btn')?.focus({ preventScroll: true }); }
    },
    'log-off': d => { close(); actions.remove({ ...d, list: 'talks' }); },
    remove: d => { const p = find(d.id); change(() => { if (d.list === 'likes') p.likes.splice(Number(d.item), 1); else p[d.list] = p[d.list].filter(q => q.id !== d.item); }, 'Apagado'); },
    ics: () => {
      const { text, count } = Oi.calendar(state.people, Oi.today());
      if (!count) { toast('Ainda não há nada com data marcada.'); return; }
      deliver('da-um-oi.ics', text, 'text/calendar');
      toast(`${plural(count, 'lembrete', 'lembretes')} no arquivo. Abra pra adicionar ao calendário.`);
    },
    again: () => location.reload(),
    export: async () => {
      const sent = await deliver(`da-um-oi-backup-${Oi.today()}.json`, JSON.stringify({ v: 1, people: state.people, mais: Cofre.pack(k => localStorage.getItem(k)) }, null, 2), 'application/json');
      if (sent) { noteCopy({ file: Oi.today() }); render(); toast('Cópia guardada. Deixe num lugar fácil de achar'); }
    },
    recall: d => { recalled = d.item; if (shownPerson()?.id === d.id && !place().more) render(); else location.hash = `#/p/${d.id}`; },
    land: d => { landing = d.item; },
    'memory-off': () => { pastOff = Oi.today(); try { localStorage.setItem(PAST_KEY, pastOff); } catch { /* sem espaço */ } render(); main.focus({ preventScroll: true }); },
    move: () => moveDialog(),
    have: () => haveDialog(),
    'move-later': () => { noteCopy({ later: Oi.today() }); render(); },
    'move-back': () => { noteCopy({ moved: false, later: Oi.today() }); render(); toast('Combinado, seu céu fica por aqui.'); },
    'move-done': () => { noteCopy({ moved: true }); close(); render(); },
    'move-copy': async (d, el) => { await actions.export(); if (copyInfo().file === Oi.today()) el.textContent = 'Baixar de novo'; },
    'copy-later': () => { noteCopy({ asked: Oi.today() }); render(); },
    copies: () => copiesDialog(),
    'copy-day': async d => {
      let people = null;
      try { people = Oi.readBackup(await Cofre.read(d.item)); } catch { toast('Não consegui abrir essa cópia.'); return; }
      bringBack(people, `Seu céu ${copyDay(Cofre.parse(d.item))}`);
    },
    'copy-join': () => { const people = Cofre.merge(real(), coming), n = people.length - real().length; close(); keepCopy('restaurar'); change(() => { state.people = people; }, n ? `${plural(n, 'pessoa voltou', 'pessoas voltaram')} pro seu céu` : 'Pronto, tudo junto'); },
    'copy-swap': () => { const people = coming; close(); keepCopy('restaurar'); change(() => { state.people = people; }, `${plural(people.length, 'pessoa', 'pessoas')} no céu, como estava`); },
    import: () => $('#file').click(),
    install: async () => { const e = installEvent; if (!e) return; installEvent = null; await e.prompt(); render(); },
    pick: async () => {
      try {
        const [c] = await navigator.contacts.select(['name', 'tel']);
        if (!c || !$('#f-name')) return;
        if (c.name?.[0]) $('#f-name').value = c.name[0].slice(0, 80);
        if (c.tel?.[0]) $('#f-phone').value = c.tel[0].slice(0, 30);
        $('#f-name').focus();
      } catch { toast('Não consegui abrir os contatos. Dá pra preencher à mão.'); }
    },
  };
  document.addEventListener('click', e => {
    if (e.target === dialog) { close(); return; }
    if (e.target.closest('.planet, .tabs a, a.item')) Som.play('toque');
    // Tocou no céu do ano: acende a estrela mais perto do dedo.
    const sky = e.target.closest?.('.year .galaxy');
    if (sky) { const b = sky.getBoundingClientRect(), d = yearData(), R = b.width / 2 - 4, x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; let best = null, near = 30; d.stars.forEach((s, i) => { const q = Ano.spot(s.day, d.days, s.turn), far = Math.hypot(q.x * R - x, q.y * R - y); if (far < near) { near = far; best = i; } }); if (best !== null) goStar(best); return; }
    const pull = e.target.closest?.('.fold > summary');
    if (pull) pullDrawer(pull.parentElement.dataset.fold, !pull.parentElement.open);
    const el = e.target.closest('[data-act]');
    if (el) actions[el.dataset.act]({ ...el.dataset }, el, e);
  });
  dialog.addEventListener('close', () => { endStudio(); world?.rest(false); nameHalf(); if (state.pending) { state.pending = null; save(); } });

  const badPhone = phone => { const n = Oi.phoneDigits(phone).length; return phone && (n < 10 || n > 15) ? 'Confira o número: faltou o DDD?' : ''; };
  const readBirthday = f => { const { error, birthday } = Quando.read(f.get('born'), Oi.today()); return error ? { error: [error, 'born'] } : { birthday }; };
  const forms = {
    plan: (f, id, item, by) => {
      const next = Regar.clean({ day: f.get('day'), time: f.get('time'), last: plan?.last });
      if (!next) return ['Escolha um horário.', 'time'];
      const d = new Date(), clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, url = isApple && installed() ? '' : `${location.href.split('#')[0].split('?')[0]}#/regar`;
      plan = next; savePlan(); close();
      if (by === 'google') window.open(Regar.google(plan, Oi.today(), clock, url), '_blank', 'noopener'); else deliver('mundim-regar.ics', Regar.calendar(plan, Oi.today(), clock, url), 'text/calendar');
      render(); toast(by === 'google' ? 'Falta só salvar no Google Agenda.' : 'Abra o arquivo pra pôr no calendário.');
    },
    mail: f => {
      const next = Correio.clean({ key: Correio.open(Oi.today())?.key, text: f.get('text') });
      if (!next) return ['Escreva sua mensagem primeiro.', 'text'];
      own = next; saveOwn(); render(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); toast(/\[\s*nome\s*\]/i.test(next.text) ? 'Pronto. Cada um recebe com o próprio nome.' : 'Pronto. Seu texto vai em todas.');
    },
    host: () => actions.step({ to: 1 }),
    'host-town': () => actions.step({ to: 1 }),
    arrived: f => { const code = Convite.spot(f.get('text')); if (!code || !Convite.given(code)) return ['Não achei um mundim aí. Cole o link inteiro que a pessoa mandou.', 'text']; close(); location.hash = `#/chegou/${code}`; },
    // Um nome basta: a pessoa já fica salva e o planeta nasce.
    born: f => {
      const name = f.get('name').trim(), phone = f.get('phone').trim();
      if (!name) return ['Escreva um nome, pode ser apelido.', 'name'];
      const p = Oi.cleanPerson({ name, phone: badPhone(phone) ? '' : phone, every: 30 });
      if (carried && !state.people.length) storeKeep(p, Guarda.kind(carried), carried);
      carried = '';
      close(); state.people.push(p);
      if (!save()) { state.people.pop(); return; }
      guide = { id: p.id, step: 0 }; arrived = p.id;
      document.activeElement?.blur(); toastEl.classList.remove('on');
      location.hash = `#/p/${p.id}`;
    },
    taste: (f, id) => {
      const p = find(id), list = f.get('text').split(',').map(s => s.trim()).filter(Boolean);
      for (const text of list) { const known = Gostos.ideas.find(t => plain(t) === plain(text)) || text; if (!p.likes.includes(known)) toggleTaste(p, known); }
      paintGuide(touch() ? null : '.guide [name="text"]');
    },
    pet: (f, id) => {
      const p = find(id), name = f.get('name').trim(), was = p.pets || [], next = Bichos.clean([...was, { kind: f.get('kind'), name, cor: f.get('cor') }]);
      if (!name) return ['Qual é o nome? Vale apelido.', 'name'];
      if (next.length === was.length) return [`${name} já mora aqui.`, 'name'];
      close();
      if (guide) { p.pets = next; save(); paintGuide('#g-title'); worldSoon(); } else { change(() => { p.pets = next; }, worldOff ? `${name} chegou!` : null); toWorld(); }
      Som.play('bicho');
    },
    by: (f, id) => {
      const p = find(id), q = find(f.get('who'));
      if (!q) return ['Toque em quem apresentou.', 'who'];
      close(); change(() => Fios.by(p, q, state.people), `${nick(q)} trouxe ${nick(p)} pro seu céu`); Som.play('nasceu');
    },
    moon: (f, id, item) => {
      const p = find(id), name = f.get('name').trim(), was = p.moons || [], { error, birthday } = readBirthday(f);
      if (!name) return ['Qual é o nome? Vale apelido.', 'name'];
      if (error) return error;
      if (was.some(m => m.id !== item && plain(m.name) === plain(name))) return [`${name} já está por aqui.`, 'name'];
      const it = { id: item || Oi.uid(), name, kind: f.get('kind'), what: f.get('what'), birthday }, next = Luas.clean(item ? was.map(m => (m.id === item ? it : m)) : [...was, it]);
      close(); change(() => { p.moons = next; }, item ? 'Salvo' : $('.world') && !worldOff ? null : `${name} agora gira em volta de ${Oi.firstName(p.name)}`); if (!item) { Som.play('nasceu'); toWorld(); }
    },
    bday: (f, id) => { const { error, birthday } = readBirthday(f); if (error) return error; if (birthday) actions.step({ to: 1 }); },
    'born-on': (f, id) => {
      const { error, birthday } = readBirthday(f);
      if (error) return error;
      if (!birthday) return ['Escreva o dia e o mês, tipo 12/3.', 'born'];
      const p = find(id), left = Oi.nextBirthday(birthday, Oi.today()).inDays;
      close(); change(() => { p.birthday = birthday; }, left ? `Anotado! Festa de ${Oi.firstName(p.name)} ${away(left)}` : `É hoje! Festa de ${Oi.firstName(p.name)}`, left ? inCal(`niver-${id}`) : null);
    },
    person: (f, id) => {
      const name = f.get('name').trim();
      if (!name) return ['Escreva o nome.', 'name'];
      const { error, birthday } = readBirthday(f);
      if (error) return error;
      const phone = f.get('phone').trim();
      if (badPhone(phone)) return [badPhone(phone), 'phone'];
      const data = { name, phone, every: Number(f.get('every')), birthday, group: f.get('group') || undefined, fuso: Fuso.clean(f.get('fuso')) || undefined };
      close();
      if (data.every !== find(id).every) data.pace = Oi.today();
      if (data.group !== find(id).group) data.loose = undefined;
      change(() => Object.assign(find(id), data), 'Salvo');
    },
    group: (f, old) => {
      const text = f.get('name').trim(), who = f.getAll('who'), met = !!f.get('met');
      if (!text) return ['Dê um nome pra turma.', 'name'];
      if (!who.length) return ['Escolha pelo menos uma pessoa.', 'name'];
      const name = Oi.groups(state.people).find(g => g !== old && plain(g) === plain(text)) || text;
      close(); listGroup = name; search = '';
      change(() => { for (const p of state.people) if (who.includes(p.id)) p.group = name; else if (old && p.group === old) { delete p.group; delete p.loose; } for (const p of state.people) if (p.group === name) { if (met) delete p.loose; else p.loose = true; } }, old ? 'Salvo' : `${name} já brilha no céu`);
    },
    log: (f, id, item) => {
      const now = Oi.today(), when = f.get('when'), date = when === 'x' ? f.get('date') : Oi.addDays(now, -Number(when));
      if (!Oi.isDate(date) || date > now) return ['Escolha uma data até hoje.', 'date'];
      const p = find(id), via = f.get('via') || '', note = f.get('note').trim(), later = note && Number(f.get('later')), key = Oi.uid();
      close();
      change(() => {
        if (item) { const t = p.talks.find(q => q.id === item); if (note && !t.note) sprouting = item; Object.assign(t, { date, via, note }); brim(p); }
        else addTalk(p, { date, via, note });
        if (later) p.reminders.push({ id: key, date: Oi.addDays(now, later), text: `Oi, ${Oi.firstName(p.name)}! Como ficou aquela história que você me contou?`, about: note, done: false });
      }, `${item ? 'Conversa atualizada' : 'Conversa guardada'}${later ? `. Lembro você ${until(later)}` : ''}`, later ? inCal(`msg-${key}`) : null);
    },
    gang: f => {
      const now = Oi.today(), when = f.get('when'), date = when === 'x' ? f.get('date') : Oi.addDays(now, -Number(when)), who = f.getAll('who').map(find).filter(Boolean);
      if (!who.length) return ['Toque em quem estava junto.', 'who'];
      if (!Oi.isDate(date) || date > now) return ['Escolha uma data até hoje.', 'date'];
      const talk = { date, via: f.get('via') || '', note: f.get('note').trim(), ...(who.length > 1 && { gang: Oi.uid() }) };
      close();
      if ($('.sun')) { toTop = true; scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
      change(() => { for (const p of who) addTalk(p, talk); Fios.met(who); }, who.length > 1 ? `Encontro guardado em ${who.length} mundinhos` : 'Conversa guardada');
    },
    back: f => {
      const now = Oi.today(), who = new Set(f.getAll('who')), all = backNow() || [], rest = Volta.spread(all.filter(p => !who.has(p.id)), now);
      visited(); toTop = true; scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
      change(() => { for (const p of all) if (who.has(p.id)) { p.snooze = null; addTalk(p, { date: now, via: '', note: '' }); } for (const r of rest) find(r.id).snooze = r.snooze; }, who.size ? `${plural(who.size, 'mundim floresceu', 'mundinhos floresceram')}` : 'Combinado. Um oi de cada vez');
    },
    keep: f => {
      const text = f.get('text').trim(), kind = f.get('kind'), p = find(f.get('who'));
      if (!text) return ['Escreva a ideia ou cole um link.', 'text'];
      const fits = Guarda.fit(text, kind);
      if (!fits) return [kind === 'like' ? 'Um link não vira gosto. Escreva do que a pessoa gosta, ou guarde como presente.' : 'Esse link é comprido demais. Escreva o que é.', 'text'];
      if (!p) return ['Escolha de quem é.', 'who'];
      if ((kind === 'gift' ? p.gifts : kind === 'note' ? p.notes : []).some(q => q.text === fits && !q.done)) return [`Isso já está guardado pra ${nick(p)}.`, 'text'];
      const stay = kind === 'gift' && currentRoute() === 'presentes';
      close();
      change(() => storeKeep(find(p.id), kind, text), { gift: `Guardado nos presentes de ${nick(p)}`, like: `Anotado: ${nick(p)} gosta disso`, note: `Guardado no mundim de ${nick(p)}` }[kind]);
      if (!stay) location.hash = `#/p/${p.id}`;
    },
    bring: f => {
      const ddd = (f.get('ddd') || '').replace(/\D/g, '').replace(/^0/, '');
      if (ddd && !/^[1-9][1-9]$/.test(ddd)) return ['DDD tem dois números, tipo 11.', 'ddd'];
      bring({ ddd, every: Number(f.get('every')), group: f.get('group') || undefined }); },
    town: (f, id) => { if (!Batismo.clean(f.get('text'))) return ['Escolha uma ideia ou invente um nome.', 'text']; baptize(id, f.get('text')); },
    plot: (f, id, key) => { const text = f.get('text').trim(); if (!Terreno.answer(Terreno.ASKS[0], text).length) return ['Conte em uma palavra, ou toque num palpite.', 'text']; build(find(id), key, text); },
    phone: (f, id) => {
      const phone = f.get('phone').trim(), wrong = badPhone(phone);
      if (!phone || wrong) return [wrong || 'Escreva o número.', 'phone'];
      find(id).phone = phone; save(); syncLink();
      $('.number').outerHTML = '<p class="soft">Número guardado.</p>';
    },
    meet: (f, id, item, by) => {
      const now = Oi.today(), when = f.get('when'), date = when === 'x' ? f.get('date') : Oi.addDays(now, Number(when)), p = find(id), mates = f.getAll('mate').map(find).filter(Boolean);
      if (!Oi.isDate(date) || date < now) return ['Escolha um dia de hoje em diante.', 'date'];
      close(); const roleId = Role.of(p, now) ? p.plan.id : Oi.uid();
      change(() => {
        const plan = Role.clean({ id: roleId, kind: f.get('kind'), what: f.get('what'), date, time: f.get('hour') === 'x' ? f.get('time') : f.get('hour'), made: now });
        // Quem saiu da lista sai do rolê, e quem entrou ganha o mesmo.
        for (const q of state.people) if (q.plan?.id === plan.id) delete q.plan;
        for (const q of [p, ...mates]) q.plan = { ...plan };
      }, `Rolê marcado pra ${Role.when({ date }, now)}`, by === 'call' || date === now ? null : inCal(`role-${roleId}`));
      if (by === 'call') messageDialog(find(id), 'meet');
    },
    schedule: (f, id) => {
      const when = f.get('when'), date = when === 'x' ? f.get('date') : Oi.addDays(Oi.today(), Number(when)), text = f.get('text').trim();
      if (!Oi.isDate(date) || date < Oi.today()) return ['Escolha hoje ou um dia futuro.', 'date'];
      if (!text) return ['Escreva a mensagem.', 'text'];
      close(); const key = Oi.uid();
      change(() => find(id).reminders.push({ id: key, date, text, done: false }), `Agendada pra ${dayMonth(date)}`, date > Oi.today() ? inCal(`msg-${key}`) : null);
    },
    capsule: (f, id) => {
      const now = Oi.today(), text = f.get('text').trim(), date = f.get('when') === 'x' ? f.get('date') : f.get('when');
      if (!text || Capsula.STARTERS.some(s => s[2].trim() === text)) return ['Escreva o recado antes de fechar.', 'text'];
      if (!Oi.isDate(date) || date <= now) return ['Escolha um dia lá na frente.', 'date'];
      close(); buried = { id, when: fullDate(date) }; const key = Oi.uid();
      change(() => { (find(id).capsules ||= []).push({ id: key, text, made: now, open: date }); }, `Cápsula fechada. Abre em ${fullDate(date)}`, inCal(`capsula-${key}`));
      if (!worldOff) toWorld();
    },
  };
  const quick = {
    like: (p, text) => { for (const l of text.split(',').map(s => s.trim()).filter(Boolean)) if (!p.likes.includes(l)) p.likes.push(l); },
    gift: (p, text) => p.gifts.push({ id: Oi.uid(), text, done: false }),
    note: (p, text) => p.notes.push({ id: Oi.uid(), text, date: Oi.today() }),
  };
  document.addEventListener('submit', e => {
    e.preventDefault();
    const el = e.target, { form, id } = el.dataset, f = new FormData(el);
    if (quick[form]) {
      const wrote = f.get('text').trim(), link = form === 'like' && !Guarda.fit(wrote, 'like') && Guarda.fit(wrote, 'gift'), text = link || Guarda.fit(wrote, form);
      if (wrote && !text) { toast('Esse link é comprido demais. Escreva o que é.'); return; }
      // Link colado nos gostos é quase sempre ideia de presente: vai pro lugar certo em vez de se perder.
      if (text) change(() => quick[link ? 'gift' : form](find(id), text), link ? `Guardado nos presentes de ${nick(find(id))}` : null);
      // No celular o teclado fecha e a página sobe pra ver o cantinho nascer.
      const born = text && form !== 'note' && $('.world');
      if (!touch() || !born) $(`[data-form="${form}"] input`).focus({ preventScroll: !!born });
      if (born) toWorld();
      return;
    }
    const error = forms[form](f, id, el.dataset.item, e.submitter?.value);
    if (error) {
      const note = $('.err', el.closest('.number') || el), at = el.elements[error[1]], one = at.focus ? at : at[0], box = one.closest('form > *');
      // O recado aparece colado no campo que precisa de ajuste, não lá no fim.
      if (el.contains(note) && box && box !== one && box !== note) { box.after(note); note.classList.add('near'); }
      note.textContent = error[0]; one.focus();
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'tour-msg') tour.run.message = e.target.value;
    if (e.target.id === 'tour-note') tour.run.note = e.target.value;
    if (e.target.id === 'msg') { syncLink(); if (draft.kind) saveHalves(Rascunho.keep(halves, draft.id, { text: e.target.value, given: draft.subjects[draft.at].key === 'meu' ? '' : draft.given, kind: draft.kind, now: Oi.today() })); }
    if (e.target.id === 'keep-text') guessKeep();
    if (e.target.id === 'card-text') studio?.write?.();
    if (e.target.id === 'card-names' && studio?.again) { studio.names = e.target.checked; studio.again(); }
    if (e.target.id === 'host-note' && call) { call.note = e.target.value; keepCall(); }
    if (e.target.id === 'host-town' && call) { hostTown(e.target.value); pressTown(Batismo.clean(e.target.value)); }
    if (e.target.id === 'host-name' && call) { const name = e.target.value.trim(); $('.guide .err').textContent = ''; if (name) { call.p.name = name; keepCall(); worldSoon(); } }
    if (e.target.id === 'f-name') { const seed = $('.seed b'); if (seed) seed.textContent = Oi.initials(e.target.value); }
    if (e.target.name === 'born') { const b = Quando.read(e.target.value, Oi.today()).birthday; e.target.nextElementSibling.textContent = heard(b); if (b) { const note = $('.err', e.target.form); if (note) note.textContent = ''; const go = e.target.closest('.guide') && $('.guide .next .btn:last-child'); if (go) { go.textContent = 'Continuar'; go.classList.remove('quiet'); } } }
    if (e.target.id === 'book-q') { book.q = e.target.value; paintBook(); }
    if (e.target.id === 'fio-q') { fio.q = e.target.value; $('.fio-rows').innerHTML = fioRows(); askPics(); }
    if (e.target.id === 'q') { search = e.target.value; $('#results').innerHTML = peopleList(); askPics(); }
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.closest('.closet')) { const p = shownPerson(); Som.play('toque'); dressUp(p, { ...p[kit().field], [el.name.slice(5)]: el.value }); return; }
    if (guide && el.closest('.guide')) {
      const p = find(guide.id);
      if (el.name === 'g-last') { guide.last = el.value; p.talks = el.value === '' ? [] : [{ id: Oi.uid(), date: Oi.addDays(Oi.today(), -Number(el.value)), via: el.value === '0' ? '' : 'data aproximada', note: '' }]; }
      else if (el.name === 'g-every') p.every = Number(el.value);
      else if (el.name === 'born') { const { error, birthday } = readBirthday(new FormData(el.form)), note = $('.err', el.form); if (note.textContent || !error) note.textContent = error?.[0] || ''; if (error) { $('.guide .next .btn:last-child').textContent = 'Continuar'; return; } p.birthday = birthday; }
      else return;
      save(); refreshGuide(); worldSoon();
      return;
    }
    if (el.dataset.gift) {
      const p = find(el.dataset.id), given = el.checked;
      change(() => { const g = p.gifts.find(q => q.id === el.dataset.gift); g.done = given; if (given) g.doneAt = Oi.today(); else delete g.doneAt; }, given ? `Presente dado! ${Oi.firstName(p.name)} amou` : null);
      if (given) { $('.gifts .more')?.setAttribute('open', ''); if (world?.host.isConnected) { toWorld(); world.thank(); } }
      $(`[data-gift="${el.dataset.gift}"]`)?.focus({ preventScroll: true });
    }
    // Trocou de bicho: a cor acompanha, até a pessoa escolher uma.
    if (el.closest('[data-form="pet"]')) { Som.play('toque'); if (el.name === 'cor') el.form.dataset.cor = 1; else if (el.name === 'kind' && !el.form.dataset.cor) $(`[name="cor"][value="${Bichos.of(el.value).cor}"]`, el.form).checked = true; return; }
    if (keeping && el.closest('[data-form="keep"]')) { if (el.name in keeping) keeping[el.name] = true; if (el.name === 'who') { Som.play('toque'); paintKeep(); } return; }
    if (el.name === 'who' && el.closest('[data-form="gang"]')) { Som.play('toque'); paintGang(); }
    if (el.name === 'who' && el.closest('[data-form="back"]')) { Som.play('toque'); const n = new FormData(el.form).getAll('who').length; $('.btn', el.form).textContent = n ? `Falei com ${plural(n, 'pessoa', 'pessoas')}` : 'Com ninguém ainda'; }
    if (el.dataset.book) { if (el.checked) book.on.add(el.dataset.book); else book.on.delete(el.dataset.book); paintBook(false); }
    if (el.id === 'vcf' && el.files[0]) {
      const list = Contatos.read(Contatos.decode(await el.files[0].arrayBuffer()));
      el.value = '';
      if (list.length) openBook(list); else toast('Não achei contatos nesse arquivo. Ele termina com .vcf?');
      return;
    }
    if (el.id === 'sound') actions.sound();
    if (el.id === 'seal') setSeal(el.checked);
    if (el.id === 'clip') { if (el.checked) clipCard(0); else clipOff(); }
    if (el.id === 'order') { byWait = !!el.value; $('#results').innerHTML = peopleList(); askPics(); }
    if (el.id === 'file' && el.files[0]) {
      try {
        const text = await el.files[0].text(), people = Oi.readBackup(text), fresh = !state.people.length && people.length;
        bringBack(people, 'Cópia do arquivo');
        // Céu novo: as figurinhas e o resto vêm junto, e a página recomeça já com tudo no lugar.
        if (fresh && find(people[0].id)) moveIn(text, people.length);
      } catch { toast('Esse arquivo não é uma cópia do Mundim. Nada mudou.'); }
      el.value = '';
    }
  });

  // Mudou em outra aba: recarrega sempre, pra esta aqui não gravar dados velhos por cima.
  addEventListener('storage', e => { if (e.key === VISIT_KEY) lastVisit = e.newValue; if (started && e.key === KEY) { load(); if (!dialog.open) render(); } });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (!dialog.open && $('.empty, .first') && !typing()) render(); });
  // Teclado aberto: a janela sobe junto em vez de ficar escondida atrás dele.
  const fitKeyboard = () => {
    const v = visualViewport;
    const root = document.documentElement.style;
    root.setProperty('--vh', `${v.height}px`);
    root.setProperty('--kb', `${Math.max(0, Math.round(innerHeight - v.height - v.offsetTop))}px`);
  };
  if (window.visualViewport) { visualViewport.addEventListener('resize', fitKeyboard); visualViewport.addEventListener('scroll', fitKeyboard); fitKeyboard(); }
  const typing = () => !!document.activeElement?.matches('input:not([type=checkbox], [type=radio]), textarea');
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; if (!dialog.open && !typing()) { lastPoints = new Map(); render(); } } });
  // Do céu pro planeta e de volta: um vira o outro.
  const travel = () => {
    close();
    if (!started && currentRoute() !== 'tutorial') { startApp(); return; }
    const from = lastRoute === null ? null : place(lastRoute).id, to = shownPerson()?.id || null;
    if (!document.startViewTransition || calm() || document.hidden || (to && to === from)) { render(); return; }
    const mark = id => { const el = $('.world .wait') || $('.world canvas') || (id && $(`.planet[href="#/p/${id}"] .face`)); if (el) el.style.viewTransitionName = 'mundo'; return el; };
    // Quem boiava no céu do outro cresce até virar o mundo da vez.
    const next = from && to && $(`.hood a[href="#/p/${to}"] .face`);
    let marked = next || (to || from ? mark(to) : null);
    if (next) next.style.viewTransitionName = 'mundo';
    const clear = () => { if (marked) marked.style.viewTransitionName = ''; marked = null; };
    const trip = document.startViewTransition(() => { clear(); render(); if (next || !to !== !from) marked = mark(from); });
    trip.finished.finally(clear);
    trip.ready.catch(() => {});
  };
  addEventListener('hashchange', travel);
  addEventListener('keydown', e => { if (tour && e.key === 'Escape' && !e.isComposing) $('.tour-exit')?.click(); });
  // Barra: vai direto pra busca, no computador.
  // Enter na busca do céu leva pra primeira pessoa da lista.
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fio-q' && fioFound()[0]) { e.preventDefault(); e.target.blur(); actions['fio-see']({ id: fioFound()[0].id }); } });
  addEventListener('keydown', e => { if (tour || e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || dialog.open || typing() || !state.people.length) return; e.preventDefault(); if ($('#q')) $('#q').focus(); else { seeking = true; if (currentRoute() === 'pessoas') { render(); $('#q')?.focus(); seeking = false; return; } location.hash = '#/pessoas'; } });
  addEventListener('keydown', e => {
    if (!dream || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
    dreamTools();
    if (e.key === 'Escape') dreamOut(); else if (e.key === 'ArrowRight' && e.target.tagName !== 'CANVAS') actions['dream-next'](); else if (e.key === ' ' && !e.target.closest('button, a, canvas')) { e.preventDefault(); actions['dream-pause'](); }
  });
  // No mapa dos fios, Esc termina de ligar, e depois apaga quem está aceso.
  addEventListener('keydown', e => { if (e.key === 'Escape' && !dialog.open && !typing() && currentRoute() === 'fios' && (fio.on || fio.fan)) { const tying = fio.link; actions[tying ? 'fio-done' : 'fio-off'](); if (tying) $('.fio-card .btn')?.focus({ preventScroll: true }); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !dialog.open && place().home) actions[place().decor ? 'dressed' : 'leave'](); });
  // O céu muda de cor com o dia, e depois da meia-noite as contas são de outro dia. Vale também pra quem volta ao app aberto desde ontem.
  const keepUp = () => { const sky = $('.sky'); if (!document.hidden && !dialog.open && !typing() && (seenDay !== Oi.today() || (sky && !('still' in sky.dataset) && sky.dataset.hour !== hour(sky.matches('.world') ? shownPerson() : null)))) render(); else paintClock(); };
  const paintClock = () => { const el = $('.far-off'), p = el && shownPerson(), now = Fuso.at(p); if (now) el.innerHTML = tick(now, Fuso.line(now)); };
  setInterval(keepUp, 60000);
  // Aba que dormiu não ouve o aviso das outras: ao acordar, confere se a lista mudou enquanto isso.
  const catchUp = () => { if (!started || document.hidden) return; let raw = null; try { raw = localStorage.getItem(KEY); } catch { /* segue com o que tem */ } if (raw && raw !== onDisk) { load(); if (!dialog.open && !typing()) render(); } };
  document.addEventListener('visibilitychange', () => { catchUp(); keepUp(); });
  addEventListener('pageshow', e => { if (e.persisted) catchUp(); });

  // Veio da lista de compartilhar do celular: o texto sai do endereço antes de qualquer coisa.
  const shared = Guarda.from(location.search);
  if (shared !== null) history.replaceState(null, '', location.pathname + location.hash);
  // O link de demonstração pode ser aberto até com uma conversa real pendente.
  // O céu deste navegador e a pergunta sobre o envio esperam a pessoa sair do tutorial.
  let started = false;
  const startApp = () => {
    started = true;
    load();
    try { const kept = localStorage.getItem(ALBUM_KEY); album = Album.clean(kept && JSON.parse(kept)); paste(!kept); } catch { paste(true); }
    render();
    setTimeout(keepCopy, 1500, 'dia');
    if (!state.people.length) Cofre.list().then(l => { hasCopies = !!l.length; if (hasCopies && !state.people.length && !dialog.open && !typing()) render(); }).catch(() => {});
    try { const n = Number(sessionStorage.getItem(MOVED_KEY)); sessionStorage.removeItem(MOVED_KEY); if (n) toast(`${plural(n, 'pessoa', 'pessoas')} de volta no seu céu`); } catch { /* segue sem o aviso */ }
    if (shared) keepDialog(shared); else if (state.pending) askSent();
  };
  if (currentRoute() === 'tutorial') render(); else startApp();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
