// Fios do céu: quem conhece quem. O app já sabe um tanto sozinho (mesma constelação, encontro, rolê) e o resto você liga com um toque.
// No cadastro: kin, o laço de cada fio ({ id: 'casal' }), guardado de um lado só; by, quem apresentou essa pessoa pra você; ties, os fios que você amarrou; apart, os que você soltou; loose, constelação em que as pessoas não se conhecem.
const Fios = (() => {
  const MAX = 300, dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const clean = raw => [...new Set((Array.isArray(raw) ? raw : []).filter(id => typeof id === 'string' && /^[\w-]{1,40}$/.test(id)))].slice(0, MAX);
  const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  // Que laço é esse: o que os dois são um do outro, quando você contou. line: a frase, sem dizer se é ele ou ela.
  const KINS = [
    { key: 'casal', icon: '💛', name: 'Casal', line: 'formam um casal' },
    { key: 'familia', icon: '🏡', name: 'Família', line: 'são da mesma família' },
    { key: 'amizade', icon: '🫶', name: 'Amizade', line: 'têm uma amizade daquelas' },
    { key: 'trabalho', icon: '💼', name: 'Trabalho', line: 'se conhecem do trabalho' },
    { key: 'estudo', icon: '🎒', name: 'Estudo', line: 'se conhecem dos estudos' },
  ];
  // Uma lua que vira planeta já chega com o laço que tinha.
  const fromMoon = kind => ({ amor: 'casal', cria: 'familia', familia: 'familia', amizade: 'amizade', trabalho: 'trabalho' })[kind] || '';
  const kinOf = key => KINS.find(k => k.key === key) || null;
  const kinClean = raw => (raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([id, k]) => /^[\w-]{1,40}$/.test(id) && id !== '__proto__' && kinOf(k)).slice(0, MAX)) : {});

  // Todos os fios: [{ key, a, b, why, kin? }]. why, do mais forte pro mais fraco: 'ponte' (um apresentou o outro pra você), 'fio' (você contou), 'encontro' (já se viram com você), 'role' (têm rolê marcado), 'turma' (mesma constelação).
  const web = people => {
    const here = new Set(people.map(p => p.id)), all = new Map(), cut = new Set(people.flatMap(p => (p.apart || []).map(id => key(p.id, id))));
    const put = (a, b, why) => { const k = key(a, b); if (a === b || !here.has(a) || !here.has(b)) return; if (!all.has(k)) all.set(k, { key: k, a: a < b ? a : b, b: a < b ? b : a, why: [] }); const it = all.get(k); if (!it.why.includes(why)) it.why.push(why); };
    for (const p of people) if (p.by) put(p.id, p.by, 'ponte');
    for (const p of people) for (const id of p.ties || []) put(p.id, id, 'fio');
    const sets = (of, why) => { const map = new Map(); for (const p of people) for (const g of of(p)) { if (!map.has(g)) map.set(g, new Set()); map.get(g).add(p.id); } for (const set of map.values()) { const ids = [...set]; ids.forEach((a, i) => { for (const b of ids.slice(i + 1)) if (!cut.has(key(a, b))) put(a, b, why); }); } };
    for (const p of people) for (const [id, kin] of Object.entries(p.kin || {})) if (!cut.has(key(p.id, id))) { put(p.id, id, 'fio'); const it = all.get(key(p.id, id)); if (it) it.kin = kin; }
    const loose = new Set(people.filter(p => p.group && p.loose).map(p => p.group));
    sets(p => p.talks.flatMap(t => (t.gang ? [t.gang] : [])), 'encontro');
    sets(p => (p.plan ? [p.plan.id] : []), 'role');
    sets(p => (p.group && !loose.has(p.group) ? [p.group] : []), 'turma');
    return [...all.values()];
  };
  // Quem cada um conhece: Map de id pra Map de id pra fio.
  const know = (people, list = web(people)) => { const map = new Map(people.map(p => [p.id, new Map()])); for (const it of list) { map.get(it.a).set(it.b, it); map.get(it.b).set(it.a, it); } return map; };
  // O caminho mais curto entre duas pessoas, com as duas pontas. Sem caminho, null.
  const path = (map, from, to) => {
    if (!map.has(from) || !map.has(to)) return null;
    const back = new Map([[from, null]]), line = [from];
    for (const id of line) { if (id === to) break; for (const next of map.get(id).keys()) if (!back.has(next)) { back.set(next, id); line.push(next); } }
    if (!back.has(to)) return null;
    const out = []; for (let id = to; id !== null; id = back.get(id)) out.unshift(id);
    return out;
  };
  // A volta de alguém: near conhece direto; far é amigo de amigo, com quem faz a ponte (via).
  const circle = (map, id) => {
    const mine = map.get(id) || new Map(), far = new Map();
    for (const via of mine.keys()) for (const next of map.get(via).keys()) if (next !== id && !mine.has(next)) { if (!far.has(next)) far.set(next, []); far.get(next).push(via); }
    return { near: [...mine].map(([id, it]) => ({ id, why: it.why, ...(it.kin && { kin: it.kin }) })), far: [...far].map(([id, via]) => ({ id, via })) };
  };
  // Será que se conhecem? As duplas sem fio que valem a pergunta: primeiro quem tem mais gente em comum. skip: o que você já respondeu.
  const wonder = (people, skip = []) => {
    const map = know(people), at = new Map(people.map((p, i) => [p.id, i])), out = new Map(), not = new Set([...skip, ...people.flatMap(p => (p.apart || []).map(id => key(p.id, id)))]);
    const put = (x, y, via) => { const k = key(x, y), [a, b] = at.get(x) < at.get(y) ? [x, y] : [y, x]; if (x !== y && !not.has(k) && !out.has(k) && !map.get(x).has(y)) out.set(k, { key: k, a, b, via, worth: Math.min(3, via.length) * 2 + dice(k) }); };
    for (const id of map.keys()) for (const { id: to, via } of circle(map, id).far) put(id, to, via);
    if (out.size < 8 && people.length <= 60) people.forEach((p, i) => { for (const q of people.slice(i + 1)) put(p.id, q.id, []); });
    return [...out.values()].sort((x, y) => y.worth - x.worth || (x.key < y.key ? -1 : 1));
  };
  // Pedaços do céu que se conhecem entre si, do maior pro menor.
  const islands = map => { const seen = new Set(), out = []; for (const start of map.keys()) { if (seen.has(start)) continue; const line = [start]; seen.add(start); for (const id of line) for (const next of map.get(id).keys()) if (!seen.has(next)) { seen.add(next); line.push(next); } out.push(line); } return out.sort((a, b) => b.length - a.length); };

  const drop = (p, field, id) => { const rest = (p[field] || []).filter(x => x !== id); if (rest.length) p[field] = rest; else delete p[field]; };
  const linked = (p, q, people) => web(people).some(it => it.key === key(p.id, q.id));
  const tie = (p, q, people) => { drop(p, 'apart', q.id); drop(q, 'apart', p.id); if (!linked(p, q, people)) p.ties = [...(p.ties || []), q.id]; };
  const unkin = (p, id) => { if (!p.kin?.[id]) return; const { [id]: _, ...rest } = p.kin; if (Object.keys(rest).length) p.kin = rest; else delete p.kin; };
  // Dizer que laço é. Sem kind, o laço some e o fio fica.
  const bind = (p, q, kind, people) => { unkin(p, q.id); unkin(q, p.id); if (kinOf(kind)) { drop(p, 'apart', q.id); drop(q, 'apart', p.id); p.kin = { ...p.kin, [q.id]: kind }; } else tie(p, q, people); };
  const cut = (p, q, people) => { unkin(p, q.id); unkin(q, p.id); drop(p, 'ties', q.id); drop(q, 'ties', p.id); if (p.by === q.id) delete p.by; if (q.by === p.id) delete q.by; if (linked(p, q, people)) p.apart = [...(p.apart || []), q.id]; };
  // De onde cada um veio. origin: a fila de quem foi apresentando quem, da pessoa até quem você conheceu direto. brought: quem essa pessoa trouxe.
  const origin = (people, id) => { const line = [], all = new Map(people.map(p => [p.id, p])); for (let p = all.get(id); p && !line.includes(p.id); p = all.get(p.by)) line.push(p.id); return line; };
  const brought = (people, id) => people.filter(p => p.by === id && p.id !== id).map(p => p.id);
  // Quem pode ter apresentado: todo mundo, menos quem só chegou depois, trazido por essa mesma pessoa.
  const hosts = (people, id) => people.filter(p => !origin(people, p.id).includes(id));
  const by = (p, q, people) => { if (!q) { delete p.by; return; } if (origin(people, q.id).includes(p.id)) return; p.by = q.id; drop(p, 'apart', q.id); drop(q, 'apart', p.id); };
  // A ordem em que cada um chegou, pelo primeiro papo anotado: [{ id, date, by, knows }]. Quem apresentou vem sempre antes de quem foi apresentado.
  // knows: quem já estava no céu e se conhece com quem chega.
  const story = (people, now) => {
    const all = new Map(people.map(p => [p.id, p])), day = new Map(people.map(p => [p.id, p.talks.map(t => t.date).filter(d => d <= now).sort()[0] || now])), map = know(people), out = [], done = new Set();
    for (const p of people.map((p, i) => [p, i]).sort(([a, i], [b, j]) => (day.get(a.id) < day.get(b.id) ? -1 : day.get(a.id) > day.get(b.id) ? 1 : i - j)).map(([p]) => p)) {
      for (const id of origin(people, p.id).reverse()) if (!done.has(id)) {
        const host = all.get(id).by; done.add(id);
        out.push({ id, date: day.get(id) < day.get(p.id) ? day.get(id) : day.get(p.id), by: host && host !== id && done.has(host) ? host : null, knows: out.map(q => q.id).filter(q => map.get(id).has(q)) });
      }
    }
    return out;
  };
  // Rodinhas pra juntar: gente que já se conhece toda entre si e não se vê com você faz tempo. [{ ids, club, since }].
  // club: a constelação, quando a rodinha é ela inteira. since: dias desde o último encontro anotado com metade da rodinha, ou null.
  const BIG = 8, REST = 30;
  const huddles = (people, now, most = 2) => {
    const O = typeof Oi !== 'undefined' ? Oi : require('./logic.js'), map = know(people), here = new Map(people.map(p => [p.id, p])), sets = new Map(), all = (ids, id) => ids.every(q => map.get(id).has(q));
    const put = (ids, club = '') => { const set = [...new Set(ids)].sort(), k = set.join('|'); if (set.length > 1 && set.length <= BIG && set.every((id, i) => all(set.slice(0, i), id)) && !(sets.has(k) && !club)) sets.set(k, { ids: set, club }); };
    const clubs = new Map(), meets = new Map(); for (const p of people) { if (p.group) clubs.set(p.group, [...(clubs.get(p.group) || []), p.id]); for (const t of p.talks) if (t.gang && t.date <= now) { if (!meets.has(t.gang)) meets.set(t.gang, { date: t.date, ids: new Set() }); meets.get(t.gang).ids.add(p.id); } }
    for (const [name, ids] of clubs) put(ids, name);
    for (const { ids } of meets.values()) put([...ids]);
    for (const p of people) { const ids = [p.id]; for (const id of [...map.get(p.id).keys()].sort((a, b) => map.get(b).size - map.get(a).size || (a < b ? -1 : 1))) if (ids.length < BIG && all(ids, id)) ids.push(id); put(ids); }
    const busy = id => { const plan = here.get(id).plan; return plan && plan.date >= now; }, week = Math.floor(O.diffDays('2024-01-01', now) / 7), list = [];
    for (const it of sets.values()) {
      if (it.ids.some(busy)) continue;
      const half = Math.max(2, Math.ceil(it.ids.length / 2)), last = [...meets.values()].filter(m => it.ids.filter(id => m.ids.has(id)).length >= half).map(m => m.date).sort().at(-1), since = last ? O.diffDays(last, now) : null;
      if (since !== null && since < REST) continue;
      list.push({ ...it, since, worth: Math.min(since ?? 75, 365) / 45 + Math.min(it.ids.length, 5) + (it.club ? 1 : 0) + dice(`${week}|${it.ids.join('|')}`) * 1.5 });
    }
    // Ninguém aparece em duas rodinhas no mesmo dia.
    const out = [], used = new Set();
    for (const { worth, ...it } of list.sort((a, b) => b.worth - a.worth || (a.ids.join() < b.ids.join() ? -1 : 1))) { if (out.length >= most) break; if (it.ids.some(id => used.has(id))) continue; it.ids.forEach(id => used.add(id)); out.push(it); }
    return out;
  };
  // Esse povo se encontrou: se algum fio estava solto, agora não está mais.
  const met = crew => { for (const p of crew) for (const q of crew) if (p !== q) drop(p, 'apart', q.id); };

  // Onde cada planeta fica. Você no meio (0, 0), quem se conhece mora perto. ratio: largura dividida pela altura da tela. Sai sempre igual pra mesma turma.
  // Um jeito de arrumar o céu, começando com a turma girada em t. Devolve onde cada um ficou e quão embolado saiu.
  const arrange = (n, order, springs, wide, t) => {
    const R = Math.max(1.7, Math.sqrt(n) * 0.75), x = Array(n), y = Array(n), degree = Array(n).fill(0);
    for (const [a, b] of springs) { degree[a]++; degree[b]++; }
    order.forEach(([i, luck], k) => { const a = (k + 0.5) / n * Math.PI * 2 - Math.PI / 2 + t * 0.7, r = R * (0.8 + (luck * (1 + t * 3)) % 1 * 0.5); x[i] = Math.cos(a) * r * wide; y[i] = Math.sin(a) * r / wide; });
    const push = (i, j, room, soft) => {
      let dx = x[i] - (j < 0 ? 0 : x[j]), dy = y[i] - (j < 0 ? 0 : y[j]), d = Math.hypot(dx, dy);
      if (d < 1e-3) { dx = 0.01 * (i + 1); dy = 0.013; d = Math.hypot(dx, dy); }
      if (d >= room) return;
      const f = (room - d) / d * soft; if (j < 0) { x[i] += dx * f * 2; y[i] += dy * f * 2; } else { x[i] += dx * f; y[i] += dy * f; x[j] -= dx * f; y[j] -= dy * f; }
    };
    const STEPS = n > 120 ? 140 : 260;
    for (let s = 0; s < STEPS; s++) {
      const heat = 1 - s / STEPS;
      for (const [a, b, k] of springs) { const dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1, f = (d - 1.35) / d * 0.35 * k * heat / Math.min(degree[a], degree[b]); x[a] += dx * f; y[a] += dy * f; x[b] -= dx * f; y[b] -= dy * f; }
      for (let i = 0; i < n; i++) { const pull = 0.03 * heat; x[i] -= x[i] / wide ** 3 * pull; y[i] -= y[i] * wide ** 3 * pull; }
      for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) push(i, j, 2.1, 0.06 * heat); push(i, -1, n < 12 ? 1.5 : 1.9, 0.12); }
      // Você fica no meio da turma, e não num canto.
      const mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n; for (let i = 0; i < n; i++) { x[i] -= mx * 0.12 * heat; y[i] -= my * 0.12 * heat; }
    }
    for (let s = 0; s < 220; s++) { for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) push(i, j, 1.12, 0.5); for (let i = 0; i < n; i++) push(i, -1, 1.3, 0.5); }
    // Embolado é fio comprido, fio cruzando fio e fio passando por cima de alguém.
    let mess = 0;
    const turn = (a, b, c) => Math.sign((x[b] - x[a]) * (y[c] - y[a]) - (y[b] - y[a]) * (x[c] - x[a]));
    const near = (a, b, px, py) => { const vx = x[b] - x[a], vy = y[b] - y[a], u = Math.max(0, Math.min(1, ((px - x[a]) * vx + (py - y[a]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(x[a] + vx * u - px, y[a] + vy * u - py); };
    springs.forEach(([a, b], k) => {
      mess += Math.hypot(x[a] - x[b], y[a] - y[b]) * 0.5 + (near(a, b, 0, 0) < 0.6 ? 3 : 0);
      for (let i = 0; i < n; i++) if (i !== a && i !== b && near(a, b, x[i], y[i]) < 0.45) mess += 2;
      for (const [c, d] of springs.slice(k + 1)) if (a !== c && a !== d && b !== c && b !== d && turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b)) mess += 1.5;
    });
    return { x, y, mess };
  };
  const layout = (people, list, { size = 64, ratio = 1 } = {}) => {
    const sx = size + 34, sy = size + 44, n = people.length, at = new Map(people.map((p, i) => [p.id, i]));
    if (!n) return { points: [], box: { x: -sx, y: -sy, w: sx * 2, h: sy * 2 } };
    const wide = Math.sqrt(Math.min(2.2, Math.max(0.45, ratio * sy / sx))), springs = list.filter(it => at.has(it.a) && at.has(it.b)).map(it => [at.get(it.a), at.get(it.b), it.why[0] === 'turma' ? 0.7 : 1]);
    // Começa em volta do sol, com cada pedaço do céu na sua fatia. Com pouca gente dá tempo de tentar vários jeitos e ficar com o mais limpo.
    const order = islands(know(people, list)).flat().map(id => [at.get(id), dice(id)]), tries = !springs.length ? 1 : n <= 16 ? 14 : n <= 40 ? 5 : 1;
    let best = null; for (let t = 0; t < tries; t++) { const it = arrange(n, order, springs, wide, t); if (!best || it.mess < best.mess - 1e-9) best = it; }
    const { x, y } = best;
    const points = people.map((p, i) => ({ id: p.id, x: Math.round(x[i] * sx), y: Math.round(y[i] * sy) })), xs = [0, ...points.map(p => p.x)], ys = [0, ...points.map(p => p.y)], left = Math.min(...xs) - sx / 2, top = Math.min(...ys) - sy / 2;
    return { points, box: { x: left, y: top, w: Math.max(...xs) + sx / 2 - left, h: Math.max(...ys) + sy / 2 + 8 - top } };
  };
  // O fio faz uma barriguinha pra fora, pra não passar por cima de você (0, 0). Devolve o ponto que puxa a curva.
  const bow = (ax, ay, bx, by, size) => {
    const vx = bx - ax, vy = by - ay, len = Math.hypot(vx, vy) || 1, mx = (ax + bx) / 2, my = (ay + by) / 2, t = Math.max(0, Math.min(1, -(ax * vx + ay * vy) / (len * len))), near = Math.hypot(ax + vx * t, ay + vy * t), side = mx * -vy + my * vx < 0 ? -1 : 1;
    const out = len * 0.1 + (t > 0.08 && t < 0.92 ? Math.max(0, size * 0.95 - near) * 2 : 0);
    return [mx - vy / len * side * out, my + vx / len * side * out];
  };
  // ---------- o céu com fundo ----------
  // Quem está mais perto e quem está mais longe, em volta do sol: girando, ninguém vai muito além da largura do céu. A constelação fica junta.
  const deep = (points, group, reach) => {
    const order = [...points].sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1)), clubs = [...new Set(order.map(q => group(q.id) || q.id))], step = i => (i * 0.6180339887 + 0.21) % 1 * 2 - 1;
    return new Map(order.map((q, i) => { const g = group(q.id), room = Math.max(reach * 0.75, Math.sqrt(Math.max(0, reach * reach - q.x * q.x))), u = g ? step(clubs.indexOf(g)) * 0.7 + step(i) * 0.3 : step(clubs.indexOf(q.id)); return [q.id, (u < 0 ? -1 : 1) * (0.3 + Math.abs(u) * 0.7) * room]; }));
  };
  // Onde um ponto do céu aparece na tela depois de girar. how: 0 é o mapa plano, 1 é o céu inteiro com fundo. Volta [x, y, tamanho].
  const orbit = (x, y, z, reach, yaw, pitch, how = 1) => {
    const Z = z * how, c = Math.cos(yaw), s = Math.sin(yaw), D = Z * c - x * s, cp = Math.cos(pitch), sp = Math.sin(pitch), far = reach * 3, f = far / (far + (y * sp + D * cp) * how);
    return [(x * c + Z * s) * f, (y * cp - D * sp) * f, f];
  };
  // O giro que traz alguém pra frente, e o que põe duas pessoas lado a lado, sempre pelo caminho mais curto a partir de agora.
  const short = (to, from) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const front = (q, from = 0) => short(Math.atan2(q.x, -q.z), from);
  const abreast = (a, b, from = 0) => { const yaw = Math.atan2(b.z - a.z, b.x - a.x), depth = q => q.z * Math.cos(yaw) - q.x * Math.sin(yaw); return short(depth(a) + depth(b) > 0 ? yaw + Math.PI : yaw, from); };

  // Passeios que valem a pena. Cada um: { key, trail } ou { key, on, ends }.
  // longe: os dois amigos mais distantes do céu, com quem está no meio. elo: quem liga dois pedaços que sem essa pessoa nem se conheceriam. fila: quem trouxe quem, do primeiro ao último.
  const TOURED = 120;
  const tours = people => {
    const map = know(people), ids = [...map.keys()], out = [];
    const flood = (from, skip) => { const far = new Map([[from, 0]]), line = [from]; for (const id of line) for (const next of map.get(id).keys()) if (next !== skip && !far.has(next)) { far.set(next, far.get(id) + 1); line.push(next); } return { line, end: line.at(-1), hops: far.get(line.at(-1)) }; };
    let long = null;
    for (const id of ids.slice(0, TOURED)) { const { end, hops } = flood(id); if (hops > (long?.hops || 2)) long = { from: id, end, hops }; }
    if (long) out.push({ key: 'longe', trail: path(map, long.from, long.end) });
    let knot = null;
    for (const id of ids.filter(q => map.get(q).size > 1).slice(0, TOURED)) {
      const sides = [], seen = new Set(); for (const next of map.get(id).keys()) if (!seen.has(next)) { const { line } = flood(next, id); line.forEach(q => seen.add(q)); sides.push({ next, n: line.length }); }
      sides.sort((a, b) => b.n - a.n);
      if (sides.length > 1) { const pairs = sides[0].n * sides[1].n; if (pairs > (knot?.pairs || 1)) knot = { pairs, on: id, ends: [sides[0].next, sides[1].next] }; }
    }
    if (knot) out.push({ key: 'elo', on: knot.on, ends: knot.ends });
    const line = people.map(p => origin(people, p.id).reverse()).filter(q => q.every((id, i) => !i || map.get(id).has(q[i - 1]))).reduce((a, b) => (b.length > a.length ? b : a), []);
    if (line.length > 2 && line.join() !== out[0]?.trail?.join()) out.push({ key: 'fila', trail: line });
    return out;
  };
  return { wonder, tours, deep, orbit, front, abreast, clean, key, web, know, path, circle, islands, linked, tie, cut, KINS, kinOf, kinClean, fromMoon, bind, met, origin, brought, hosts, by, story, huddles, layout, bow };
})();
if (typeof module !== 'undefined') module.exports = Fios;
