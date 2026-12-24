// A capa que aparece quando alguém manda o link (1200 por 630), montada com planetas de verdade. Passo a passo em GUIA.md, "Ícone e capa".
window.__capa = async () => {
  window.__err = '';
  try {
    const t = Oi.today(), talk = n => Array.from({ length: n }, (_, i) => ({ id: 'o' + i, date: Oi.addDays(t, -i * 7), via: 'WhatsApp', note: '' }));
    const mk = (id, likes, n) => Oi.cleanPerson({ id, name: 'Bia Teste', every: 14, likes, talks: talk(n) });
    if (!window.Planetinha) await new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: 'planeta.js?capa', onload: ok, onerror: no })));
    const world = Planetinha.create(); document.body.append(world.host); Object.assign(world.host.style, { position: 'fixed', left: '-2000px', width: '400px', height: '400px' });
    const shot = (p, tone, ratio, px, o = {}) => { const s = world.photo({ person: p, tone, ratio, birthday: !!o.birthday, soon: null, bond: Amizade.of(p), season: null }, px); const c = Object.assign(document.createElement('canvas'), { width: s.width, height: s.height }); c.getContext('2d').drawImage(s, 0, 0); return c; };
    const hero = shot(mk('og1', ['violão', 'praia', 'gatos', 'café coado', 'plantas', 'pizza'], 20), '#ffd977', 0, 1300);
    const b = shot(mk('og2', ['futebol', 'videogame', 'cachorros'], 7), '#bcd3ff', 0, 640);
    const c3 = shot(mk('og3', ['livros', 'astronomia', 'crochê'], 4), '#dcc8f5', 0, 520, { birthday: true });
    const d = shot(mk('og4', ['trilhas', 'pescar'], 2), '#ffc4a3', 0, 400);
    const W = 1200, H = 630, s = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = s.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H); [[0, '#2b2163'], [.4, '#6a4fa8'], [.72, '#cf7fae'], [1, '#ffc49b']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const y = rnd() ** 1.6 * H * .7; x.globalAlpha = (.35 + rnd() * .6) * (1 - y / (H * .85)); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd() * W, y, .8 + rnd() * 2, 0, 7); x.fill(); } x.globalAlpha = 1;
    const glow = (cx, cy, R, a) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, R); q.addColorStop(0, `rgba(255,240,205,${a})`); q.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = q; x.fillRect(0, 0, W, H); };
    x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 2; x.setLineDash([2, 11]); x.lineCap = 'round'; for (const R of [430, 610]) { x.beginPath(); x.ellipse(820, 330, R, R * .66, -.12, 0, 7); x.stroke(); } x.setLineDash([]);
    glow(820, 330, 430, .62);
    const put = (c, cx, cy, w) => x.drawImage(c, cx - w / 2, cy - w * c.height / c.width / 2, w, w * c.height / c.width);
    glow(1100, 120, 130, .3); glow(1085, 520, 120, .3); glow(500, 520, 110, .28);
    put(b, 1098, 122, 210); put(c3, 1090, 512, 190); put(d, 512, 520, 150); put(hero, 806, 318, 600);
    const cloud = (cx, cy, k, a) => { x.fillStyle = `rgba(255,240,236,${a})`; for (const [dx, dy, R] of [[0, 0, 46], [52, 12, 36], [-52, 14, 34], [96, 24, 24], [-94, 26, 22]]) { x.beginPath(); x.arc(cx + dx * k, cy + dy * k, R * k, 0, 7); x.fill(); } };
    x.filter = 'blur(7px)'; cloud(130, 640, 1.9, .5); cloud(420, 668, 1.6, .55); cloud(760, 676, 2, .5); cloud(1120, 664, 1.8, .55); x.filter = 'none';
    await document.fonts.load('700 120px Fredoka'); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(40,20,90,.45)'; x.shadowBlur = 24;
    x.font = '700 118px Fredoka'; x.fillText('Mundim', 64, 262); x.font = '500 38px Fredoka'; ['Cada amigo é um mundim.', 'Um oi faz ele florescer.'].forEach((q, i) => x.fillText(q, 68, 330 + i * 50));
    const o = await new Promise(ok => s.toBlob(ok, 'image/jpeg', .88)); await fetch('/salva?n=capa', { method: 'POST', body: o }); window.__err = '';
  } catch (e) { window.__err = String(e.stack || e); }
  return window.__err || 'capa pronta: veja a pasta no terminal';
};
