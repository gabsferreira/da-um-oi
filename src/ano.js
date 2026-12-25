// Seu ano no céu: cada conversa do ano vira uma estrela. Conta o que foi vivido, sem ranking e sem cobrança.
const Ano = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi), letters = () => (typeof Postal === 'undefined' ? require('./postal.js') : Postal);
  const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR') || (a.id < b.id ? -1 : 1), byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const years = people => [...new Set(people.flatMap(p => p.talks.map(t => t.date.slice(0, 4))))].sort().reverse();
  // Em janeiro a retrospectiva ainda é a do ano que acabou de passar.
  const start = (people, now) => { const y = now.slice(0, 4), old = String(y - 1); return now.slice(5) <= '01-20' && years(people).includes(old) ? old : y; };
  // Época de olhar pra trás: vira convite na tela inicial.
  const inSeason = now => now.slice(5) >= '12-10' || now.slice(5) <= '01-20';

  const of = (people, year, now) => {
    const { diffDays, nextBirthday, status } = rules(), first = `${year}-01-01`, n = diffDays(first, `${Number(year) + 1}-01-01`), mine = t => t.date.slice(0, 4) === String(year) && t.date <= now;
    // Quem estava junto divide a mesma estrela.
    const stars = [], met = new Map();
    for (const p of people) for (const t of p.talks) if (mine(t)) {
      const was = t.gang && met.get(t.gang);
      if (was) { was.who.push(p); was.note ||= t.note; continue; }
      const s = { id: t.id, date: t.date, day: diffDays(first, t.date), who: [p], note: t.note, via: t.via, wish: !!t.wish, gang: !!t.gang }; stars.push(s); if (t.gang) met.set(t.gang, s);
    }
    for (const s of stars) s.who.sort(byName);
    stars.sort((a, b) => byDate(a, b) || byName(a.who[0], b.who[0]) || (a.id < b.id ? -1 : 1));
    const same = new Map(); for (const s of stars) { s.turn = same.get(s.day) || 0; same.set(s.day, s.turn + 1); }
    const months = Array(12).fill(0); for (const s of stars) months[Number(s.date.slice(5, 7)) - 1]++;
    const top = Math.max(...months), lit = months.filter(Boolean).length, best = lit > 1 && top > 1 && months.filter(m => m === top).length === 1 ? months.indexOf(top) : null;
    // Fazia tempo, e aí teve papo: a maior volta de cada pessoa.
    const back = people.map(p => {
      const talks = [...p.talks].sort(byDate); let it = null;
      for (let i = 1; i < talks.length; i++) { const days = diffDays(talks[i - 1].date, talks[i].date); if (mine(talks[i]) && days >= Math.max(45, rules().paceOf(p) * 1.6) && (!it || days > it.days)) it = { person: p, date: talks[i].date, days }; }
      return it;
    }).filter(Boolean).sort((a, b) => b.days - a.days).slice(0, 3).sort(byDate);
    // Lembranças: uma de cada pessoa por vez, pra ninguém ficar de fora.
    const piles = [...new Set(stars.flatMap(s => s.who))].sort(byName).map(p => stars.filter(s => s.note && s.who[0] === p).reverse()), memories = [];
    for (let i = 0; piles.some(l => l.length > i); i++) for (const l of piles) if (l[i]) memories.push(l[i]);
    const count = (list, ok) => list.filter(ok).length, gifts = count(people.flatMap(p => p.gifts), g => g.done && g.doneAt?.slice(0, 4) === String(year));
    const parties = count(people, p => p.birthday && p.talks.some(t => mine(t) && t.date === nextBirthday(p.birthday, first).date));
    const badges = [
      ['🤝', count(stars, s => s.via === 'Pessoalmente'), 'encontro cara a cara', 'encontros cara a cara'], ['🫶', count(stars, s => s.who.length > 1), 'vez com a galera', 'vezes com a galera'],
      ['📞', count(stars, s => s.via === 'Ligação'), 'ligação', 'ligações'], ['🎂', parties, 'parabéns no dia certo', 'parabéns no dia certo'],
      ['🎁', gifts, 'presente dado', 'presentes dados'], ['⭐', count(stars, s => s.wish), 'vontade realizada', 'vontades realizadas'],
    ].filter(b => b[1]).map(([icon, n, one, many]) => ({ icon, n, text: n === 1 ? one : many }));
    return { year: String(year), days: n, today: now.slice(0, 4) === String(year) ? diffDays(first, now) : n - 1, over: now.slice(0, 4) > String(year), stars, months, best, friends: [...new Set(stars.flatMap(s => s.who))].sort(byName), back, memories, badges };
  };

  // Onde cada dia mora na espiral, num círculo de raio 1. turn: a segunda conversa do mesmo dia fica pertinho.
  const TURNS = 2.25, HOLE = 0.36, TILT = -0.22;
  const spot = (day, n, turn = 0) => {
    const k = day / (n - 1), a = -Math.PI / 2 + k * TURNS * Math.PI * 2, r = HOLE + (0.95 - HOLE) * k + (turn ? (turn % 2 ? 1 : -1) * Math.ceil(turn / 2) * 0.052 : 0), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.9;
    return { x: x * Math.cos(TILT) - y * Math.sin(TILT), y: x * Math.sin(TILT) + y * Math.cos(TILT), a, r };
  };
  // O nome do mês fica do lado de fora da curva, no meio dele.
  const monthSpot = (m, n) => { const d = Math.round((m + 0.5) / 12 * n), { a, r } = spot(d, n), R = r + 0.115, x = Math.cos(a) * R, y = Math.sin(a) * R * 0.9; return { x: x * Math.cos(TILT) - y * Math.sin(TILT), y: x * Math.sin(TILT) + y * Math.cos(TILT) }; };
  const SPARK = 'M0-7C.9-1.900 1.900-.9 7 0 1.900.9.9 1.900 0 7-.9 1.900-1.900.9-7 0-1.900-.9-.9-1.900 0-7Z';

  // O cartaz: a galáxia do ano, sem o nome de ninguém.
  const SIZE = [1080, 1350];
  const poster = (pen, { w = SIZE[0], h = SIZE[1], data, tone, line }) => {
    const FONT = 'Fredoka, ui-rounded, system-ui, sans-serif', [W, H] = SIZE, k = w / W;
    pen.setTransform(k, 0, 0, k, 0, 0);
    const g = pen.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16113c'); g.addColorStop(0.5, '#3d2d73'); g.addColorStop(0.8, '#8a4f8f'); g.addColorStop(1, '#f09a86'); pen.fillStyle = g; pen.fillRect(0, 0, W, H);
    let seed = 77; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    pen.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H * 0.9; pen.globalAlpha = (0.2 + r() * 0.6) * (1 - y / H); pen.beginPath(); pen.arc(x, y, 0.8 + r() ** 3 * 2.8, 0, 7); pen.fill(); }
    pen.globalAlpha = 1;
    const cx = W / 2, cy = 640, R = 470, glow = pen.createRadialGradient(cx, cy, 0, cx, cy, R * 1.12); glow.addColorStop(0, 'rgba(255,214,170,.6)'); glow.addColorStop(0.3, 'rgba(255,170,190,.24)'); glow.addColorStop(1, 'rgba(255,170,190,0)'); pen.fillStyle = glow; pen.fillRect(0, 0, W, H);
    pen.fillStyle = '#fff';
    for (let d = 0; d < data.days; d++) { const q = spot(d, data.days); pen.globalAlpha = d <= data.today ? 0.55 : 0.2; pen.beginPath(); pen.arc(cx + q.x * R, cy + q.y * R, 2.7, 0, 7); pen.fill(); }
    const big = data.stars.length > 220 ? 1.9 : data.stars.length > 110 ? 2.4 : 3.1, path = new Path2D(SPARK);
    for (const s of data.stars) {
      const q = spot(s.day, data.days, s.turn), x = cx + q.x * R, y = cy + q.y * R, color = tone(s.who[0]);
      const halo = pen.createRadialGradient(x, y, 0, x, y, big * 10); halo.addColorStop(0, color); halo.addColorStop(1, `${color}00`); pen.globalAlpha = 0.42; pen.fillStyle = halo; pen.beginPath(); pen.arc(x, y, big * 10, 0, 7); pen.fill();
      pen.save(); pen.translate(x, y); pen.scale(big, big); pen.globalAlpha = 1; pen.fillStyle = color; pen.fill(path); pen.globalAlpha = 0.75; pen.scale(0.45, 0.45); pen.fillStyle = '#fff'; pen.fill(path); pen.restore();
    }
    pen.globalAlpha = 1; pen.textAlign = 'center'; pen.fillStyle = '#fff'; pen.shadowColor = 'rgba(30,15,70,.45)'; pen.shadowBlur = 18;
    pen.font = `600 96px ${FONT}`; pen.fillText(data.year, cx, cy + 34);
    const { size, rows } = letters().fitText(line.title, (t, s) => { pen.font = `600 ${s}px ${FONT}`; return pen.measureText(t).width; }, W - 150, [84, 76, 68, 60, 52]);
    pen.font = `600 ${size}px ${FONT}`; rows.forEach((t, i) => pen.fillText(t, cx, 128 + i * size * 1.08));
    pen.font = `500 44px ${FONT}`; pen.fillText(line.sub, cx, H - 122); pen.globalAlpha = 0.85; pen.font = `600 34px ${FONT}`; pen.fillText('mundim', cx, H - 58); pen.globalAlpha = 1; pen.shadowBlur = 0;
  };
  return { SIZE, SPARK, years, start, inSeason, of, spot, monthSpot, poster };
})();
if (typeof module !== 'undefined') module.exports = Ano;
