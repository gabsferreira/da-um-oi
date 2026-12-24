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
  return { of, ALL };
})();
if (typeof module !== 'undefined') module.exports = Festas;
