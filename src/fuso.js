// Fuso: o relógio de quem mora longe. O mundim amanhece e anoitece na hora de lá, e o app conta que horas são antes de você ligar.
// Só guarda a cidade escolhida. As horas saem do próprio aparelho, sem perguntar nada pra internet.
const Fuso = (() => {
  // [id, nome, com a preposição, fuso do aparelho]
  const REGIONS = [
    ['Brasil', [
      ['brasilia', 'Brasília, São Paulo, Rio, Salvador', 'em Brasília', 'America/Sao_Paulo'], ['manaus', 'Manaus', 'em Manaus', 'America/Manaus'], ['cuiaba', 'Cuiabá', 'em Cuiabá', 'America/Cuiaba'],
      ['campogrande', 'Campo Grande', 'em Campo Grande', 'America/Campo_Grande'], ['riobranco', 'Rio Branco', 'em Rio Branco', 'America/Rio_Branco'], ['noronha', 'Fernando de Noronha', 'em Noronha', 'America/Noronha'],
    ]],
    ['Américas', [
      ['buenosaires', 'Buenos Aires', 'em Buenos Aires', 'America/Argentina/Buenos_Aires'], ['montevideu', 'Montevidéu', 'em Montevidéu', 'America/Montevideo'], ['santiago', 'Santiago', 'em Santiago', 'America/Santiago'],
      ['bogota', 'Bogotá', 'em Bogotá', 'America/Bogota'], ['lima', 'Lima', 'em Lima', 'America/Lima'], ['mexico', 'Cidade do México', 'na Cidade do México', 'America/Mexico_City'],
      ['novayork', 'Nova York, Boston', 'em Nova York', 'America/New_York'], ['miami', 'Miami, Orlando', 'em Miami', 'America/New_York'], ['toronto', 'Toronto, Montreal', 'em Toronto', 'America/Toronto'], ['chicago', 'Chicago', 'em Chicago', 'America/Chicago'],
      ['denver', 'Denver', 'em Denver', 'America/Denver'], ['losangeles', 'Los Angeles, São Francisco', 'na Califórnia', 'America/Los_Angeles'], ['vancouver', 'Vancouver', 'em Vancouver', 'America/Vancouver'],
    ]],
    ['Europa', [
      ['lisboa', 'Lisboa, Braga, Coimbra', 'em Lisboa', 'Europe/Lisbon'], ['porto', 'Porto', 'no Porto', 'Europe/Lisbon'], ['acores', 'Açores', 'nos Açores', 'Atlantic/Azores'], ['londres', 'Londres', 'em Londres', 'Europe/London'], ['dublin', 'Dublin', 'em Dublin', 'Europe/Dublin'],
      ['madri', 'Madri', 'em Madri', 'Europe/Madrid'], ['barcelona', 'Barcelona', 'em Barcelona', 'Europe/Madrid'], ['paris', 'Paris', 'em Paris', 'Europe/Paris'], ['bruxelas', 'Bruxelas', 'em Bruxelas', 'Europe/Brussels'], ['amsterda', 'Amsterdã', 'em Amsterdã', 'Europe/Amsterdam'],
      ['berlim', 'Berlim, Munique', 'na Alemanha', 'Europe/Berlin'], ['zurique', 'Zurique', 'em Zurique', 'Europe/Zurich'], ['roma', 'Roma, Milão', 'na Itália', 'Europe/Rome'], ['viena', 'Viena', 'em Viena', 'Europe/Vienna'], ['praga', 'Praga', 'em Praga', 'Europe/Prague'],
      ['varsovia', 'Varsóvia, Cracóvia', 'na Polônia', 'Europe/Warsaw'], ['estocolmo', 'Estocolmo', 'em Estocolmo', 'Europe/Stockholm'], ['copenhague', 'Copenhague', 'em Copenhague', 'Europe/Copenhagen'], ['oslo', 'Oslo', 'em Oslo', 'Europe/Oslo'], ['helsinque', 'Helsinque', 'em Helsinque', 'Europe/Helsinki'], ['atenas', 'Atenas', 'em Atenas', 'Europe/Athens'], ['istambul', 'Istambul', 'em Istambul', 'Europe/Istanbul'],
    ]],
    ['África e Oriente Médio', [
      ['caboverde', 'Cabo Verde', 'em Cabo Verde', 'Atlantic/Cape_Verde'], ['luanda', 'Luanda', 'em Luanda', 'Africa/Luanda'], ['maputo', 'Maputo', 'em Maputo', 'Africa/Maputo'], ['joanesburgo', 'Joanesburgo, Cidade do Cabo', 'na África do Sul', 'Africa/Johannesburg'],
      ['cairo', 'Cairo', 'no Cairo', 'Africa/Cairo'], ['telaviv', 'Tel Aviv', 'em Tel Aviv', 'Asia/Jerusalem'], ['dubai', 'Dubai', 'em Dubai', 'Asia/Dubai'],
    ]],
    ['Ásia e Oceania', [
      ['india', 'Mumbai, Nova Délhi', 'na Índia', 'Asia/Kolkata'], ['bangkok', 'Bangkok', 'em Bangkok', 'Asia/Bangkok'], ['singapura', 'Singapura', 'em Singapura', 'Asia/Singapore'], ['pequim', 'Pequim, Xangai', 'na China', 'Asia/Shanghai'], ['seul', 'Seul', 'em Seul', 'Asia/Seoul'], ['toquio', 'Tóquio, Osaka', 'no Japão', 'Asia/Tokyo'],
      ['perth', 'Perth', 'em Perth', 'Australia/Perth'], ['brisbane', 'Brisbane, Gold Coast', 'em Brisbane', 'Australia/Brisbane'], ['sydney', 'Sydney, Melbourne', 'em Sydney', 'Australia/Sydney'], ['auckland', 'Auckland', 'na Nova Zelândia', 'Pacific/Auckland'],
    ]],
  ];
  const byId = new Map(REGIONS.flatMap(r => r[1]).map(([id, name, there, zone]) => [id, { id, name, there, zone }]));
  const clean = id => (typeof id === 'string' && byId.has(id) ? id : null);

  // Data e hora marcadas num relógio de parede: o de lá, ou o daqui quando não tem cidade.
  const tools = new Map();
  const wall = (when, zone) => {
    if (zone) try {
      if (!tools.has(zone)) tools.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
      const q = Object.fromEntries(tools.get(zone).formatToParts(when).map(it => [it.type, Number(it.value)]));
      return { y: q.year, mo: q.month, d: q.day, h: q.hour % 24, min: q.minute };
    } catch { return null; }
    return { y: when.getFullYear(), mo: when.getMonth() + 1, d: when.getDate(), h: when.getHours(), min: when.getMinutes() };
  };
  const two = n => String(n).padStart(2, '0'), stamp = q => Date.UTC(q.y, q.mo - 1, q.d, q.h, q.min);
  // Que horas são por lá: { there, h, clock, date, gap, day }. gap em minutos; day: -1 ainda é ontem, 1 já é amanhã. null sem cidade.
  const at = (p, when = new Date()) => {
    const city = byId.get(p?.fuso), far = city && wall(when, city.zone);
    if (!far) return null;
    const here = wall(when), days = Math.round((Date.UTC(far.y, far.mo - 1, far.d) - Date.UTC(here.y, here.mo - 1, here.d)) / 864e5);
    return { there: city.there, h: far.h, clock: `${two(far.h)}:${two(far.min)}`, date: `${far.y}-${two(far.mo)}-${two(far.d)}`, gap: Math.round((stamp(far) - stamp(here)) / 60000), day: Math.sign(days) };
  };
  const hourOf = (p, when = new Date()) => at(p, when)?.h ?? when.getHours();
  const SIGNS = { noite: '🌙', manha: '🌅', dia: '☀️', tarde: '🌇' };
  const part = h => (h < 5 || h >= 19 ? 'noite' : h < 10 ? 'manha' : h < 16 ? 'dia' : 'tarde');
  // Quem dorme agora: a mesma janela em que o morador vai pra cama.
  const asleep = h => h >= 23 || h < 6;
  const span = gap => { const m = Math.abs(gap), h = Math.floor(m / 60), r = m % 60, base = h ? `${h} ${h === 1 ? 'hora' : 'horas'}` : ''; return r === 30 ? (h ? `${base} e meia` : 'meia hora') : r ? `${base}${h ? ' e ' : ''}${r} minutos` : base; };
  // "10:05 em Lisboa, 3 horas a mais."
  const line = now => `${now.clock}${now.day > 0 ? ' de amanhã' : now.day < 0 ? ' de ontem' : ''} ${now.there}, ${now.gap ? `${span(now.gap)} a ${now.gap > 0 ? 'mais' : 'menos'}` : 'mesma hora daqui'}.`;
  // Antes de mandar mensagem ou ligar. Só fala quando a hora de lá muda alguma coisa.
  const note = (now, name) => (!now?.gap ? '' : asleep(now.h) ? `São ${now.clock} ${now.there}. ${name} deve estar dormindo, mas a mensagem espera acordar.` : `São ${now.clock} ${now.there} agora.`);
  const sign = now => SIGNS[part(now.h)], place = p => byId.get(p?.fuso)?.name || '';
  return { REGIONS, clean, place, sign, at, hourOf, part, asleep, line, note, span };
})();
if (typeof module !== 'undefined') module.exports = Fuso;
