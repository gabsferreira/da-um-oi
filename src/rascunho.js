// O recado começado e não mandado. Fechou a janela no meio? O texto espera uma semana, só neste aparelho.
const Rascunho = (() => {
  const DAYS = 7, DATE = /^\d{4}-\d{2}-\d{2}$/;
  const age = (from, now) => Math.round((Date.parse(now) - Date.parse(from)) / 864e5);
  // Guarda só o que tem cara de recado e ainda está fresco: { id: { text, kind, date } }.
  const clean = (raw, now) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})
    .filter(([id, d]) => /^[\w-]{1,60}$/.test(id) && d && typeof d.text === 'string' && d.text.trim() && DATE.test(d.date) && Math.abs(age(d.date, now)) <= DAYS)
    .slice(-60).map(([id, d]) => [id, { text: d.text.slice(0, 2000), kind: typeof d.kind === 'string' ? d.kind : '', date: d.date }]));
  const drop = (all, id) => { const { [id]: _, ...rest } = all; return rest; };
  // Texto vazio, ou igual ao que o app sugeriu, não é rascunho.
  const keep = (all, id, { text, given = '', kind = '', now }) => (!text.trim() || text === given ? drop(all, id) : { ...drop(all, id), [id]: { text, kind, date: now } });
  // Vale pro mesmo assunto em que nasceu. Um recado solto não atropela o parabéns, e o parabéns não vira um oi qualquer.
  const fits = (d, kind) => !!d && d.kind === kind;
  return { clean, keep, drop, fits };
})();
if (typeof module !== 'undefined') module.exports = Rascunho;
