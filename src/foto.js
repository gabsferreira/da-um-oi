// O postal do céu: todos os mundins e os fios entre eles numa imagem só. Aqui mora onde cada um fica no cartão e como tudo é pintado.
const Foto = (() => {
  const W = 1080, MAX = 48, SIZE = 64, FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';
  // O pedaço do cartão que é do céu, sem a moldura e sem as nuvens da frase, e o lugar do carimbo.
  const AREA = { x: 58, y: 78, w: 964, h: 890 }, STAMP = { x: 84, y: 84, w: 256, h: 184 };
  const RATIO = AREA.w / AREA.h, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GROW = 0.66, TAG = r => clamp(r * 0.44, 17, 32);
  const gap = (q, box) => Math.hypot(q.x - clamp(q.x, box.x, box.x + box.w), q.y - clamp(q.y, box.y, box.y + box.h));

  // points: onde cada um mora no mapa (fios.js), com você em 0, 0. Devolve { spots, sun, r, k } no tamanho do cartão.
  // O céu pode girar e virar no espelho: fica o jeito em que os planetas saem maiores sem ninguém sentar em cima do carimbo. Se não tiver jeito, todo mundo desce um pouco.
  const place = points => {
    const fit = (flip, turn, area) => {
      const c = Math.cos(turn), s = Math.sin(turn), qs = [{ x: 0, y: 0 }, ...points].map(q => ({ ...q, x: (q.x * c - q.y * s) * flip, y: q.x * s + q.y * c })), xs = qs.map(q => q.x), ys = qs.map(q => q.y), left = Math.min(...xs), top = Math.min(...ys), wide = Math.max(...xs) - left, tall = Math.max(...ys) - top;
      // O nome mora embaixo do planeta e pede um espaço que quase não encolhe.
      let k = 3.4; for (let i = 0; i < 40; i++) { const r = SIZE * GROW * k, tag = TAG(r) * 1.7; if (wide * k + r * 2.3 <= area.w && tall * k + r * 2.1 + tag <= area.h && r <= 118) break; k *= 0.94; }
      const r = SIZE * GROW * k, tag = TAG(r) * 1.7, ox = area.x + (area.w - wide * k) / 2 - left * k, oy = area.y + (area.h - tall * k - tag) / 2 - top * k;
      const [sun, ...spots] = qs.map(q => ({ ...q, x: ox + q.x * k, y: oy + q.y * k }));
      return { spots, sun, r, k, free: Math.min(...[sun, ...spots].map(q => gap(q, STAMP) - r)) };
    };
    const tries = Array.from({ length: 48 }, (_, i) => fit(i % 2 ? -1 : 1, Math.floor(i / 2) * Math.PI / 12, AREA));
    const down = STAMP.y + STAMP.h - AREA.y - 8, low = [0, 6, 12, 18].map(i => fit(1, i * Math.PI / 12, { ...AREA, y: AREA.y + down, h: AREA.h - down }));
    // Encostar de leve no carimbo é melhor do que todo mundo ficar miudinho. Empatou, fica o mais parecido com o mapa.
    return [...tries.filter(t => t.free >= -t.r * 0.1), ...low].reduce((a, b) => (b.r > a.r * 1.04 ? b : a));
  };

  // O mesmo céu girando em volta do sol, pro vídeo. Devolve turn(yaw, how): how vai de 0, que é a foto, a 1, que é o céu com fundo. Ninguém sai da moldura em nenhum ponto da volta.
  const PITCH = 0.16;
  const carousel = (at, group, { deep, orbit }) => {
    const { spots, sun, r } = at, flat = spots.map(q => ({ id: q.id, x: q.x - sun.x, y: q.y - sun.y })), reach = Math.max(r * 2, ...flat.map(q => Math.abs(q.x))), z = deep(flat, group, reach);
    // O eixo da volta é o sol, então ele desliza pro meio do céu enquanto tudo começa a girar.
    let side = r, up = r, down = r;
    for (let i = 0; i < 48; i++) for (const q of flat) {
      const [x, y, f] = orbit(q.x, q.y, z.get(q.id), reach, i / 48 * Math.PI * 2, PITCH), R = r * f * 1.12;
      side = Math.max(side, Math.abs(x) + R); up = Math.max(up, R - y); down = Math.max(down, y + r * f * 0.96 + TAG(r * f) * 1.5);
    }
    const fit = Math.min(1, AREA.w / 2 / side, AREA.h / (up + down)), mid = { x: AREA.x + AREA.w / 2, y: AREA.y + (AREA.h - (up + down) * fit) / 2 + up * fit };
    return (yaw, how) => {
      const m = 1 + (fit - 1) * how, axis = { ...sun, x: sun.x + (mid.x - sun.x) * how, y: sun.y + (mid.y - sun.y) * how };
      return { ...at, sun: axis, r: r * m, k: at.k * m, deep: true, spots: flat.map(q => { const [x, y, f] = orbit(q.x, q.y, z.get(q.id), reach, yaw, PITCH * how, how); return { id: q.id, x: axis.x + x * m, y: axis.y + y * m, f }; }) };
    };
  };

  // Os momentos do vídeo: a foto parada, uma volta inteira, a foto parada de novo. O fim encaixa no começo. at(ms) devolve [giro, fundo].
  const REST = 700, TURN = 8200, REEL = REST * 2 + TURN, RAMP = 0.2, SOFT = v => v * v * (3 - 2 * v);
  const moment = ms => {
    const u = clamp((ms - REST) / TURN, 0, 1), a = 2 * RAMP * (1 - RAMP), part = u < RAMP ? u * u / a : u > 1 - RAMP ? 1 - (1 - u) ** 2 / a : (u - RAMP / 2) / (1 - RAMP);
    return [part * Math.PI * 2, SOFT(clamp(Math.min(u, 1 - u) * 5, 0, 1))];
  };

  const lines = (n, threads) => ['Um amigo puxa o outro', 'Todo mundo que eu gosto, no mesmo céu', 'Esse é o meu céu', 'Que sorte ter essa gente por perto', ...(n > 1 && threads > 1 ? [`${n} mundins, ${threads} fios`] : []), 'Tem lugar pra mais gente aqui'];

  // who: [{ id, name, initials, tone, image, group, hue, moons }], na ordem de spots. bow: a barriguinha do fio (fios.js). names: se os nomes aparecem.
  const paint = (pen, { w, h, who, list, at, bow, names = true, rest = 0 }) => {
    const s = w / W, { spots, sun, r, k } = at, by = new Map(spots.map(q => [q.id, q])), thick = clamp(r / 60, 0.6, 1.5);
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, w, h); pen.setTransform(s, 0, 0, s, 0, 0); pen.lineCap = 'round'; pen.lineJoin = 'round';
    const disc = (x, y, q, fill) => { pen.fillStyle = fill; pen.beginPath(); pen.arc(x, y, q, 0, 7); pen.fill(); };
    const glow = (x, y, from, to, on, off) => { const g = pen.createRadialGradient(x, y, from, x, y, to); g.addColorStop(0, on); g.addColorStop(1, off); disc(x, y, to, g); };
    const R = q => r * (q.f || 1);
    who.forEach((p, i) => { if (p.group) glow(spots[i].x, spots[i].y, 0, R(spots[i]) * 2.5, `hsl(${p.hue} 90% 80% / .36)`, `hsl(${p.hue} 90% 80% / 0)`); });
    pen.strokeStyle = 'rgba(255,243,196,.5)'; pen.lineWidth = 2.2 * thick; pen.setLineDash([1, 10]);
    for (const q of spots) { pen.beginPath(); pen.moveTo(sun.x, sun.y); pen.lineTo(q.x, q.y); pen.stroke(); }
    pen.setLineDash([]);
    for (const it of list) {
      const a = by.get(it.a), b = by.get(it.b); if (!a || !b) continue;
      const [cx, cy] = bow((a.x - sun.x) / k, (a.y - sun.y) / k, (b.x - sun.x) / k, (b.y - sun.y) / k, SIZE), strong = it.why[0] !== 'turma';
      for (const [color, width] of [[strong ? 'rgba(255,226,150,.3)' : 'rgba(255,255,255,.22)', 11], [strong ? '#fff0b8' : '#fff', 4]]) { pen.strokeStyle = color; pen.lineWidth = width * thick * ((a.f || 1) + (b.f || 1)) / 2; pen.beginPath(); pen.moveTo(a.x, a.y); pen.quadraticCurveTo(sun.x + cx * k, sun.y + cy * k, b.x, b.y); pen.stroke(); }
    }
    // Quem manda o postal é o sol.
    const drawSun = () => {
    const sr = r * 0.8; glow(sun.x, sun.y, sr * 0.7, sr * 1.9, 'rgba(255,226,130,.75)', 'rgba(255,226,130,0)'); disc(sun.x, sun.y, sr, '#ffcf5c');
    for (const x of [-1, 1]) { disc(sun.x + x * sr * 0.3, sun.y - sr * 0.16, sr * 0.085, '#5b3411'); disc(sun.x + x * sr * 0.54, sun.y + sr * 0.08, sr * 0.13, 'rgba(255,120,110,.5)'); }
    pen.strokeStyle = '#5b3411'; pen.lineWidth = sr * 0.075; pen.beginPath(); pen.arc(sun.x, sun.y, sr * 0.2, 0.35, Math.PI - 0.35); pen.stroke();
    pen.fillStyle = '#5b3411'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `600 ${sr * 0.36}px ${FONT}`; pen.fillText('eu', sun.x, sun.y + sr * 0.54);
    };
    const planet = ({ initials, tone, image, moons = [] }, i) => {
      const { x, y } = spots[i], r = R(spots[i]);
      glow(x, y, r * 0.5, r * 1.25, 'rgba(255,244,222,.42)', 'rgba(255,244,222,0)');
      if (image) { const q = r * 1.12; pen.drawImage(image, x - q, y - q, q * 2, q * 2); } else { const q = r * 0.76; disc(x, y, q, tone); pen.fillStyle = '#2b1c3f'; pen.font = `600 ${q * 0.7}px ${FONT}`; pen.fillText(initials, x, y + q * 0.05); }
      moons.slice(0, 5).forEach((hue, j) => { const a = -0.9 + j * 0.62, mx = x + Math.cos(a) * r * 1.06, my = y + Math.sin(a) * r * 1.0, q = clamp(r * 0.12, 5, 13); disc(mx, my, q, `hsl(${hue} 85% 86%)`); disc(mx - q * 0.35, my - q * 0.3, q * 0.24, `hsl(${hue} 60% 74%)`); disc(mx + q * 0.4, my + q * 0.35, q * 0.18, `hsl(${hue} 60% 74%)`); });
    };
    const tag = ({ name }, i) => {
      const { x, y } = spots[i], r = R(spots[i]), size = TAG(r), room = r * 2.5; pen.font = `600 ${size}px ${FONT}`;
      let text = name; while (text.length > 3 && pen.measureText(text).width > room - size) text = `${text.replace(/…$/, '').slice(0, -1)}…`;
      const wide = pen.measureText(text).width + size, tall = size * 1.46, top = y + r * 0.96, mid = clamp(x, 44 + wide / 2, W - 44 - wide / 2);
      pen.fillStyle = '#fdf6f1'; pen.beginPath(); pen.roundRect(mid - wide / 2, top, wide, tall, tall / 2); pen.fill();
      pen.fillStyle = '#2b1c3f'; pen.fillText(text, mid, top + tall * 0.53);
    };
    // Na foto, os nomes ficam por cima de todo mundo. Girando, quem está na frente cobre quem está atrás, com nome e tudo.
    if (!at.deep) { drawSun(); who.forEach(planet); if (names) who.forEach(tag); } else {
      const order = who.map((_, i) => i).sort((a, b) => spots[a].f - spots[b].f); let lit = false;
      for (const i of order) { if (!lit && spots[i].f >= 1) { lit = true; drawSun(); } planet(who[i], i); if (names) tag(who[i], i); }
      if (!lit) drawSun();
    }
    if (rest) { pen.fillStyle = '#fff'; pen.textAlign = 'right'; pen.font = `600 32px ${FONT}`; pen.shadowColor = 'rgba(40,20,70,.5)'; pen.shadowBlur = 12; pen.fillText(`e mais ${rest}`, W - 80, 92); pen.shadowBlur = 0; }
  };
  return { MAX, SIZE, RATIO, AREA, STAMP, place, carousel, REEL, moment, lines, paint };
})();
if (typeof module !== 'undefined') module.exports = Foto;
