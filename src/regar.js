// Regar o céu: até três cuidados pequenos, um mundim por vez. Aqui mora a escolha de quem e do quê, e o lembrete semanal pro calendário.
// Não conta semanas seguidas nem reclama de semana pulada: é um convite, não uma tarefa.
const Regar = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi);
  const MAX = 3, SOON = 21, KNOWN = 4;
  const DAYS = [['0', 'Dom', 'domingo', 'SU'], ['1', 'Seg', 'segunda', 'MO'], ['2', 'Ter', 'terça', 'TU'], ['3', 'Qua', 'quarta', 'WE'], ['4', 'Qui', 'quinta', 'TH'], ['5', 'Sex', 'sexta', 'FR'], ['6', 'Sáb', 'sábado', 'SA']];
  const weekday = date => new Date(`${date}T12:00:00Z`).getUTCDay(), turnOf = date => rules().diffDays('2024-01-01', date);

  // As paradas de hoje. Primeiro quem espera um oi, depois uma festa chegando, depois alguém que você ainda pode conhecer melhor.
  const stops = (people, now) => {
    const O = rules(), all = people.map(p => ({ p, s: O.status(p, now), b: O.nextBirthday(p.birthday, now) })), out = [], used = new Set(), turn = turnOf(now);
    const add = (kind, it, more = {}) => { if (it && out.length < MAX && !used.has(it.p.id)) { used.add(it.p.id); out.push({ kind, id: it.p.id, ...more }); } };
    const quiet = all.filter(it => it.s.days !== 0), away = it => it.p.snooze && it.p.snooze > now;
    const waiting = quiet.filter(it => it.s.due && !away(it)).sort((a, c) => c.s.ratio - a.s.ratio || (a.p.id < c.p.id ? -1 : 1));
    // Parabéns já agendado ou presente anotado: essa festa está cuidada.
    const party = all.filter(it => it.b && it.b.inDays > 0 && it.b.inDays <= SOON && !it.p.gifts.some(g => !g.done) && !it.p.reminders.some(r => !r.done && r.date === it.b.date)).sort((a, c) => a.b.inDays - c.b.inDays);
    const few = all.filter(it => it.p.likes.length < KNOWN).sort((a, c) => a.p.likes.length - c.p.likes.length || (a.p.id < c.p.id ? -1 : 1));
    // Quem você menos conhece reveza com o dia, pra pergunta não cair sempre na mesma pessoa.
    const least = few.filter(it => it.p.likes.length === few[0].p.likes.length), known = [...least.slice(turn % (least.length || 1)), ...least.slice(0, turn % (least.length || 1)), ...few.filter(it => !least.includes(it))];
    add('oi', quiet.find(it => it.b?.inDays === 0)); add('oi', waiting.find(it => !used.has(it.p.id)));
    const cake = party.find(it => !used.has(it.p.id)); add('festa', cake, { date: cake?.b.date });
    add('gosto', known.find(it => !used.has(it.p.id)));
    for (const it of waiting) add('oi', it);
    // Tudo florido também merece um passeio: vai em quem faz mais tempo.
    if (!out.some(q => q.kind === 'oi')) add('oi', quiet.filter(it => !away(it) && !used.has(it.p.id)).sort((a, c) => c.s.ratio - a.s.ratio)[0]);
    for (const it of known) add('gosto', it);
    const order = ['oi', 'festa', 'gosto'];
    return out.map((q, i) => [q, i]).sort((a, c) => order.indexOf(a[0].kind) - order.indexOf(c[0].kind) || a[1] - c[1]).map(q => q[0]);
  };
  // O que já existia quando a parada começou, pra saber quando algo novo chegou.
  const mark = p => ({ likes: p.likes.length, extra: p.gifts.length + p.reminders.length });
  const done = (stop, p, now, base) => (stop.kind === 'oi' ? p.talks.some(t => t.date === now) : stop.kind === 'festa' ? p.gifts.length + p.reminders.length > base.extra : p.likes.length > base.likes);

  // ---------- lembrete da semana ----------
  const clean = raw => {
    if (!raw || typeof raw !== 'object') return null;
    const day = Number(raw.day), time = /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time) ? raw.time : null;
    return Number.isInteger(day) && day >= 0 && day <= 6 && time && raw.day !== null ? { day, time, last: rules().isDate(raw.last) ? raw.last : null } : null;
  };
  // A próxima vez: hoje mesmo, se a hora ainda não passou.
  const next = (plan, now, clock = '00:00') => { const gap = (plan.day - weekday(now) + 7) % 7; return rules().addDays(now, gap === 0 && clock >= plan.time ? 7 : gap); };
  const isDay = (plan, now) => !!plan && plan.day === weekday(now) && plan.last !== now;
  const said = plan => `${plan.day === 0 || plan.day === 6 ? 'todo' : 'toda'} ${DAYS[plan.day][2]} às ${plan.time.replace(/^0/, '').replace(':00', 'h').replace(':', 'h')}`;
  const TITLE = 'Cuidar de três amigos 🪐', NOTE = 'Dois minutinhos no Mundim: até três cuidados pequenos com quem você gosta. Se hoje não der, tudo bem.';
  const span = (plan, now, clock) => {
    const start = next(plan, now, clock), [h, m] = plan.time.split(':').map(Number), end = h * 60 + m + 10, two = n => String(n).padStart(2, '0');
    const day = end >= 1440 ? rules().addDays(start, 1) : start;
    return [`${start.replace(/-/g, '')}T${two(h)}${two(m)}00`, `${day.replace(/-/g, '')}T${two(Math.floor(end / 60) % 24)}${two(end % 60)}00`];
  };
  // No iPhone, link de calendário abre no navegador, que não enxerga a lista do app instalado: sem link, vai o jeito de chegar.
  const told = url => `${NOTE}\n${url || 'Abra pelo ícone do Mundim, na tela de início.'}`;
  const calendar = (plan, now, clock, url) => {
    const O = rules(), [from, to] = span(plan, now, clock);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mundim//PT', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:regar@da-um-oi', `DTSTAMP:${now.replace(/-/g, '')}T000000Z`, `DTSTART:${from}`, `DTEND:${to}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[plan.day][3]}`, `SUMMARY:${O.icsText(TITLE)}`, `DESCRIPTION:${O.icsText(told(url))}`, ...(url ? [`URL:${url}`] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${O.icsText(TITLE)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(O.icsFold).join('\r\n') + '\r\n';
  };
  // Google Agenda já preenchido. Vai só o título e o endereço do app: nenhum nome de amigo.
  const google = (plan, now, clock, url) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: TITLE, dates: span(plan, now, clock).join('/'), recur: `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[plan.day][3]}`, details: told(url) })}`;
  return { MAX, DAYS, stops, mark, done, clean, next, isDay, said, calendar, google };
})();
if (typeof module !== 'undefined') module.exports = Regar;
