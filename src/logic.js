// Regras do app, sem nada de tela. Datas são sempre textos "AAAA-MM-DD" no horário local.
const Oi = (() => {
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const UPCOMING_DAYS = 14;
  // Na semana antes do aniversário a festa começa a ser montada no planeta.
  const PARTY_DAYS = 7;
  const BELATED_DAYS = 3;

  const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoOf(new Date());
  const toUTC = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const addDays = (iso, n) => new Date(toUTC(iso) + n * DAY).toISOString().slice(0, 10);
  const diffDays = (from, to) => Math.round((toUTC(to) - toUTC(from)) / DAY);
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(toUTC(s)).toISOString().slice(0, 10) === s;
  const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

  // Como a pessoa é chamada: "Bia Souza" vira Bia, mas "Seu Zé" e "Tia Lu" ficam inteiros.
  const TITLES = /^(seu|dona|d\.|dr\.?|dra\.?|sr\.?|sra\.?|ti[ao]|titi[ao]|v[óô]|vov[óô]|prof\.?|professora?|mestre|m[ãa]e|pai|madrinha|padrinho|madrasta|padrasto|prim[ao]|profa\.?|vizinh[ao]|irm[ãa]o?|sogr[ao]|cunhad[ao]|minha|meu)$/i;
  const firstName = name => {
    // Na agenda muita gente vira "🌸 Bia" ou "(Zé) obra": o enfeite não é o nome.
    const all = name.trim().split(/\s+/), lit = all.map(w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.]+$/gu, '')).filter(w => /[\p{L}\p{N}]/u.test(w)), words = lit.length ? lit : all;
    const full = words.findIndex(w => !/^\p{Lu}\.$/u.test(w));
    if (full > 0 && !TITLES.test(words[0])) return words.slice(0, full + 1).join(' ');
    if (!TITLES.test(words[0])) return words[0];
    return words.slice(0, /^d[aeo]s?$/i.test(words[1] || '') ? 3 : 2).join(' ');
  };
  // Dois com o mesmo nome: o segundo nome desempata ("Bia S."), e na falta dele o enfeite ("Bia 🌸").
  const shortName = name => {
    const first = firstName(name), inside = new Set(first.split(' ')), rest = name.trim().split(/\s+/).filter(w => !inside.has(w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.]+$/gu, '')));
    const word = rest.map(w => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean).at(-1);
    return word ? `${first} ${[...word][0].toUpperCase()}.` : rest.length ? `${first} ${rest.at(-1)}` : first;
  };
  // De A a Z pela primeira letra de verdade: "🌸 Bia" fica no B.
  const byName = (a, b) => { const key = p => p.name.replace(/^[^\p{L}\p{N}]+/u, '') || p.name; return key(a).localeCompare(key(b), 'pt-BR'); };
  const initials = name => {
    const all = name.trim().split(/\s+/).filter(Boolean), lit = all.map(w => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean), named = lit.length ? lit : all;
    // "Dra. Ana Beatriz" é AB: o título só entra quando sobra um nome só.
    const parts = named.length > 2 && /^(dra?|sra?|prof|profa)\.?$/i.test(named[0]) ? named.slice(1) : named;
    const pick = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
    return pick.map(p => [...p][0]).join('').toUpperCase();
  };

  // Quem nasceu em 29/02 comemora em 28/02 nos anos comuns.
  const birthdayIn = (b, year) => {
    const day = b.m === 2 && b.d === 29 && !isLeap(year) ? 28 : b.d;
    return `${year}-${pad(b.m)}-${pad(day)}`;
  };
  const nextBirthday = (b, now) => {
    if (!b) return null;
    const year = Number(now.slice(0, 4));
    let date = birthdayIn(b, year);
    if (date < now) date = birthdayIn(b, year + 1);
    return { date, inDays: diffDays(now, date), turning: b.y ? Number(date.slice(0, 4)) - b.y : null };
  };
  const lastBirthday = (b, now) => {
    if (!b) return null;
    const year = Number(now.slice(0, 4));
    let date = birthdayIn(b, year);
    if (date > now) date = birthdayIn(b, year - 1);
    return { date, daysAgo: diffDays(date, now) };
  };

  // Dias que faltam pra festa: 7 a 1 na semana antes, 0 no dia, null fora disso.
  const partyIn = (b, now) => { const next = nextBirthday(b, now); return next && next.inDays <= PARTY_DAYS ? next.inDays : null; };

  const lastTalk = p => p.talks.reduce((max, t) => (!max || t.date > max.date ? t : max), null);

  // ratio: 0 = falou hoje, 1 = chegou a hora combinada, 2 ou mais = sumiu.
  // every 0 é "sem pressa": guarda a pessoa e as datas dela, e a saudade nunca bate.
  const CALM = 0.3, paceOf = p => p.every || 365;
  const status = (p, now) => {
    const last = lastTalk(p);
    if (p.every === 0) { const days = last ? Math.max(0, diffDays(last.date, now)) : null; return { days, ratio: last ? Math.min(CALM, days / paceOf(p)) : CALM, due: false, level: 'ok' }; }
    if (!last) return { days: null, ratio: 1, due: true, level: 'due' };
    const days = Math.max(0, diffDays(last.date, now));
    const ratio = days / p.every;
    return { days, ratio, due: ratio >= 1, level: ratio >= 2 ? 'far' : ratio >= 1 ? 'due' : 'ok' };
  };

  // Recado que passou do dia faz duas semanas não fura mais a fila.
  const STALE = 14;
  const meets = () => (typeof Role === 'undefined' ? require('./role.js') : Role);
  const agenda = (people, now) => {
    const todayItems = [];
    const upcoming = [];
    for (const p of people) {
      const talkedSince = date => p.talks.some(t => t.date >= date);
      let covered = false;

      const next = nextBirthday(p.birthday, now);
      const prev = lastBirthday(p.birthday, now);
      if (next && next.inDays === 0) {
        if (!talkedSince(now)) { todayItems.push({ kind: 'birthday', person: p, date: now, turning: next.turning, order: 0 }); covered = true; }
      } else if (next && next.inDays <= UPCOMING_DAYS) {
        upcoming.push({ kind: 'birthday', person: p, date: next.date, inDays: next.inDays, turning: next.turning });
      }
      if (prev && prev.daysAgo >= 1 && prev.daysAgo <= BELATED_DAYS && !talkedSince(prev.date) && !(p.snooze && p.snooze > now)) {
        todayItems.push({ kind: 'belated', person: p, date: prev.date, daysAgo: prev.daysAgo, order: 1 });
        covered = true;
      }

      for (const r of p.reminders) {
        if (r.done) continue;
        const inDays = diffDays(now, r.date);
        if (inDays <= 0) { todayItems.push({ kind: 'reminder', person: p, reminder: r, date: r.date, order: inDays < -STALE ? 4 : 2, stale: inDays < -STALE }); covered = true; }
        else if (inDays <= UPCOMING_DAYS) upcoming.push({ kind: 'reminder', person: p, reminder: r, date: r.date, inDays });
      }
      // Rolê marcado: enquanto ele não chega, nada de cobrar saudade.
      const plan = p.plan && meets().of(p, now);
      if (plan) {
        covered = true;
        // Rolê da turma é um cartão só, com todo mundo junto.
        const same = [...todayItems, ...upcoming].find(it => it.kind === 'meet' && it.plan.id === plan.id);
        if (same) same.crew.push(p);
        else if (plan.days <= 0) todayItems.push({ kind: 'meet', person: p, crew: [p], plan, date: plan.date, order: 0.5 });
        else if (plan.days <= UPCOMING_DAYS) upcoming.push({ kind: 'meet', person: p, crew: [p], plan, date: plan.date, inDays: plan.days });
      }
      // Cápsula do tempo: chega o dia e ela espera ser aberta, sem prazo.
      for (const c of p.capsules || []) {
        if (c.opened) continue;
        const inDays = diffDays(now, c.open);
        if (inDays <= 0) { todayItems.push({ kind: 'capsule', person: p, capsule: c, date: c.open, order: 1.5 }); covered = true; }
        else if (inDays <= UPCOMING_DAYS) upcoming.push({ kind: 'capsule', person: p, capsule: c, date: c.open, inDays });
      }

      const s = status(p, now);
      if (s.due && !covered && !(p.snooze && p.snooze > now)) {
        todayItems.push({ kind: 'overdue', person: p, days: s.days, ratio: s.ratio, order: 3 });
      }
    }
    todayItems.sort((a, b) => a.order - b.order || (b.ratio || 0) - (a.ratio || 0) || a.person.name.localeCompare(b.person.name, 'pt-BR'));
    // Festa de lua não vira pedido de oi: só aparece no que vem por aí.
    for (const q of (typeof Luas === 'undefined' ? require('./luas.js') : Luas).parties(people, now)) if (q.inDays <= UPCOMING_DAYS) upcoming.push({ kind: 'moon', person: q.person, moon: q.moon, date: q.date, inDays: q.inDays });
    upcoming.sort((a, b) => a.inDays - b.inDays || a.person.name.localeCompare(b.person.name, 'pt-BR'));
    return { today: todayItems, upcoming };
  };

  // Quantas pessoas têm algo com dia marcado hoje. Saudade fica de fora de propósito: ela não vira número.
  const dated = (people, now) => new Set(agenda(people, now).today.filter(it => it.kind !== 'overdue').map(it => it.person)).size;

  // Que dia é hoje pra essa pessoa: aniversário, aniversário que passou sem conversa ou um dia comum.
  const occasion = (p, now) => {
    if (nextBirthday(p.birthday, now)?.inDays === 0) return 'birthday';
    const prev = lastBirthday(p.birthday, now);
    return prev && prev.daysAgo <= BELATED_DAYS && !p.talks.some(t => t.date >= prev.date) ? 'belated' : 'overdue';
  };

  // Os assuntos pra puxar conversa: cada um com figurinha, nome e algumas falas prontas. O primeiro é o mais indicado.
  // near: quem essa pessoa conhece e tem laço contado, [{ id, name, kin }]. Casal e família também são assunto.
  const subjects = (p, kind, now, near = []) => {
    const n = firstName(p.name), last = lastTalk(p), tastes = typeof Gostos === 'undefined' ? require('./gostos.js') : Gostos, feasts = typeof Festas === 'undefined' ? require('./festas.js') : Festas;
    const list = [], add = (key, icon, label, lines) => list.push({ key, icon, label, lines });
    if (kind === 'birthday') add('niver', '🎂', 'Parabéns', [
      `Feliz aniversário, ${n}! 🎉 Que seja um ano muito bom pra você. Bora comemorar?`,
      `${n}, parabéns! Muita saúde e muita coisa boa. Saudade de você!`,
      `Hoje é seu dia, ${n}! Parabéns! Já tem plano pra comemorar?`,
    ]);
    if (kind === 'belated') add('niver', '🎂', 'Parabéns atrasado', [
      `${n}, parabéns atrasado! 🎉 Demorei, mas não esqueci. Como foi seu dia?`,
      `Feliz aniversário com um tiquinho de atraso, ${n}! Me conta como foi.`,
    ]);
    const wish = feasts.wish(now, n);
    if (wish) add('festa', wish.icon, wish.name, wish.lines);
    // Gostos parecidos dividem o assunto. A cada conversa a fila anda, pra não sugerir sempre a mesma coisa.
    const seen = new Set(), likes = p.likes.filter(text => !/https?:\/\//i.test(text)).map(text => ({ text, ...tastes.of(text) })).filter(l => { const k = l.topics.length ? l.kind : l.text; return !seen.has(k) && seen.add(k); });
    const zoo = typeof Bichos === 'undefined' ? require('./bichos.js') : Bichos, moons = typeof Luas === 'undefined' ? require('./luas.js') : Luas;
    for (const q of moons.parties([p], now)) if (q.inDays === 0) add(`lua-festa-${q.moon.id}`, '🎂', `Festa de ${q.moon.name}`, moons.cheer(q.moon, n));
    const themes = [...likes.map(l => ({ key: `gosto-${l.text}`, icon: l.icon, label: l.text[0].toUpperCase() + l.text.slice(1), lines: [...l.topics.map(q => `Oi, ${n}! ${q}`), `Oi, ${n}! Vi uma coisa sobre ${l.text} e lembrei de você. Como você tá?`] })),
      ...(p.pets || []).map(b => ({ key: `bicho-${b.kind}-${b.name}`, icon: zoo.of(b.kind).icon, label: b.name, lines: zoo.lines(b, n) })),
      ...(p.moons || []).map(m => ({ key: `lua-${m.id}`, icon: moons.of(m.kind).icon, label: m.name, lines: moons.lines(m, n) }))];
    const turn = p.talks.length, start = themes.length ? turn % themes.length : 0, lap = themes.length ? Math.floor(turn / themes.length) : 0;
    for (const { key, icon, label, lines } of [...themes.slice(start), ...themes.slice(0, start)]) { const at = lap % lines.length; add(key, icon, label, [...lines.slice(at), ...lines.slice(0, at)]); }
    for (const q of near) { const kind = { casal: 'amor', familia: 'familia' }[q.kin]; if (kind) { const lines = moons.lines({ name: q.name, kind }, n), at = turn % lines.length; add(`laco-${q.id}`, moons.of(kind).icon, q.name, [...lines.slice(at), ...lines.slice(0, at)]); } }
    if (last?.note) add('papo', '💬', 'Último papo', [`Oi, ${n}! Fiquei pensando na nossa última conversa. Como ficou aquela história?`, `${n}, e aquilo que você me contou? Quero saber o resto!`]);
    add('oi', '👋', 'Só um oi', [
      `Oi, ${n}! Faz tempo que a gente não se fala. Como andam as coisas por aí?`,
      `${n}, bateu saudade! Bora marcar alguma coisa?`,
      `Oi, ${n}! Passando só pra saber de você. O que tem de novidade?`,
    ]);
    return list;
  };

  // Número brasileiro sem código do país ganha o 55. Com "+" fica como foi digitado.
  const phoneDigits = raw => {
    const text = (raw || '').trim();
    let digits = text.replace(/\D/g, '');
    if (!digits) return '';
    if (text.startsWith('+')) return digits.replace(/^550(?=\d{10,11}$)/, '55');
    if (digits.startsWith('00')) return digits.slice(2);
    // "0 15 11 9...": o 15 é a operadora, do tempo do interurbano.
    digits = digits.replace(/^0\d\d(?=\d{10,11}$)/, '').replace(/^0/, '');
    return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  };
  // Número pela metade daria erro: sem ele, o WhatsApp pergunta pra quem é.
  // O endereço curto (wa.me) estraga os emojis quando abre pelo navegador. Este é pra onde ele levaria, com o texto inteiro.
  const waLink = (phone, text) => { const digits = phoneDigits(phone), to = digits.length >= 10 && digits.length <= 15 ? digits : ''; return `https://api.whatsapp.com/send?${to ? `phone=${to}&` : ''}text=${encodeURIComponent(text)}`; };

  // Muita gente não cabe num céu só: ele vira um passeio em partes. A primeira tem a festa da semana, quem mais espera
  // e quem acabou de florescer, pra nunca abrir só com gente triste. As outras seguem em ordem alfabética, sempre no mesmo lugar.
  const pages = (people, now, w) => {
    const wide = w >= 700, part = wide ? 14 : 8, order = (a, b) => byName(a.p, b.p) || (a.p.id < b.p.id ? -1 : 1);
    if (people.length <= (wide ? 16 : 10)) return people.length ? [people] : [];
    const all = people.map(p => ({ p, ratio: status(p, now).ratio, party: partyIn(p.birthday, now) })).sort((a, b) => b.ratio - a.ratio || order(a, b)), first = new Set();
    const take = (list, upTo) => { for (const q of list) if (first.size < upTo) first.add(q); };
    take(all.filter(q => q.party !== null).sort((a, b) => a.party - b.party || order(a, b)), 2);
    take(all.filter(q => q.ratio >= 1), Math.max(first.size, part / 2));
    take([...all].reverse(), part);
    const rest = all.filter(q => !first.has(q)).sort(order), count = Math.ceil(rest.length / part);
    return [[...first], ...Array.from({ length: count }, (_, i) => rest.slice(Math.round(i * rest.length / count), Math.round((i + 1) * rest.length / count)))].map(list => list.map(q => q.p));
  };

  // O céu: você é o sol lá embaixo. Quem está sem conversa vai subindo, longe da luz.
  // Devolve o tamanho dos planetas, a altura do céu e onde cada um fica, sem ninguém em cima de ninguém.
  // crowd: quanta gente tem a parte mais cheia, pra todas ficarem com a mesma altura e o mesmo tamanho.
  const sky = (people, now, w, { crowd = people.length, top = w >= 860 ? 92 : 70, bottom = 78 } = {}) => {
    const wide = w >= 700, shown = people.map(p => ({ p, s: status(p, now) })).sort((a, b) => (a.p.id < b.p.id ? -1 : 1));
    const n = shown.length, step = crowd <= 3 ? 0 : crowd <= 6 ? 1 : 2;
    const size = (wide ? [132, 116, 100] : w < 350 ? [96, 76, 62] : [108, 88, 70])[step];
    const cw = size + 4, ch = size + 32;
    const h = Math.round(Math.max(wide ? 430 : 412, Math.min(wide ? 520 : 600, top + bottom + crowd * cw * ch * 1.75 / w)));
    const sun = { x: w / 2, y: h - 82, r: wide ? 52 : 44 };
    const lo = { x: cw / 2 + 6, y: top + size / 2 }, hi = { x: w - cw / 2 - 6, y: h - bottom - size / 2 - 4 };
    const keep = sun.r + size / 2 + 6;
    // Altura: quase tudo vem do tempo sem conversa, e um pouco da ordem na fila, pra usar o céu inteiro.
    const line = [...shown].sort((a, b) => a.s.ratio - b.s.ratio);
    // Dois ou três amigos: um de cada lado, pra o céu não pender.
    const pts = shown.map(({ p, s }, i) => {
      const lift = Math.min(s.ratio, 2) / 2, high = n > 3 ? lift * 0.6 + line.findIndex(q => q.s.ratio === s.ratio) / (n - 1) * 0.4 : lift;
      const side = crowd === 2 ? [0.14, 0.86][i] : crowd === 3 ? [0.5, 0.08, 0.92][i] : (0.5 + i * 0.618034) % 1;
      const x = n === 1 ? w / 2 : lo.x + (hi.x - lo.x) * side, y = hi.y + (lo.y - hi.y) * high;
      return { id: p.id, person: p, level: s.level, days: s.days, ratio: s.ratio, x, y, x0: x, y0: y };
    });
    for (let k = 0; k < 500; k++) {
      const pull = k < 380 ? 0.04 : 0;
      for (const q of pts) { q.x += (q.x0 - q.x) * pull * 0.4; q.y += (q.y0 - q.y) * pull; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = pts[i], b = pts[j], dx = (b.x - a.x) / cw || 0.01, dy = (b.y - a.y) / ch || 0.01, dist = Math.hypot(dx, dy);
        if (dist >= 1) continue;
        const push = (1.004 - dist) / 2 / dist;
        a.x -= dx * push * cw; a.y -= dy * push * ch; b.x += dx * push * cw; b.y += dy * push * ch;
      }
      for (const q of pts) {
        const dx = q.x - sun.x || 0.01, dy = q.y + 16 - sun.y, dist = Math.hypot(dx, dy);
        if (dist < keep) { q.x = sun.x + dx * keep / dist; q.y = sun.y - 16 + dy * keep / dist; }
        q.x = Math.max(lo.x, Math.min(hi.x, q.x)); q.y = Math.max(lo.y, Math.min(hi.y, q.y));
      }
    }
    return { points: pts, size, h, sun };
  };
  // De que lado do planeta fica a plaquinha ("oi?", "recado"): na direita, a não ser que ali ela encoste no nome de um vizinho.
  const tagSide = (q, points, size, text, name = p => p.name) => {
    const w = text.length * 7.4 + 18, top = q.y - size / 2 - 2, spans = { right: q.x + size / 2 + 4 - w, left: q.x - size / 2 - 4 };
    // Quanto a plaquinha tapa, em pontinhos da tela: troca só quando do outro lado tapa bem menos.
    const hides = side => points.reduce((sum, o) => { const half = name(o.person).length * 4 + 9, x = spans[side], y = o.y + size / 2 + 2; return o === q ? sum : sum + Math.max(0, Math.min(x + w, o.x + half) - Math.max(x, o.x - half)) * Math.max(0, Math.min(top + 22, y + 21) - Math.max(top, y)); }, 0);
    return hides('left') < hides('right') / 2 ? 'left' : 'right';
  };
  // Constelação: liga os planetas do mesmo grupo pelo caminho mais curto, sem fechar volta.
  const links = points => {
    const [start, ...left] = points, lit = start ? [start] : [], out = [];
    while (left.length) {
      let best = null;
      for (const a of lit) for (const b of left) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!best || d < best.d) best = { a, b, d }; }
      out.push([best.a, best.b]); lit.push(best.b); left.splice(left.indexOf(best.b), 1);
    }
    return out;
  };
  const groups = people => [...new Set(people.map(p => p.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  // A roda do ano: hoje fica no alto e o ano gira no sentido do relógio. Cada amigo mora no dia do aniversário.
  // Quem faz perto um do outro desce pra uma volta de dentro, sem ninguém em cima de ninguém. Quem só caberia longe do próprio dia fica na lista.
  const wheel = (people, now, w, { max = w >= 700 ? 18 : 9 } = {}) => {
    const all = people.filter(p => p.birthday).map(p => ({ id: p.id, person: p, ...nextBirthday(p.birthday, now) })).sort((a, b) => a.inDays - b.inDays || (a.id < b.id ? -1 : 1));
    // Com pouca gente todo mundo aparece, nem que precise andar mais pro lado.
    const n = Math.min(all.length, max), reach = all.length <= 6 ? 170 : 34, side = Math.min(w - 12, w >= 860 ? 450 : 430), c = side / 2, small = w < 350;
    const hub = small ? 50 : 60, rim = c - 14, track = rim - 16, turn = Math.PI * 2, angle = days => days / 365.25 * turn;
    const at = (a, r) => ({ x: c + Math.sin(a) * r, y: c - Math.cos(a) * r });
    const place = size => {
      const first = track - size / 2, last = hub + size / 2 + 4, steps = Math.max(1, Math.round((first - last) / (size * 0.4))), points = [];
      for (const q of all) {
        if (points.length === max) break;
        let best = null;
        for (let level = 0; level <= steps; level++) {
          const r = first - (first - last) * level / steps;
          for (let k = 0; k < reach; k++) {
            const shift = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.03, cost = Math.abs(shift) * r + (first - r) * 0.55, a = angle(q.inDays) + shift;
            if ((best && cost >= best.cost) || a < -0.001 || a > turn - 0.06) continue;
            const p = at(a, r);
            if (p.y + size / 2 + 13 > side || points.some(o => Math.hypot((o.x - p.x) / (size + 5), (o.y - p.y) / (size + 14)) < 1)) continue;
            best = { cost, a, ...p };
          }
        }
        if (best) points.push({ ...q, x: best.x, y: best.y, a: best.a });
      }
      return points;
    };
    let size = (n <= 5 ? 58 : n <= 9 ? 50 : 42) - (small ? 8 : 0), points = place(size);
    for (let s = size - 4; points.length < n && s > (reach > 34 ? 25 : 33); s -= 4) { const more = place(s); if (more.length > points.length) { points = more; size = s; } }
    const feasts = (typeof Festas === 'undefined' ? require('./festas.js') : Festas).next(now).map(f => ({ ...f, ...at(angle(f.inDays), rim) })).filter(f => f.inDays > 9 && f.inDays < 356);
    const year = Number(now.slice(0, 4)), months = MONTHS.map((name, m) => {
      const days = (diffDays(now, `${year}-${pad(m + 1)}-15`) + 365) % 365;
      return { label: name.slice(0, 3), days, ...at(angle(days), rim) };
    }).filter(m => m.days > 11 && m.days < 354 && !feasts.some(f => Math.abs(f.inDays - m.days) < 9))
      // O nome de alguém vale mais que o nome do mês: os dois no mesmo lugar, fica o da pessoa.
      .filter(m => !points.some(p => Math.abs(p.x - m.x) < 13 + firstName(p.person.name).length * 3.8 && Math.abs(p.y + size / 2 + 6 - m.y) < 14));
    return { points, hidden: all.length - points.length, next: all.filter(p => p.inDays === all[0].inDays), side, size, hub, track, feasts, months, angle, sun: at(0, rim) };
  };

  // Arquivo de calendário: o celular avisa mesmo com o app fechado.
  const icsText = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const fold = line => {
    const enc = new TextEncoder();
    const out = [];
    let cur = '', bytes = 0;
    for (const ch of line) {
      const size = enc.encode(ch).length;
      if (bytes + size > 74) { out.push(cur); cur = ' '; bytes = 1; }
      cur += ch; bytes += size;
    }
    out.push(cur);
    return out.join('\r\n');
  };
  // only: o código de um lembrete só, pra levar ele sozinho.
  const calendar = (people, now, only = '') => {
    const stamp = `${now.replace(/-/g, '')}T000000Z`;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mundim//PT', 'CALSCALE:GREGORIAN'];
    const events = [];
    const event = (uid, date, title, note, rule, early, time) => {
      if (only && uid !== only) return;
      events.push({ uid, date, title, note: note || '', rule: rule || '', time: time || '' });
      const d = date.replace(/-/g, ''), late = time && Number(time.slice(0, 2)) + 2, hhmm = time && time.slice(3);
      lines.push('BEGIN:VEVENT', `UID:${uid}@da-um-oi`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${time ? time.replace(':', '') : '0900'}00`, `DTEND:${time ? `${late > 23 ? addDays(date, 1).replace(/-/g, '') : d}T${String(late % 24).padStart(2, '0')}${hhmm}` : `${d}T0915`}00`,
        `SUMMARY:${icsText(title)}`);
      if (note) lines.push(`DESCRIPTION:${icsText(note)}`);
      if (rule) lines.push(rule);
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, `TRIGGER:${time ? '-PT2H' : 'PT0M'}`, 'END:VALARM');
      // Aviso extra uma semana antes, pra dar tempo de achar o presente.
      if (early) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(early)}`, 'TRIGGER:-P7D', 'END:VALARM');
      lines.push('END:VEVENT');
    };
    for (const p of people) {
      if (p.birthday) {
        const gifts = p.gifts.filter(g => !g.done).map(g => g.text).join(', ');
        const leap = p.birthday.m === 2 && p.birthday.d === 29;
        event(`niver-${p.id}`, leap ? birthdayIn({ m: 2, d: 28 }, Number(nextBirthday(p.birthday, now).date.slice(0, 4))) : nextBirthday(p.birthday, now).date,
          `Aniversário de ${p.name}`, gifts && `Ideias de presente: ${gifts}`,
          leap ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY', `Falta uma semana pro aniversário de ${p.name}`);
      }
      for (const m of p.moons || []) if (m.birthday) { event(`lua-${m.id}`, nextBirthday(m.birthday, now).date, `Aniversário de ${m.name}`, `Da vida de ${p.name}.`, m.birthday.m === 2 && m.birthday.d === 29 ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY'); }
      for (const r of p.reminders) if (!r.done && r.date >= now) { event(`msg-${r.id}`, r.date, `Mandar mensagem pra ${p.name}`, r.about ? `${r.text}\nSobre: ${r.about}` : r.text); }
      if (p.plan && p.plan.date >= now && people.find(q => q.plan && q.plan.id === p.plan.id) === p) { event(`role-${p.plan.id}`, p.plan.date, `${meets().name(p.plan)} com ${[p, ...meets().mates(p, people)].map(q => q.name).join(', ').replace(/, ([^,]*)$/, ' e $1')}`, 'Marcado no Mundim.', '', '', p.plan.time); }
      // O calendário avisa que é dia de abrir, mas não conta o que tem dentro.
      for (const c of p.capsules || []) if (!c.opened && c.open >= now) { event(`capsula-${c.id}`, c.open, `Abrir a cápsula do tempo de ${p.name}`, 'Ela está no Mundim, esperando por você.'); }
    }
    lines.push('END:VCALENDAR');
    return { text: lines.map(fold).join('\r\n') + '\r\n', count: events.length, events };
  };
  // O mesmo lembrete, já preenchido no Google Agenda.
  const googleLink = e => {
    const d = e.date.replace(/-/g, ''), late = e.time && Number(e.time.slice(0, 2)) + 2;
    const from = `${d}T${e.time ? e.time.replace(':', '') : '0900'}00`, to = e.time ? `${late > 23 ? addDays(e.date, 1).replace(/-/g, '') : d}T${String(late % 24).padStart(2, '0')}${e.time.slice(3)}00` : `${d}T091500`;
    return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${from}/${to}`, ...(e.note && { details: e.note.slice(0, 1000) }), ...(e.rule && { recur: e.rule }) })}`;
  };

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  // Aceita só o formato conhecido, para um backup estragado não quebrar o app.
  const cleanPerson = raw => {
    const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
    const id = v => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid());
    if (!raw || typeof raw !== 'object' || !str(raw.name)) return null;
    const b = raw.birthday;
    const okB = b && Number.isInteger(b.d) && Number.isInteger(b.m) && b.m >= 1 && b.m <= 12 && b.d >= 1 && b.d <= new Date(2024, b.m, 0).getDate();
    const every = Number(raw.every), looks = typeof Visual === 'undefined' ? require('./visual.js') : Visual, look = looks.clean(raw.look), casa = looks.cleanHome(raw.casa);
    const pets = (typeof Bichos === 'undefined' ? require('./bichos.js') : Bichos).clean(raw.pets), capsules = list(raw.capsules).map(c => ({ id: id(c.id), text: str(c.text, 1000), made: c.made, open: c.open, ...(isDate(c.opened) && { opened: c.opened }) })).filter(c => c.text && isDate(c.made) && isDate(c.open));
    const world = (typeof Batismo === 'undefined' ? require('./batismo.js') : Batismo).clean(raw.world);
    const plan = raw.plan ? meets().clean(raw.plan) : null;
    const knots = typeof Fios === 'undefined' ? require('./fios.js') : Fios, ties = knots.clean(raw.ties), apart = knots.clean(raw.apart), kin = knots.kinClean(raw.kin);
    const moons = (typeof Luas === 'undefined' ? require('./luas.js') : Luas).clean(raw.moons);
    const fuso = (typeof Fuso === 'undefined' ? require('./fuso.js') : Fuso).clean(raw.fuso);
    return {
      id: id(raw.id), name: str(raw.name, 80), phone: str(raw.phone, 30),
      birthday: okB ? { d: b.d, m: b.m, y: Number.isInteger(b.y) && b.y > 1900 && b.y < 2200 ? b.y : null } : null,
      every: raw.every === 0 ? 0 : every >= 1 && every <= 730 ? Math.round(every) : 30,
      likes: (Array.isArray(raw.likes) ? raw.likes : []).map(l => str(l, 80)).filter(Boolean),
      gifts: list(raw.gifts).map(g => ({ id: id(g.id), text: str(g.text, 700), done: !!g.done, ...(g.done && isDate(g.doneAt) && { doneAt: g.doneAt }) })).filter(g => g.text),
      notes: list(raw.notes).map(n => ({ id: id(n.id), text: str(n.text, 1000), date: n.date })).filter(n => n.text && isDate(n.date)),
      talks: list(raw.talks).map(t => ({ id: id(t.id), date: t.date, via: str(t.via, 30), note: str(t.note), ...(str(t.wish, 90) && { wish: str(t.wish, 90) }), ...(typeof t.gang === 'string' && /^[\w-]{1,40}$/.test(t.gang) && { gang: t.gang }) })).filter(t => isDate(t.date)),
      reminders: list(raw.reminders).map(r => ({ id: id(r.id), date: r.date, text: str(r.text, 1000), done: !!r.done, ...(str(r.about) && { about: str(r.about) }) })).filter(r => r.text && isDate(r.date)),
      snooze: isDate(raw.snooze) ? raw.snooze : null,
      ...(isDate(raw.pace) && { pace: raw.pace }),
      ...(str(raw.group, 24) && { group: str(raw.group, 24) }),
      ...(raw.loose === true && { loose: true }),
      ...(typeof raw.by === 'string' && /^[\w-]{1,40}$/.test(raw.by) && raw.by !== raw.id && { by: raw.by }),
      ...(ties.length && { ties }),
      ...(apart.length && { apart }),
      ...(Object.keys(kin).length && { kin }),
      ...(look && { look }),
      ...(casa && { casa }),
      ...(pets.length && { pets }),
      ...(moons.length && { moons }),
      ...(plan && { plan }),
      ...(fuso && { fuso }),
      ...(world && { world }),
      ...(capsules.length && { capsules }),
      sample: !!raw.sample,
    };
  };
  const readBackup = text => {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.people)) throw new Error('formato');
    const seen = new Set();
    return data.people.map(cleanPerson).filter(Boolean).map(p => {
      if (seen.has(p.id)) p.id = uid();
      seen.add(p.id);
      return p;
    });
  };

  const samples = now => {
    const inDays = (n, y) => { const d = addDays(now, n); return { d: Number(d.slice(8)), m: Number(d.slice(5, 7)), y }; };
    const ago = (n, via, note = '') => ({ id: uid(), date: addDays(now, -n), via, note });
    // Conversas mais antigas, pra cada exemplo mostrar uma fase da amizade.
    const past = (from, step, n, ...notes) => Array.from({ length: n }, (_, i) => ago(from + step * i, i % 3 ? 'WhatsApp' : 'Pessoalmente', notes[i] || '')).reverse();
    const year = Number(now.slice(0, 4));
    return [
      { id: 'ex-1', name: 'Marina Prado', group: 'Faculdade', every: 14, birthday: inDays(0, year - 31), likes: ['cerâmica', 'café coado'], look: { cabelo: 'coque' }, moons: [{ id: 'lua-1', name: 'Duda', kind: 'amor' }], gifts: [{ text: 'Caneca feita à mão' }],
        talks: [...past(24, 13, 10, 'Testamos uma receita de pão de queijo', '', 'Me mostrou o ateliê novo'), ago(9, 'WhatsApp', 'Começou aula de cerâmica')], notes: [{ text: 'Alergia a amendoim', date: addDays(now, -60) }] },
      { id: 'ex-2', name: 'Téo Nakamura', group: 'Faculdade', every: 30, birthday: inDays(9, null), likes: ['jogos de tabuleiro'], look: { cabelo: 'franja', tinta: 'preto', rosto: 'oculos' }, pets: [{ kind: 'gato', name: 'Peão', cor: 'cinza' }], moons: [{ id: 'lua-2', name: 'Ivo', kind: 'cria', what: 'ama dinossauro', birthday: inDays(5, year - 4) }, { id: 'lua-3', name: 'Lia', kind: 'amor' }], gifts: [{ text: 'Expansão do Catan' }, { text: 'Meias divertidas', done: true }],
        talks: [...past(70, 28, 3, 'Perdi feio no Catan'), ago(41, 'Pessoalmente', 'Noite de jogos na casa dele')] },
      { id: 'ex-3', name: 'Bia Falcão', group: 'Faculdade', fuso: 'lisboa', every: 30, birthday: inDays(120, year - 28), likes: ['trilhas', 'filmes de terror'], look: { cabelo: 'cacheado', tinta: 'ruivo', rosto: 'sardas', roupa: 'jardineira' }, moons: [{ id: 'lua-4', name: 'Dona Célia', kind: 'familia', what: 'avó, faz bolo de fubá' }],
        talks: [ago(365, 'Pessoalmente', 'Primeira trilha, com direito a se perder'), ...past(40, 26, 6, 'Trilha com chuva e bolo', 'Adotou uma samambaia'), ago(12, 'Ligação', 'Prova da pós chegando')], reminders: [{ text: 'Bia, boa sorte na prova hoje! Vai dar tudo certo 💪', date: now }] },
      { id: 'ex-4', name: 'Caio Mendes', group: 'Bairro', every: 60, birthday: inDays(-70, null), likes: ['vinil', 'samba'], look: { cabelo: 'black', tinta: 'preto', barba: 'cheia', roupa: 'listrada' }, pets: [{ kind: 'passarinho', name: 'Cartola' }], talks: [...past(190, 110, 2, 'Roda de samba no aniversário dele'), ago(135, 'WhatsApp')] },
      { id: 'ex-5', name: 'Rafa Lins', by: 'ex-2', every: 7, birthday: inDays(33, year - 30), likes: ['corrida'], look: { cabelo: 'moicano', tinta: 'azul' }, pets: [{ kind: 'cachorro', name: 'Foguete' }], talks: [...past(7, 6, 31, 'Bateu o recorde dos 10 km', '', 'Café depois da corrida'), ago(1, 'WhatsApp', 'Combinamos de correr domingo')], plan: { kind: 'treino', what: 'Corrida no parque', date: addDays(now, 7 - new Date(...now.split('-').map((n, i) => n - (i === 1))).getDay()), time: '08:00', made: now } },
      { id: 'ex-6', name: 'Jô Siqueira', kin: { 'ex-3': 'familia' }, group: 'Bairro', every: 90, birthday: inDays(200, null), likes: ['plantas', 'café'], look: { cabelo: 'curto', tinta: 'grisalho', rosto: 'quadrados', cabeca: 'palha' }, talks: [ago(30, 'Pessoalmente')],
        reminders: [{ text: 'Oi, Jô! Como foi a mudança pra casa nova?', date: addDays(now, 5) }] },
    ].map(p => cleanPerson({ ...p, sample: true }));
  };

  return { MONTHS, PARTY_DAYS, today, addDays, diffDays, isDate, firstName, shortName, byName, initials, nextBirthday, lastBirthday, partyIn, lastTalk, paceOf, status, agenda, dated, occasion, subjects,
    phoneDigits, waLink, pages, sky, tagSide, links, groups, wheel, calendar, googleLink, icsText, icsFold: fold, cleanPerson, readBackup, samples, uid };
})();
if (typeof module !== 'undefined') module.exports = Oi;
