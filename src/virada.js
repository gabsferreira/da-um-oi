// A virada do ano: a contagem no dia 31 e quem, morando longe, chega antes ou depois. Vai da manhã do dia 31 ao meio-dia do dia 1º.
const Virada = (() => {
  const zones = () => (typeof Fuso !== 'undefined' ? Fuso : require('./fuso.js')), two = n => String(n).padStart(2, '0');
  const of = (people, when = new Date()) => {
    const day = `${two(when.getMonth() + 1)}-${two(when.getDate())}`, eve = day === '12-31';
    if (!eve && !(day === '01-01' && when.getHours() < 12)) return null;
    const year = when.getFullYear() + (eve ? 1 : 0), zero = new Date(year, 0, 1).getTime();
    // turn: a hora daqui em que o ano vira por lá.
    const far = people.map(p => ({ p, now: zones().at(p, when) })).filter(it => it.now?.gap).map(({ p, now }) => {
      const turn = new Date(zero - now.gap * 60000);
      return { p, there: now.there, turned: turn <= when, turn: turn.getTime(), clock: `${two(turn.getHours())}:${two(turn.getMinutes())}` };
    }).sort((a, b) => a.turn - b.turn);
    return { year, left: Math.max(0, zero - when.getTime()), turned: !eve, far };
  };
  const clock = ms => { const s = Math.ceil(ms / 1000); return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
  return { of, clock };
})();
if (typeof module !== 'undefined') module.exports = Virada;
