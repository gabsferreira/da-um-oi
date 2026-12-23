// Regras do app, sem nada de tela. Datas são sempre textos "AAAA-MM-DD" no horário local.
const Oi = (() => {
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const UPCOMING_DAYS = 14;
  const BELATED_DAYS = 3;

  const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoOf(new Date());
  const toUTC = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const addDays = (iso, n) => new Date(toUTC(iso) + n * DAY).toISOString().slice(0, 10);
  const diffDays = (from, to) => Math.round((toUTC(to) - toUTC(from)) / DAY);
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(toUTC(s)).toISOString().slice(0, 10) === s;
  const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

  const firstName = name => name.trim().split(/\s+/)[0] || '';
  const initials = name => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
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

  const lastTalk = p => p.talks.reduce((max, t) => (!max || t.date > max.date ? t : max), null);

  // ratio: 0 = falou hoje, 1 = chegou a hora combinada, 2 ou mais = sumiu.
  const status = (p, now) => {
    const last = lastTalk(p);
    if (!last) return { days: null, ratio: 1, due: true, level: 'due' };
    const days = Math.max(0, diffDays(last.date, now));
    const ratio = days / p.every;
    return { days, ratio, due: ratio >= 1, level: ratio >= 2 ? 'far' : ratio >= 1 ? 'due' : 'ok' };
  };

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
        if (inDays <= 0) { todayItems.push({ kind: 'reminder', person: p, reminder: r, date: r.date, order: 2 }); covered = true; }
        else if (inDays <= UPCOMING_DAYS) upcoming.push({ kind: 'reminder', person: p, reminder: r, date: r.date, inDays });
      }

      const s = status(p, now);
      if (s.due && !covered && !(p.snooze && p.snooze > now)) {
        todayItems.push({ kind: 'overdue', person: p, days: s.days, ratio: s.ratio, order: 3 });
      }
    }
    todayItems.sort((a, b) => a.order - b.order || (b.ratio || 0) - (a.ratio || 0) || a.person.name.localeCompare(b.person.name, 'pt-BR'));
    upcoming.sort((a, b) => a.inDays - b.inDays || a.person.name.localeCompare(b.person.name, 'pt-BR'));
    return { today: todayItems, upcoming };
  };

  const suggestions = (p, kind) => {
    const n = firstName(p.name);
    if (kind === 'birthday') return [
      `Feliz aniversário, ${n}! 🎉 Que seja um ano muito bom pra você. Bora comemorar?`,
      `${n}, parabéns! Muita saúde e muita coisa boa. Saudade de você!`,
      `Hoje é seu dia, ${n}! Parabéns! Já tem plano pra comemorar?`,
    ];
    if (kind === 'belated') return [
      `${n}, parabéns atrasado! 🎉 Demorei, mas não esqueci. Como foi seu dia?`,
      `Feliz aniversário com um tiquinho de atraso, ${n}! Me conta como foi.`,
    ];
    const withLikes = p.likes.map(l => `Oi, ${n}! Vi uma coisa sobre ${l} e lembrei de você. Como você tá?`);
    return [
      ...withLikes,
      `Oi, ${n}! Faz tempo que a gente não se fala. Como andam as coisas por aí?`,
      `${n}, bateu saudade! Bora marcar alguma coisa?`,
      `Oi, ${n}! Passando só pra saber de você. O que tem de novidade?`,
    ];
  };

  // Número brasileiro sem código do país ganha o 55. Com "+" fica como foi digitado.
  const phoneDigits = raw => {
    const text = (raw || '').trim();
    let digits = text.replace(/\D/g, '');
    if (!digits) return '';
    if (text.startsWith('+')) return digits;
    if (digits.startsWith('00')) return digits.slice(2);
    digits = digits.replace(/^0/, '');
    return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  };
  const waLink = (phone, text) => `https://wa.me/${phoneDigits(phone)}?text=${encodeURIComponent(text)}`;

  // Distância do centro = tempo sem falar. Depois afasta quem ficou em cima de outra pessoa.
  const orbit = (people, now, size, max = 10) => {
    const c = size / 2, inner = size * 0.2, outer = size / 2 - 34, gap = Math.min(60, size * 0.175);
    const ringFor = ratio => inner + (outer - inner) * Math.min(ratio, 2) / 2;
    const shown = people.map(p => ({ p, s: status(p, now) })).sort((a, b) => b.s.ratio - a.s.ratio).slice(0, max)
      .sort((a, b) => (a.p.id < b.p.id ? -1 : 1));
    const pts = shown.map(({ p, s }, i) => {
      const angle = -Math.PI / 2 + (i / shown.length) * Math.PI * 2 + 0.35;
      const r = ringFor(s.ratio);
      return { id: p.id, person: p, level: s.level, x: c + Math.cos(angle) * r, y: c + Math.sin(angle) * r };
    });
    for (let step = 0; step < 120; step++) {
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const dx = b.x - a.x || 0.01, dy = b.y - a.y || 0.01, dist = Math.hypot(dx, dy);
        if (dist < gap) {
          const push = (gap - dist) / 2 / dist;
          a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
        }
      }
      for (const q of pts) {
        const dx = q.x - c || 0.01, dy = q.y - c || 0.01, dist = Math.hypot(dx, dy);
        const want = Math.min(outer, Math.max(inner, dist));
        q.x = c + dx * want / dist; q.y = c + dy * want / dist;
      }
    }
    return { points: pts, hidden: people.length - pts.length, middle: ringFor(1), inner, outer };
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
  const calendar = (people, now) => {
    const stamp = `${now.replace(/-/g, '')}T000000Z`;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Da um Oi//Prototipo//PT', 'CALSCALE:GREGORIAN'];
    const event = (uid, date, title, note, rule) => {
      const d = date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:${uid}@da-um-oi`, `DTSTAMP:${stamp}`, `DTSTART:${d}T090000`, `DTEND:${d}T091500`,
        `SUMMARY:${icsText(title)}`);
      if (note) lines.push(`DESCRIPTION:${icsText(note)}`);
      if (rule) lines.push(rule);
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    };
    let count = 0;
    for (const p of people) {
      if (p.birthday) {
        const gifts = p.gifts.filter(g => !g.done).map(g => g.text).join(', ');
        const leap = p.birthday.m === 2 && p.birthday.d === 29;
        event(`niver-${p.id}`, leap ? birthdayIn({ m: 2, d: 28 }, Number(nextBirthday(p.birthday, now).date.slice(0, 4))) : nextBirthday(p.birthday, now).date,
          `Aniversário de ${p.name}`, gifts && `Ideias de presente: ${gifts}`,
          leap ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY');
        count++;
      }
      for (const r of p.reminders) if (!r.done && r.date >= now) { event(`msg-${r.id}`, r.date, `Mandar mensagem pra ${p.name}`, r.text); count++; }
    }
    lines.push('END:VCALENDAR');
    return { text: lines.map(fold).join('\r\n') + '\r\n', count };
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
    const every = Number(raw.every);
    return {
      id: id(raw.id), name: str(raw.name, 80), phone: str(raw.phone, 30),
      birthday: okB ? { d: b.d, m: b.m, y: Number.isInteger(b.y) && b.y > 1900 && b.y < 2200 ? b.y : null } : null,
      every: every >= 1 && every <= 730 ? Math.round(every) : 30,
      likes: (Array.isArray(raw.likes) ? raw.likes : []).map(l => str(l, 80)).filter(Boolean),
      gifts: list(raw.gifts).map(g => ({ id: id(g.id), text: str(g.text, 200), done: !!g.done })).filter(g => g.text),
      notes: list(raw.notes).map(n => ({ id: id(n.id), text: str(n.text, 1000), date: n.date })).filter(n => n.text && isDate(n.date)),
      talks: list(raw.talks).map(t => ({ id: id(t.id), date: t.date, via: str(t.via, 30), note: str(t.note) })).filter(t => isDate(t.date)),
      reminders: list(raw.reminders).map(r => ({ id: id(r.id), date: r.date, text: str(r.text, 1000), done: !!r.done })).filter(r => r.text && isDate(r.date)),
      snooze: isDate(raw.snooze) ? raw.snooze : null,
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
    const year = Number(now.slice(0, 4));
    return [
      { id: 'ex-1', name: 'Marina Prado', every: 14, birthday: inDays(0, year - 31), likes: ['cerâmica', 'café coado'], gifts: [{ text: 'Caneca feita à mão' }],
        talks: [ago(9, 'WhatsApp', 'Começou aula de cerâmica')], notes: [{ text: 'Alergia a amendoim', date: addDays(now, -60) }] },
      { id: 'ex-2', name: 'Téo Nakamura', every: 30, birthday: inDays(9, null), likes: ['jogos de tabuleiro'], gifts: [{ text: 'Expansão do Catan' }, { text: 'Meias divertidas', done: true }],
        talks: [ago(41, 'Pessoalmente', 'Noite de jogos na casa dele')] },
      { id: 'ex-3', name: 'Bia Falcão', every: 30, birthday: inDays(120, year - 28), likes: ['trilhas', 'filmes de terror'],
        talks: [ago(12, 'Ligação', 'Prova da pós chegando')], reminders: [{ text: 'Bia, boa sorte na prova hoje! Vai dar tudo certo 💪', date: now }] },
      { id: 'ex-4', name: 'Caio Mendes', every: 60, birthday: inDays(-70, null), likes: ['vinil', 'samba'], talks: [ago(135, 'WhatsApp')] },
      { id: 'ex-5', name: 'Rafa Lins', every: 7, birthday: inDays(33, year - 30), likes: ['corrida'], talks: [ago(1, 'WhatsApp', 'Combinamos de correr domingo')] },
      { id: 'ex-6', name: 'Jô Siqueira', every: 90, birthday: inDays(200, null), likes: ['plantas'], talks: [ago(30, 'Pessoalmente')],
        reminders: [{ text: 'Oi, Jô! Como foi a mudança pra casa nova?', date: addDays(now, 5) }] },
    ].map(p => cleanPerson({ ...p, sample: true }));
  };

  return { MONTHS, today, addDays, diffDays, isDate, firstName, initials, nextBirthday, lastBirthday, lastTalk, status, agenda, suggestions,
    phoneDigits, waLink, orbit, calendar, cleanPerson, readBackup, samples, uid };
})();
if (typeof module !== 'undefined') module.exports = Oi;
