// Sons do Mundim, tocados na hora pelo navegador, sem arquivo de áudio. Começam desligados.
const Som = (() => {
  const KEY = 'mundim-som';
  let ctx = null, master, echo, on = false, timer = 0, scene = null, bar = 0;
  try { on = localStorage.getItem(KEY) === '1'; } catch { /* sem armazenamento */ }
  const hz = n => 261.63 * 2 ** (n / 12);
  const any = list => list[Math.floor(Math.random() * list.length)];

  const wire = c => {
    ctx = c;
    master = ctx.createGain(); master.gain.value = 1.35;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6;
    master.connect(limit).connect(ctx.destination);
    // Eco de caverna macia: ruído que vai sumindo.
    const secs = 2.6, n = Math.floor(ctx.sampleRate * secs), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * 0.35; d[i] = low * (1 - i / n) ** 3; } }
    echo = ctx.createConvolver(); echo.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.5; echo.connect(wet).connect(master);
  };
  const out = (node, dry = 1, wet = 1) => { const a = ctx.createGain(), b = ctx.createGain(); a.gain.value = dry; b.gain.value = wet; node.connect(a).connect(master); node.connect(b).connect(echo); };
  const osc = (type, f, at, stop, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(at); o.stop(stop); return o; };

  // Caixinha de música
  const pluck = (n, at, vol = 0.12, len = 1.5) => {
    const g = ctx.createGain(), f = hz(n), hi = ctx.createGain();
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    hi.gain.setValueAtTime(0.35, at); hi.gain.exponentialRampToValueAtTime(0.0001, at + 0.18); hi.connect(g);
    osc('sine', f, at, at + len, g); osc('sine', f * 3.01, at, at + 0.2, hi);
    out(g, 0.8, 0.9);
  };
  // Nuvem de som bem devagar
  const pad = (notes, at, len, vol, bright) => {
    const g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(bright * 0.6, at); lp.frequency.linearRampToValueAtTime(bright, at + len * 0.5); lp.frequency.linearRampToValueAtTime(bright * 0.6, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * 0.4); g.gain.linearRampToValueAtTime(0, at + len);
    for (const n of notes) for (const cents of [-5, 5]) osc('triangle', hz(n), at, at + len, lp).detune.value = cents;
    lp.connect(g); out(g, 0.7, 0.6);
  };
  const air = (at, len, from, to, vol) => {
    const n = Math.floor(ctx.sampleRate * len), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0), src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(from, at); bp.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * 0.4); g.gain.linearRampToValueAtTime(0, at + len);
    src.connect(bp).connect(g); src.start(at); out(g, 0.8, 0.5);
  };

  // Música de fundo: quatro acordes sem pressa e umas notas soltas. Triste fica menor e mais vazia.
  const HAPPY = [[-12, 4, 7, 14], [-15, 0, 4, 11], [-19, -3, 0, 9], [-17, -5, 2, 9]], SAD = [[-15, 0, 4, 7], [-19, -3, 0, 4], [-15, 0, 3, 7], [-20, -4, 0, 3]];
  const TUNE = [0, 2, 4, 7, 9, 12, 14, 16], BLUE = [-3, 0, 4, 7, 9];
  const measure = (at, { sad, night, dream }) => {
    const len = sad ? 9.5 : dream ? 9 : 7.5, drop = night ? -5 : 0;
    pad((sad ? SAD : HAPPY)[bar++ % 4].map(n => n + drop), at, len * 1.45, 0.022, sad ? 420 : night ? 620 : 900);
    for (let i = 0, n = sad ? 1 + (bar % 2) : 2 + Math.floor(Math.random() * 3); i < n; i++) pluck(any(sad ? BLUE : TUNE) + drop + (sad ? 0 : 12), at + 0.6 + (i + Math.random() * 0.6) * len / (n + 1), sad ? 0.028 : 0.036, 2.4);
    if (night && !sad) for (let k = 0; k < 2; k++) { const t = at + 1 + Math.random() * 5; for (let i = 0; i < 4; i++) { const g = ctx.createGain(), s = t + i * 0.07; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.0035, s + 0.01); g.gain.linearRampToValueAtTime(0, s + 0.045); osc('sine', 4100, s, s + 0.05, g); out(g, 1, 0.8); } }
    return len;
  };
  let next = 0;
  const tick = () => {
    if (!ctx || !scene || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
    if (next < ctx.currentTime + 1.5) next += measure(next, scene);
  };

  const FX = {
    toque: at => { pluck(12, at, 0.09, 0.9); pluck(19, at + 0.07, 0.07, 1.1); },
    nasceu: at => [7, 12, 16].forEach((n, i) => pluck(n + 5, at + i * 0.08, 0.09, 1.2)),
    voo: at => { air(at, 1.7, 500, 2600, 0.12); [0, 4, 7, 12].forEach((n, i) => pluck(n + 12, at + 0.2 + i * 0.32, 0.03, 1)); },
    flor: at => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => pluck(n, at + i * 0.085, 0.1, 2.2)); pad([0, 4, 7, 12], at, 4.5, 0.03, 1500); [28, 31, 36].forEach((n, i) => pluck(n, at + 0.9 + i * 0.13, 0.03, 2)); },
    // Maçaneta, rangidinho e duas notas de boas-vindas.
    porta: at => { [0, 0.09].forEach((d, i) => { const g = ctx.createGain(), t = at + d; osc('triangle', i ? 190 : 240, t, t + 0.09, g).frequency.exponentialRampToValueAtTime(i ? 110 : 150, t + 0.08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085); out(g, 1, 0.4); }); air(at + 0.14, 0.42, 420, 900, 0.05); [7, 12].forEach((n, i) => pluck(n + 5, at + 0.42 + i * 0.12, 0.08, 1.4)); },
    bicho: at => { [0, 0.11, 0.3].forEach((d, i) => { const g = ctx.createGain(), t = at + d, o = osc('sine', 900 + i * 160, t, t + 0.1, g); o.frequency.exponentialRampToValueAtTime(1500 + i * 220, t + 0.07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.015); g.gain.linearRampToValueAtTime(0, t + 0.09); out(g, 0.8, 0.5); }); },
    surpresa: at => { [[0, 7], [0.16, 7], [0.32, 7], [0.48, 12], [0.72, 11], [0.88, 12], [1.04, 16], [1.28, 19]].forEach(([d, n]) => pluck(n + 5, at + d, 0.1, 1.8)); pad([5, 9, 12, 17], at + 0.4, 3.6, 0.03, 1600); [29, 33, 36, 41].forEach((n, i) => pluck(n, at + 1.5 + i * 0.09, 0.03, 1.8)); },
    // Fala inventada, uma sílaba a cada duas letras.
    voz: (at, text = '', low = false) => {
      let t = at, seed = 7;
      for (const word of text.split(/\s+/).slice(0, 9)) {
        for (let i = 0; i < word.length && i < 8; i += 2) {
          seed = (seed * 31 + word.charCodeAt(i)) % 997;
          const f = hz((low ? 3 : 10) + [0, 2, 4, 5, 7][seed % 5]), g = ctx.createGain(), bp = ctx.createBiquadFilter(), o = osc('sawtooth', f, t, t + 0.1, bp);
          o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f * (word.endsWith('?') ? 1.18 : 1.04), t + 0.08);
          bp.type = 'bandpass'; bp.Q.value = 2.6; bp.frequency.value = [700, 1100, 1700, 900, 1400][seed % 5];
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.015); g.gain.linearRampToValueAtTime(0, t + 0.085);
          bp.connect(g); out(g, 0.8, 0.2);
          t += low ? 0.115 : 0.085;
        }
        t += low ? 0.09 : 0.05;
      }
    },
  };

  const wake = () => {
    if (!on) return;
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; wire(new C()); }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
    if (!timer) timer = setInterval(tick, 400);
  };
  const api = {
    get on() { return on; },
    set(value) {
      on = value;
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* segue sem guardar */ }
      if (on) { wake(); this.play('nasceu'); } else { clearInterval(timer); timer = 0; ctx?.suspend(); }
    },
    scene(s) { scene = s; },
    play(name, ...rest) { if (!on || !ctx || document.hidden) return; FX[name](ctx.currentTime + 0.02, ...rest); },
    // Pra conferir sem alto-falante: desenha o som num contexto de mentira.
    test(c, name, ...rest) { wire(c); return name === 'fundo' ? measure(0, ...rest) : FX[name](0, ...rest); },
  };
  // Navegador só deixa tocar depois de um toque da pessoa.
  if (typeof document !== 'undefined') {
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, wake);
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume().catch(() => {}); });
  }
  return api;
})();
