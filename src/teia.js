// A tela dos Fios do céu: planetas que balançam, fios de luz desenhados por baixo, arrastar, aproximar e voar até alguém.
// Aqui mora só o movimento. Quem conhece quem vem de fios.js; o que está escrito nos cartões, de app.js.
const Teia = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // root: a seção, com um canvas, .fio-field, e um [data-fio] por pessoa. air: quanto do alto e de baixo é do título e do cartão.
  const start = (root, { size, points, box, list, people, still = false, deep = false, air = () => [130, 90], onTap = () => {}, onFree = () => {} }) => {
    const pen = root.querySelector('canvas').getContext('2d'), field = root.querySelector('.fio-field'), sun = root.querySelector('.sun');
    const spots = new Map(points.map((q, i) => [q.id, { ...q, tx: q.x, ty: q.y, in: 1, turn: 0, seed: i * 1.7, el: field.querySelector(`[data-fio="${q.id}"]`), ...people.get(q.id) }]));
    const cam = { x: 0, y: 0, k: 1 }, goal = { x: 0, y: 0, k: 1 };
    let w = 0, h = 0, fit = 1, frame = 0, last = 0, seen = true, dead = false, look = { on: null, near: new Set(), far: new Set(), trail: [], keys: new Set(), soft: new Set(), fans: [], link: false }, chain = [], moved = false, free = false, sparks = [], signs = new Map(), hop = 0, breath = 0, clock = 0, cast = null;
    // O giro. depth: 0 é o mapa plano, 1 é o céu com fundo. aim: pra onde está virando sozinho, ou null.
    let depth = 0, yaw = 0, pitch = 0, tilt = 0.16, aim = null, speed = 0, reach = 1, ball = box;
    const DUST = Array.from({ length: 90 }, (_, i) => { const a = i * 2.39996, r = 1.15 + (i * 0.618 % 1) * 1.3; return [Math.cos(a) * r, ((i * 0.7548 % 1) - 0.5) * 3.4, Math.sin(a) * r, 0.7 + (i * 0.33 % 1) * 1.3]; });
    const sound = () => {
      const qs = [...spots.values()]; reach = Math.max(size * 1.6, ...qs.map(q => Math.hypot(q.tx, size * 0.6)));
      const z = Fios.deep(qs.map(q => ({ id: q.id, x: q.tx, y: q.ty })), id => spots.get(id).group, reach); for (const q of qs) q.z = z.get(q.id);
      // A volta inteira, em fatias: até onde o céu chega pra cada lado enquanto gira.
      let side = size, up = -size, low = size; for (let i = 0; i < 16; i++) for (const q of qs) { const [x, y, f] = Fios.orbit(q.tx, q.ty, q.z, reach, i / 16 * TAU, 0.16), r = size * 0.62 * f; side = Math.max(side, Math.abs(x) + r); up = Math.min(up, y - r - 14); low = Math.max(low, y + r + 20); }
      ball = { x: -side, y: up, w: side * 2, h: low - up };
    };
    // O lugar de alguém no desenho depois de tudo parar de girar.
    const rest = q => (deep ? Fios.orbit(q.tx, q.ty, q.z, reach, aim ?? yaw, tilt) : [q.tx, q.ty, 1]);

    const measure = () => {
      const r = root.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width) return;
      w = r.width; h = r.height; pen.canvas.width = Math.round(w * dpr); pen.canvas.height = Math.round(h * dpr); pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // O enquadramento que mostra um pedaço do mundo inteiro, sem passar por baixo do título nem do cartão.
    const frameOf = (b, most = 1.15) => { const [top, foot, side = 0] = air(), k = clamp(Math.min((w - 20 - side) / b.w, (h - top - foot) / b.h), 0.16, most); return { k, x: b.x + b.w / 2 - side / 2 / k, y: b.y + b.h / 2 - (top - foot) / 2 / k }; };
    const all = () => frameOf(deep ? ball : box);
    const go = (to, now = still) => { Object.assign(goal, to); if (now) Object.assign(cam, goal); touchy(); wake(); };
    // Com tudo na tela, o dedo ainda rola a página pra cima e pra baixo. De perto, ele anda pelo céu.
    const touchy = () => { root.style.touchAction = goal.k > fit * 1.06 ? 'none' : 'pan-y'; root.classList.toggle('close', goal.k > fit * 1.06); };
    const around = ids => { const qs = ids.map(id => spots.get(id)).filter(Boolean).map(rest), xs = qs.map(q => q[0]), ys = qs.map(q => q[1]), sx = size / 2 + 24, x = Math.min(...xs) - sx, y = Math.min(...ys) - sx; return { x, y, w: Math.max(...xs) + sx - x, h: Math.max(...ys) + sx + 22 - y }; };
    const refit = now => { fit = all().k; if ((look.on || look.fans.length) && !look.link) fly(now); else go(all(), now); };
    // Quem gosta da mesma coisa: uma linha que passa por todo mundo pelo caminho mais curto. Quem já se conhece não precisa dela.
    const string = () => {
      const left = look.fans.map(id => spots.get(id)).filter(Boolean), done = left.splice(0, 1), out = [];
      while (left.length) { let best = null; for (const a of done) for (const b of left) { const d = look.keys.has(Fios.key(a.id, b.id)) ? 0 : Math.hypot(a.tx - b.tx, a.ty - b.ty); if (!best || d < best.d) best = { a, b, d }; } done.push(best.b); left.splice(left.indexOf(best.b), 1); if (best.d) out.push([best.a, best.b]); }
      return out;
    };
    const fly = now => {
      if (deep && !look.on) { go(all(), now); return; }
      const ids = look.fans.length ? look.fans : look.trail.length ? look.trail : [look.on, ...look.near, ...(spots.size > 14 && look.near.size ? [] : look.far)];
      // Com fundo, o céu vira até quem você tocou ficar na frente. No caminho entre dois, as pontas ficam lado a lado.
      if (deep) { const ends = look.trail.length > 1 && [look.trail[0], look.trail.at(-1)].map(id => spots.get(id)), at = q => ({ x: q.tx, z: q.z }); aim = ends ? Fios.abreast(at(ends[0]), at(ends[1]), yaw) : Fios.front(at(spots.get(look.on)), yaw); speed = 0; }
      const wide = deep ? frameOf(around([...spots.keys()])) : all(), close = frameOf(around(ids), Math.max(1.05, wide.k));
      // Se já dá pra ver todo mundo direito, a câmera nem se mexe tanto.
      go(close.k > wide.k * 1.12 ? close : { ...wide }, now);
    };

    const wake = () => { if (!frame && !dead && seen && !document.hidden) { last = 0; frame = requestAnimationFrame(draw); } };
    const place = q => [w / 2 + (q.px - cam.x) * cam.k, h / 2 + (q.py - cam.y) * cam.k];
    const bow = (a, b) => { const [x, y] = Fios.bow(a.px, a.py, b.px, b.py, size); return [w / 2 + (x - cam.x) * cam.k, h / 2 + (y - cam.y) * cam.k]; };
    const curve = (a, b) => { const [ax, ay] = place(a), [bx, by] = place(b), [cx, cy] = bow(a, b); return { ax, ay, bx, by, cx, cy }; };
    const stroke = (c, color, width, alpha, dash) => { pen.globalAlpha = alpha; pen.strokeStyle = color; pen.lineWidth = width; pen.setLineDash(dash || []); pen.beginPath(); pen.moveTo(c.ax, c.ay); pen.quadraticCurveTo(c.cx, c.cy, c.bx, c.by); pen.stroke(); };
    const along = (c, t) => { const u = 1 - t; return [u * u * c.ax + 2 * u * t * c.cx + t * t * c.bx, u * u * c.ay + 2 * u * t * c.cy + t * t * c.by]; };

    // Um fio que ainda está crescendo, da ponta de quem chegou primeiro.
    const partly = (c, t, flip) => { const e = flip ? { ax: c.bx, ay: c.by, bx: c.ax, by: c.ay, cx: c.cx, cy: c.cy } : c, [bx, by] = along(e, t); return { ax: e.ax, ay: e.ay, bx, by, cx: e.ax + (e.cx - e.ax) * t, cy: e.ay + (e.cy - e.ay) * t }; };
    const pop = t => (t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);

    const paint = () => {
      pen.clearRect(0, 0, w, h); pen.lineCap = 'round';
      const lit = !!look.on || look.fans.length > 0, k = cam.k, thick = clamp(k, 0.55, 1.2), me = { px: 0, py: 0 };
      if (depth > 0) { pen.fillStyle = '#fff'; for (const [x, y, z, r] of DUST) { const [px, py, f] = Fios.orbit(x * reach, y * reach, z * reach, reach, yaw, pitch, depth), [sx, sy] = place({ px, py }); if (f < 0 || f > 2.4) continue; pen.globalAlpha = depth * clamp((f - 0.45) * 0.9, 0.08, 0.75); pen.beginPath(); pen.arc(sx, sy, r * f, 0, TAU); pen.fill(); } }
      // Neblina de cada constelação, com o nome por cima.
      const clubs = new Map();
      for (const q of spots.values()) if (q.group && q.in > 0) { if (!clubs.has(q.group)) clubs.set(q.group, []); clubs.get(q.group).push(q); }
      pen.setLineDash([]);
      for (const [name, qs] of clubs) {
        const hue = qs[0].hue, dim = lit && !qs.some(q => q.id === look.on || look.near.has(q.id) || look.trail.includes(q.id));
        for (const q of qs) { const [x, y] = place(q), r = size * 1.55 * k * q.f * Math.max(0.1, q.in), g = pen.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `hsl(${hue} 90% 80% / .34)`); g.addColorStop(1, `hsl(${hue} 90% 80% / 0)`); pen.globalAlpha = (dim ? 0.35 : 1) * q.haze; pen.fillStyle = g; pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill(); }
      }
      // Você e cada um: um raiozinho do sol, mais claro com quem anda por perto.
      for (const q of spots.values()) if (q.in > 0) { const [x, y] = place(q), [sx, sy] = place(me); pen.globalAlpha = q.in * q.haze * (0.12 + q.fresh * 0.26) * (lit ? 0.4 : 1); pen.strokeStyle = '#fff3c4'; pen.lineWidth = 1.4 * thick; pen.setLineDash([1, 7]); pen.beginPath(); pen.moveTo(sx, sy); pen.lineTo(x, y); pen.stroke(); }
      const wide = thick;
      for (const it of list) {
        const a = spots.get(it.a), b = spots.get(it.b); if (!a || !b || it.len === 0) continue;
        const whole = curve(a, b), c = it.len < 1 ? partly(whole, it.len, b.turn < a.turn) : whole, strong = it.why[0] !== 'turma', on = look.keys.has(it.key), soft = look.soft.has(it.key), mist = (a.haze + b.haze) / 2, thick = wide * (a.f + b.f) / 2;
        if (on) { stroke(c, '#ffd257', 9 * thick, 0.28); stroke(c, '#fff0b8', 3.4 * thick, 1); }
        else if (soft) stroke(c, '#ffc2dc', 2.6 * thick, 0.9, [1, 7]);
        else if (strong) { stroke(c, '#ffe9b0', 6 * thick, (lit ? 0.04 : 0.16) * mist); stroke(c, '#fff6dc', 2 * thick, (lit ? 0.16 : 0.85) * mist); }
        else { stroke(c, '#fff', 5 * thick, (lit ? 0.03 : 0.12) * mist); stroke(c, '#fff', 2 * thick, (lit ? 0.16 : 0.75) * mist); }
      }
      // O laço de cada fio, numa plaquinha no meio dele. De longe, elas somem pra não virar confete.
      if (k > 0.36) for (const it of list) {
        const icon = Fios.kinOf(it.kin)?.icon, a = spots.get(it.a), b = spots.get(it.b); if (!icon || !a || !b || it.len < 1) continue;
        const on = look.keys.has(it.key), [x, y] = along(curve(a, b), 0.5), r = clamp(12 * k * (a.f + b.f) / 2, 7, 14) * (on ? 1.2 : 1);
        pen.setLineDash([]); pen.globalAlpha = (on ? 1 : lit ? 0.25 : 0.95) * (on ? 1 : (a.haze + b.haze) / 2); pen.fillStyle = '#fffaf0'; pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill();
        pen.fillStyle = '#35226b'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `${r * 1.15}px system-ui, sans-serif`; pen.fillText(icon, x, y + r * 0.08);
      }
      for (const [a, b] of chain) { const [ax, ay] = place(a), [bx, by] = place(b), c = { ax, ay, bx, by, cx: (ax + bx) / 2, cy: (ay + by) / 2 }; stroke(c, '#7fdcff', 7 * thick, 0.22); stroke(c, '#d6f6ff', Math.max(3, 3.6 * thick), 1, [0.5, 8]); }
      pen.setLineDash([]);
      // As luas: giram devagar em volta de quem é delas. Os nomes ficam no cartão.
      for (const q of spots.values()) if (q.moons?.length && q.in > 0.6) {
        const [x, y] = place(q), on = look.on === q.id, dim = lit && !on && !look.near.has(q.id) && !look.far.has(q.id), R = size * (on ? 0.86 : 0.7) * clamp(k, 0.42, 1.25) * q.f, r = clamp(size * 0.085 * k * q.f, 2.6, 8) * (on ? 1.5 : 1);
        q.moons.forEach((m, i) => {
          const a = (still ? 0 : clock * 0.22) + q.seed + i / q.moons.length * TAU, mx = x + Math.cos(a) * R, my = y + Math.sin(a) * R * 0.82;
          pen.globalAlpha = (dim ? 0.3 : 1) * q.haze; pen.fillStyle = `hsl(${m.hue} 85% 86%)`; pen.strokeStyle = 'rgb(60 30 100 / .35)'; pen.lineWidth = 1; pen.beginPath(); pen.arc(mx, my, r, 0, TAU); pen.fill(); pen.stroke();
          pen.fillStyle = `hsl(${m.hue} 60% 74%)`; pen.beginPath(); pen.arc(mx - r * 0.35, my - r * 0.3, r * 0.24, 0, TAU); pen.arc(mx + r * 0.4, my + r * 0.35, r * 0.18, 0, TAU); pen.fill();
        });
      }
      // Recadinhos de luz correndo pelos fios.
      for (const s of sparks) { const a = spots.get(s.from), b = spots.get(s.to); if (!a || !b) continue; const [x, y] = along(curve(a, b), s.t), R = (s.hop === undefined ? 9 : 15) * thick, g = pen.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgb(255 236 170 / .8)'); g.addColorStop(1, 'rgb(255 214 120 / 0)'); pen.globalAlpha = s.hop === undefined ? Math.sin(s.t * Math.PI) : 1; pen.fillStyle = g; pen.beginPath(); pen.arc(x, y, R, 0, TAU); pen.fill(); }
      if (k > 0.42) {
        pen.textAlign = 'center'; pen.textBaseline = 'alphabetic'; const tall = clamp(19 * k, 11.5, 14); pen.font = `600 ${tall}px Fredoka, ui-rounded, system-ui, sans-serif`;
        const said = [];
        for (const [name, qs] of clubs) {
          const text = `✦ ${name}`, half = pen.measureText(text).width / 2, over = (q, dx = 0) => { const [ox, oy] = place(q); return { high: q, dx, x: clamp(ox + dx * half, half + 8, w - half - 8), y: oy - size * 0.62 * clamp(k, 0.42, 1.25) * q.f }; };
          // No mapa plano o nome fica em cima do planeta mais alto, um tico pro lado, ou no seguinte, se ali ele cobre o nome de alguém. Só muda de lugar quando precisa.
          const [hx, hy] = place({ px: 0, py: 0 }), glow = 24 * clamp(k, 0.42, 1.25);
          const hides = c => (Math.abs(hx - c.x) < half + glow && Math.abs(hy - c.y + tall / 2) < glow + tall) || [...spots.values()].some(q => { if (q === c.high || !q.in) return false; const [px, py] = place(q), r = size * 0.45 * clamp(k, 0.42, 1.25) * q.f, tag = clamp(k * 34, 15, 26); return Math.abs(px - c.x) < half + Math.max(r, tag) && c.y > py - r && c.y - tall < py + r + tag * 0.8; });
          const tops = [...qs].sort((a, b) => a.py - b.py).slice(0, 6), was = signs.get(name), kept = was && tops.find(q => q.id === was.id), spot = (depth > 0 ? [] : [...(kept ? [over(kept, was.dx)] : []), ...tops.flatMap(q => [0, -0.6, 0.6].map(dx => over(q, dx)))]).find(c => !hides(c)) || over(tops[0]), { high, x, y } = spot; signs.set(name, { id: high.id, dx: spot.dx });
          // Girando, um nome pode passar por cima do outro, ou por trás de um planeta: aí ele espera a vez.
          if (said.some(s => Math.abs(s.x - x) < s.half + half + 6 && Math.abs(s.y - y) < 17)) continue; said.push({ x, y, half });
          if (depth > 0 && [...spots.values()].some(q => { if (q === high || !q.in) return false; const [px, py] = place(q), r = size * 0.45 * clamp(k, 0.42, 1.25) * q.f; return Math.abs(px - x) < half + r && Math.abs(py - y + 5) < r + 6; })) continue;
          pen.globalAlpha = (lit ? 0.45 : 0.95) * high.haze; pen.fillStyle = '#fff'; pen.shadowColor = 'rgb(30 15 70 / .55)'; pen.shadowBlur = 8; pen.fillText(text, x, y); pen.shadowBlur = 0;
        }
      }
      pen.globalAlpha = 1;
    };
    const draw = now => {
      frame = 0; if (dead) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; clock += dt;
      const ease = still ? 1 : 1 - Math.exp(-dt * 7); let busy = false;
      for (const f of ['x', 'y', 'k']) { const d = goal[f] - cam[f]; if (Math.abs(d) > (f === 'k' ? 0.0005 : 0.05)) { cam[f] += d * ease; busy = true; } else cam[f] = goal[f]; }
      const s = clamp(cam.k, 0.42, 1.25); field.style.setProperty('--s', s.toFixed(3)); field.classList.toggle('tiny', cam.k < 0.4);
      const near = (v, to, pace) => { if (Math.abs(to - v) < 0.0015) return to; busy = true; return v + (to - v) * (still ? 1 : 1 - Math.exp(-dt * pace)); };
      depth = near(depth, deep ? 1 : 0, 3.2); pitch = near(pitch, deep ? tilt : 0, 5);
      if (aim !== null) { yaw = near(yaw, aim, 4.2); if (yaw === aim) aim = null; }
      else if (deep && !still && !hands.size) { speed += ((look.on ? 0 : 0.13) - speed) * (1 - Math.exp(-dt * 1.5)); yaw += speed * dt; }
      const turned = depth > 0 || yaw !== 0 || pitch !== 0;
      for (const q of spots.values()) {
        const dx = q.tx - q.x, dy = q.ty - q.y; if (Math.abs(dx) + Math.abs(dy) > 0.1) { q.x += dx * ease * 0.6; q.y += dy * ease * 0.6; busy = true; } else { q.x = q.tx; q.y = q.ty; }
        q.px = q.x + (still ? 0 : Math.sin(clock * 0.55 + q.seed) * 3); q.py = q.y + (still ? 0 : Math.cos(clock * 0.7 + q.seed * 1.3) * 4); q.f = q.haze = 1;
        if (turned) { [q.px, q.py, q.f] = Fios.orbit(q.px, q.py, q.z, reach, yaw, pitch, depth); q.haze = 1 - depth * clamp((1.02 - q.f) * 2, 0, 0.55); }
        if (turned || q.back) { q.back = turned; const at = turned ? Math.round(q.f * 100) : '', mist = Math.round(q.haze * 20) / 20; if (at !== q.at) q.el.style.zIndex = q.at = at; if (mist !== q.mist) q.el.style.setProperty('--haze', q.mist = mist); }
        const due = !cast || cast.has(q.id) ? 1 : 0;
        if (q.in !== due) { q.in = still ? due : clamp(q.in + (due > q.in ? 1 : -1) * dt * 2.4, 0, 1); q.el.style.visibility = q.in ? '' : 'hidden'; busy = true; }
        const [x, y] = place(q); q.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(s * q.f * pop(q.in)).toFixed(3)})`;
      }
      const [sx, sy] = place({ px: 0, py: 0 }); sun.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${s.toFixed(3)})`;
      for (const it of list) if (it.len < 1) { const a = spots.get(it.a), b = spots.get(it.b); if (a?.in > 0.55 && b?.in > 0.55) { it.len = still ? 1 : Math.min(1, it.len + dt * 1.7); busy = true; } }
      if (!still) {
        sparks = sparks.filter(q => (q.t += dt * q.speed) < 1);
        // Num caminho, uma luz só vai de ponta a ponta, passando de mão em mão.
        if (look.trail.length > 2 && !cast) { breath -= dt; if (!sparks.some(q => q.hop !== undefined) && breath <= 0) { const i = hop % (look.trail.length - 1); sparks.push({ from: look.trail[i], to: look.trail[i + 1], hop: i, t: 0, speed: 1.5 }); hop = i + 1; if (i === look.trail.length - 2) breath = 1.6; } }
        const paths = look.trail.length > 2 ? [] : look.trail.length > 1 ? look.trail.slice(1).map((b, i) => [look.trail[i], b]) : look.on ? [...look.near].map(b => [look.on, b]) : list.filter(it => it.why[0] !== 'turma' || list.length < 12).map(it => (Math.random() < 0.5 ? [it.a, it.b] : [it.b, it.a]));
        if (paths.length && !cast && sparks.length < 7 && Math.random() < dt * (look.on ? 2.6 : 0.9)) { const [from, to] = paths[Math.floor(Math.random() * paths.length)]; sparks.push({ from, to, t: 0, speed: 0.5 + Math.random() * 0.3 }); }
      }
      paint();
      if ((!still || busy) && seen && !document.hidden) frame = requestAnimationFrame(draw);
    };

    // ---------- dedos ----------
    const hands = new Map(); let pinch = null, grab = null;
    const spot = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const zoomAt = (k, x, y, now) => { k = clamp(k, Math.min(fit, 0.9) * 0.9, 2); const wx = goal.x + (x - w / 2) / goal.k, wy = goal.y + (y - h / 2) / goal.k; go(deep ? { k } : { k, ...leash(wx - (x - w / 2) / k, wy - (y - h / 2) / k) }, now); };
    const leash = (x, y) => ({ x: clamp(x, box.x, box.x + box.w), y: clamp(y, box.y, box.y + box.h) });
    const down = e => {
      if (e.target.closest('.fio-card, .fio-tools, .topics') || (e.pointerType === 'mouse' && e.button)) return;
      hands.set(e.pointerId, spot(e)); moved = false;
      if (hands.size === 1) grab = { at: spot(e), x: goal.x, y: goal.y, yaw, tilt, when: e.timeStamp, last: spot(e)[0] };
      if (hands.size === 2) { const [a, b] = [...hands.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: goal.k }; grab = null; moved = true; }
    };
    const move = e => {
      if (!hands.has(e.pointerId)) return;
      hands.set(e.pointerId, spot(e));
      if (hands.size === 2 && pinch) { const [a, b] = [...hands.values()]; zoomAt(pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true); return; }
      if (!grab) return;
      const [x, y] = spot(e), dx = x - grab.at[0], dy = y - grab.at[1];
      if (!moved && Math.hypot(dx, dy) < 7) return;
      if (!moved) { moved = true; try { root.setPointerCapture(e.pointerId); } catch { /* o dedo já saiu */ } root.classList.add('drag'); if (deep && look.on) go(all()); }
      if (deep) {
        const turn = 1 / (reach * goal.k), gone = Math.max(1, e.timeStamp - grab.when); aim = null; yaw = grab.yaw - dx * turn; tilt = clamp(grab.tilt + dy * turn, -0.42, 0.42); if (still) pitch = tilt;
        speed = clamp(speed * 0.6 - (x - grab.last) * turn / gone * 1000 * 0.4, -3, 3); grab.when = e.timeStamp; grab.last = x; wake(); return;
      }
      go(leash(grab.x - dx / goal.k, grab.y - dy / goal.k), true);
    };
    const up = e => { hands.delete(e.pointerId); if (hands.size < 2) pinch = null; if (hands.size === 1) { const at = [...hands.values()][0]; grab = { at, x: goal.x, y: goal.y, yaw, tilt, when: e.timeStamp, last: at[0] }; } if (!hands.size) { if (!moved || (grab && e.timeStamp - grab.when > 90)) speed = 0; grab = null; root.classList.remove('drag'); if (moved) setTimeout(() => { moved = false; }, 0); } };
    const click = e => {
      if (moved) { e.preventDefault(); e.stopPropagation(); return; }
      const hit = e.target.closest('[data-fio]'); if (hit) { e.preventDefault(); onTap(hit.dataset.fio); return; }
      if (!e.target.closest('.fio-card, .fio-tools, .topics, a, button')) onFree();
    };
    const wheel = e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const [x, y] = spot(e); zoomAt(goal.k * Math.exp(-e.deltaY * 0.01), x, y, true); };
    // De teclado: o planeta com foco nunca fica fora da tela.
    const focus = e => { const q = spots.get(e.target.closest?.('[data-fio]')?.dataset.fio); if (!q || !e.target.matches(':focus-visible')) return; if (deep) { aim = Fios.front({ x: q.tx, z: q.z }, yaw); speed = 0; wake(); return; } const x = w / 2 + (q.tx - goal.x) * goal.k, y = h / 2 + (q.ty - goal.y) * goal.k, [top, foot] = air(); if (x < 40 || x > w - 40 || y < top || y > h - foot) go({ x: q.tx, y: q.ty }); };
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('click', click, true); root.addEventListener('wheel', wheel, { passive: false }); root.addEventListener('focusin', focus);
    const size2 = new ResizeObserver(() => { const [pw, ph] = [w, h]; measure(); if (w !== pw || h !== ph) refit(true); }), eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }), awake = () => wake();
    size2.observe(root); eye.observe(root); document.addEventListener('visibilitychange', awake);
    measure(); sound(); if (deep) { depth = 1; pitch = tilt; } refit(true); if (!still && !document.hidden) { cam.k = goal.k * 0.82; wake(); } else draw(0);

    return {
      // next: { on, near, far, trail, keys, soft, fans, link }, quem está aceso agora.
      show: (next, { stay = false } = {}) => { look = { ...look, ...next }; chain = string(); sparks = []; hop = 0; breath = 0.6; if (!stay) ((look.on || look.fans.length) && !look.link ? fly() : go(all())); wake(); if (still) paint(); },
      threads: next => { list = next; wake(); if (still) paint(); },
      settle: (next, b) => { box = b; for (const q of next) { const it = spots.get(q.id); if (it) { it.tx = q.x; it.ty = q.y; } } sound(); fit = all().k; if (still) wake(); },
      // A turma chegando: ids na ordem de chegada, só com quem já está no céu. fresh: começa do céu vazio. null: todo mundo de volta.
      cast: (ids, fresh = false) => {
        cast = ids && new Set(ids); (ids || []).forEach((id, i) => { const q = spots.get(id); if (q) q.turn = i; });
        if (fresh) { sparks = []; for (const q of spots.values()) { q.in = 0; q.turn = 1e6; q.el.style.visibility = 'hidden'; } for (const it of list) it.len = 0; }
        wake();
      },
      zoom: by => zoomAt(goal.k * by, w / 2, h / 2),
      home: () => go(all()),
      // Vira o mapa plano num céu que gira, e de volta.
      spin: on => { deep = on; speed = 0; aim = on ? null : 0; if (!on) yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); tilt = 0.16; refit(); wake(); },
      refit: () => refit(),
      stop: () => { dead = true; cancelAnimationFrame(frame); size2.disconnect(); eye.disconnect(); document.removeEventListener('visibilitychange', awake); },
      get at() { return { ...cam, fit, w, h }; },
    };
  };
  return { start };
})();
