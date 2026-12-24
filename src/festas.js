// As festas do ano: cada uma enfeita todos os planetas por uns dias. Recebe a data (AAAA-MM-DD) e devolve a festa ou null.
const Festas = (() => {
  const utc = iso => Date.UTC(...iso.split('-').map((v, i) => (i === 1 ? v - 1 : Number(v)))), DAY = 864e5;
  // Domingo de Páscoa pelo calendário gregoriano (conta de Meeus).
  const easter = y => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1);
  };
  const ALL = {
    natal: { icon: '🎄', name: 'Natal', hello: 'Clima de Natal nos mundins!' },
    anonovo: { icon: '🎆', name: 'Ano-Novo', hello: 'Feliz ano novo pra todo mundo por aqui!' },
    carnaval: { icon: '🎊', name: 'Carnaval', hello: 'É Carnaval nos mundins!' },
    pascoa: { icon: '🐰', name: 'Páscoa', hello: 'Tem ovo de Páscoa escondido nos mundins!' },
    junina: { icon: '🌽', name: 'Festa junina', hello: 'Arraiá nos mundins!' },
    amigo: { icon: '💛', name: 'Dia do Amigo', hello: 'Hoje é Dia do Amigo. Que tal um oi?' },
    bruxas: { icon: '🎃', name: 'Dia das Bruxas', hello: 'Doces ou travessuras nos mundins!' },
  };
  const of = iso => {
    const t = utc(iso), y = Number(iso.slice(0, 4)), md = iso.slice(5), sunday = easter(y), from = Math.round((t - sunday) / DAY);
    if (md === '12-31' || md <= '01-02') return 'anonovo';
    if (md >= '12-08' || md <= '01-06') return 'natal';
    if (from >= -51 && from <= -46) return 'carnaval';
    if (from >= -7 && from <= 0) return 'pascoa';
    if (md >= '06-10' && md <= '06-30') return 'junina';
    if (md === '07-20') return 'amigo';
    if (md >= '10-25' && md <= '10-31') return 'bruxas';
    return null;
  };
  // Quando cada festa cai da próxima vez, da mais perto pra mais longe.
  const next = now => {
    const iso = t => new Date(t).toISOString().slice(0, 10), days = y => { const e = easter(y); return { natal: `${y}-12-25`, anonovo: `${y}-01-01`, carnaval: iso(e - 47 * DAY), pascoa: iso(e), junina: `${y}-06-24`, amigo: `${y}-07-20`, bruxas: `${y}-10-31` }; };
    const y = Number(now.slice(0, 4)), a = days(y), b = days(y + 1);
    return Object.keys(ALL).map(key => { const date = a[key] >= now ? a[key] : b[key]; return { key, date, inDays: Math.round((utc(date) - utc(now)) / DAY), icon: ALL[key].icon, name: ALL[key].name }; }).sort((p, q) => p.inDays - q.inDays);
  };
  // O que dá pra mandar em cada data, só nos dias em que faz sentido.
  const WISHES = {
    natal: n => [`Feliz Natal, ${n}! 🎄 Que a ceia seja boa e a companhia melhor ainda. Saudade de você!`, `${n}, feliz Natal! Passando pra te mandar um abraço apertado. Como vai ser por aí?`, `Feliz Natal, ${n}! 🎁 Que bom ter você na minha vida. Bora se ver logo?`, `${n}, um Natal bem gostoso pra você e pros seus! Guarda um pedaço de sobremesa pra mim?`],
    anonovo: n => [`Feliz ano novo, ${n}! 🎆 Que venha coisa boa pra você. Bora se ver mais esse ano?`, `${n}, que seu ano seja leve! Qual é o primeiro plano da lista?`, `${n}, feliz ano novo! ✨ Obrigado por ter feito parte do meu. Que esse seja lindo pra você.`, `Ano novo, ${n}! Que venha saúde, risada e muito papo nosso. Como foi a virada?`],
    carnaval: n => [`Bom Carnaval, ${n}! 🎊 Vai pular ou descansar?`, `${n}, já escolheu a fantasia?`],
    pascoa: n => [`Feliz Páscoa, ${n}! 🐰 Já achou os ovos escondidos?`, `${n}, boa Páscoa! Sobrou chocolate por aí?`, `Feliz Páscoa, ${n}! Que seja um domingo bem doce por aí.`],
    junina: n => [`${n}, bora num arraiá esse mês? 🌽`, `Oi, ${n}! Já comeu pamonha esse ano?`],
    amigo: n => [`Feliz Dia do Amigo, ${n}! 💛 Que bom ter você por perto.`, `${n}, hoje é Dia do Amigo e lembrei de você. Como você tá?`, `${n}, feliz nosso dia! 💛 Bora marcar alguma coisa pra comemorar?`],
    bruxas: n => [`Doces ou travessuras, ${n}? 🎃`, `${n}, qual filme de terror a gente vê hoje?`],
  };
  const wish = (iso, name) => {
    const md = iso.slice(5), t = Math.round((utc(iso) - easter(Number(iso.slice(0, 4)))) / DAY), feast = of(iso);
    const key = md >= '12-22' && md <= '12-26' ? 'natal' : md >= '12-29' || md <= '01-08' ? 'anonovo' : t >= -2 && t <= 1 ? 'pascoa' : md === '10-31' ? 'bruxas' : ['carnaval', 'junina', 'amigo'].includes(feast) ? feast : null;
    return key && { key, icon: ALL[key].icon, name: ALL[key].name, lines: WISHES[key](name) };
  };
  return { of, wish, next, ALL };
})();
if (typeof module !== 'undefined') module.exports = Festas;
