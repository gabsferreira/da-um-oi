// O postal: uma imagem do mundim de alguém, pronta pra mandar pra própria pessoa.
const Postal = (() => {
  const SIZE = [1080, 1350];
  // Onde o planeta fica dentro do cartão, em partes do tamanho dele.
  const AREA = { cx: 0.5, cy: 0.452, w: 0.95, h: 0.86 };
  const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

  const ALWAYS = n => [`Oi, ${n}! Esse é o seu mundim`, 'Lembrei de você', `Passando pra deixar um oi, ${n}`, 'Bora botar o papo em dia?', `Saudade de você, ${n}`, 'Seu planeta floresceu por aqui', `Que bom ter você por perto, ${n}`];
  const FEASTS = {
    aniversario: n => [`Feliz aniversário, ${n}!`, `Hoje o mundim é todo seu, ${n}`],
    atrasado: n => [`Parabéns atrasado, ${n}!`, `A festa ainda não acabou, ${n}`],
    natal: n => [`Feliz Natal, ${n}!`], anonovo: n => [`Feliz ano novo, ${n}!`], carnaval: n => [`Bom Carnaval, ${n}!`], pascoa: n => [`Feliz Páscoa, ${n}!`],
    junina: n => [`Bora pro arraiá, ${n}?`], amigo: n => [`Feliz Dia do Amigo, ${n}!`], bruxas: n => [`Doces ou travessuras, ${n}?`],
  };
  // when: lista do que está acontecendo hoje, do mais importante pro menos.
  // role: as frases do rolê marcado (role.js). lead põe o rolê na frente até da festa, pra quando o assunto é ele.
  const lines = (name, when = [], role = [], lead = false) => { const feast = when.flatMap(k => (FEASTS[k] ? FEASTS[k](name) : [])); return [...(lead ? [...role, ...feast] : [...feast, ...role]), ...ALWAYS(name)]; };

  // Quebra o texto em linhas de tamanho parecido. width(texto) mede; max é a largura que cabe.
  const wrap = (text, width, max) => {
    const words = text.trim().split(/\s+/).filter(Boolean), fill = room => {
      const out = []; let row = '';
      for (const w of words) { const next = row ? `${row} ${w}` : w; if (row && width(next) > room) { out.push(row); row = w; } else row = next; }
      return row ? [...out, row] : out;
    };
    const first = fill(max);
    if (first.length < 2) return first;
    // Aperta a largura enquanto o número de linhas não aumenta: some a palavra sozinha embaixo.
    let low = max * 0.4, high = max;
    for (let i = 0; i < 12; i++) { const mid = (low + high) / 2; if (fill(mid).length > first.length) low = mid; else high = mid; }
    return fill(high);
  };
  // Tamanho de letra que faz a frase caber em até duas linhas.
  const fitText = (text, width, max, sizes) => {
    let out = null;
    for (const s of sizes) { const rows = wrap(text, t => width(t, s), max); out = { size: s, rows }; if (rows.length <= (s > 62 ? 1 : 2) && rows.every(r => width(r, s) <= max)) return out; }
    return out;
  };

  const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const PAPER = '#fdf6f1', INK = '#2b1c3f', SOFT = '#69587f', FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';

  // Prepara as camadas que não mexem. draw(pena, planeta) monta o cartão inteiro.
  const card = ({ w = SIZE[0], h = SIZE[1], name, date, sign = `mundim de ${name}`, make = (a, b) => Object.assign(document.createElement('canvas'), { width: a, height: b }) }) => {
    const back = make(w, h), front = make(w, h), k = w / SIZE[0], H = SIZE[1], W = SIZE[0];
    const frame = p => { p.beginPath(); p.roundRect(34, 34, W - 68, H * 1.2, 58); };
    const paintBack = ([top, mid, low], stars) => {
      const p = back.getContext('2d'); p.setTransform(k, 0, 0, k, 0, 0); p.fillStyle = PAPER; p.fillRect(0, 0, W, H);
      p.save(); frame(p); p.clip();
      const g = p.createLinearGradient(0, 0, 0, H * 0.84); g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low); p.fillStyle = g; p.fillRect(0, 0, W, H);
      const r = dice(77); p.fillStyle = '#fff';
      for (let i = 0; i < 170; i++) { const x = r() * W, y = r() ** 1.5 * H * 0.8, s = 0.9 + r() ** 3 * 3; p.globalAlpha = (0.35 + r() * 0.65) * Math.max(0.16, stars) * (1 - y / H); p.beginPath(); p.arc(x, y, s, 0, 7); p.fill(); }
      p.globalAlpha = 1;
      const x = W * AREA.cx, y = H * AREA.cy, halo = p.createRadialGradient(x, y, 0, x, y, 620); halo.addColorStop(0, 'rgba(255,240,214,.62)'); halo.addColorStop(1, 'rgba(255,240,214,0)'); p.fillStyle = halo; p.fillRect(0, 0, W, H);
      p.restore();
    };
    // Nuvens de papel: a de trás transparente, a da frente da cor do cartão, que vira o espaço da frase.
    const row = (p, seed, base, rise, color) => { const r = dice(seed); p.fillStyle = color; p.beginPath(); for (let x = -20; x < W + 60; x += 62 + r() * 54) { const q = 52 + r() * 56, y = base + r() * rise; p.moveTo(x + q, y); p.arc(x, y, q, 0, 7); } p.fill(); };
    // day: a data do carimbo. No filme ela corre.
    const paintFront = (text, day = date) => {
      const p = front.getContext('2d'); p.setTransform(k, 0, 0, k, 0, 0); p.clearRect(0, 0, W, H);
      p.save(); frame(p); p.clip(); row(p, 31, H - 268, 26, 'rgba(253,246,241,.5)'); row(p, 14, H - 214, 30, PAPER); p.fillStyle = PAPER; p.fillRect(0, H - 214, W, 214); p.restore();
      // Carimbo do correio
      const [y, m, d] = day.split('-'), cx = 176, cy = 176;
      p.save(); p.translate(cx, cy); p.rotate(-0.2); p.strokeStyle = p.fillStyle = 'rgba(255,255,255,.86)'; p.lineWidth = 4.5; p.lineCap = 'round';
      for (const R of [84, 56]) { p.beginPath(); p.arc(0, 0, R, 0, 7); p.stroke(); }
      for (let i = -1; i <= 1; i++) { p.beginPath(); for (let x = 0; x <= 132; x += 4) { const yy = i * 24 + Math.sin(x / 132 * Math.PI * 4) * 6; if (x) p.lineTo(96 + x, yy); else p.moveTo(96, yy); } p.stroke(); }
      p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `600 46px ${FONT}`; p.fillText(String(Number(d)), 0, -9); p.font = `600 19px ${FONT}`; p.fillText(`${MONTHS[m - 1]} ${y}`, 0, 25);
      const ring = 'MUNDIM · MUNDIM · '; p.font = `600 20px ${FONT}`; [...ring].forEach((c, i) => { p.save(); p.rotate(i / ring.length * Math.PI * 2 - Math.PI / 2 - 0.55); p.fillText(c, 0, -70); p.restore(); });
      p.restore();
      // Frase
      p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.fillStyle = INK;
      const { size, rows } = fitText(text || ' ', (t, s) => { p.font = `600 ${s}px ${FONT}`; return p.measureText(t).width; }, W - 190, [70, 62, 54, 48, 42, 36]);
      p.font = `600 ${size}px ${FONT}`; const gap = size * 1.1, mid = H - (rows.length > 1 ? 154 : 148) - (rows.length - 1) * gap / 2 + size * 0.34;
      rows.slice(0, 3).forEach((t, i) => p.fillText(t, W / 2, mid + i * gap));
      p.fillStyle = SOFT; p.font = `500 32px ${FONT}`; p.fillText(sign, W / 2, H - 40, W - 150);
    };
    return { back: paintBack, front: paintFront, draw(p, planet) { p.setTransform(1, 0, 0, 1, 0, 0); p.drawImage(back, 0, 0); p.drawImage(planet, 0, 0, w, h); p.drawImage(front, 0, 0); } };
  };
  const area = (w, h) => ({ cx: w * AREA.cx, cy: h * AREA.cy, w: w * AREA.w, h: h * AREA.h });
  // Nome de arquivo sem acento nem espaço.
  const fileName = name => `mundim-${name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '').toLowerCase() || 'postal'}.jpg`;
  return { SIZE, lines, wrap, fitText, card, area, fileName };
})();
if (typeof module !== 'undefined') module.exports = Postal;
