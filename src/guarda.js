// Guardar isso: um link ou um texto que veio de outro app (ou foi colado) vira presente, gosto ou lembrete de alguém.
const Guarda = (() => {
  const LINK = /https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)]/, LINKS = new RegExp(LINK, 'g');
  // Até onde cada coisa cabe, igual à limpeza dos dados em logic.js.
  const MAX = { gift: 200, like: 80, note: 1000 };
  // Rastreadores que as lojas e redes penduram no link. Tirar não muda a página que abre.
  const JUNK = /^(utm_.*|fbclid|gclid|gbraid|wbraid|igsh|igshid|si|mc_cid|mc_eid|ttclid|_branch_match_id|_branch_referrer|matt_.*|pd_rd_.*|pf_rd_.*|qid|sr|sprefix|crid|dib|dib_tag|smid|spm)$/i;

  const tidy = (link, max = Infinity) => {
    let u; try { u = new URL(link); } catch { return link.length > max ? '' : link; }
    const junk = [...u.searchParams.keys()].filter(k => JUNK.test(k));
    if (junk.length) { for (const k of junk) u.searchParams.delete(k); link = u.href; }
    if (link.length > max && u.hash) { u.hash = ''; link = u.href; }
    if (link.length > max && u.search) { u.search = ''; link = u.href; }
    // Um link cortado no meio não abre: ou cabe inteiro, ou fica de fora.
    return link.length > max ? '' : link;
  };

  // "Bia adora pistache": o gosto é o pistache.
  const LOVES = /^(?:(?:[oa]\s+)?\p{L}+\s+)?(?:ama|adora|gosta(?:\s+muito)?\s+de|curte|é\s+f[ãa]\s+de|é\s+viciad[oa]\s+em)\s+/iu;

  const flat = s => (s || '').toString().replace(/\s+/g, ' ').trim();
  // Cada app manda de um jeito: o título repetido no texto, o link no campo do texto. Junta tudo sem repetir.
  const join = ({ title, text, link } = {}) => {
    const all = [text, title, link].map(flat).filter(Boolean), links = [...new Set(all.flatMap(s => s.match(LINKS) || []).map(l => tidy(l)))];
    const words = [];
    for (const s of all.map(q => flat(q.replace(LINKS, ' ')))) if (s && !words.some(w => w.toLowerCase().includes(s.toLowerCase()))) { const at = words.findIndex(w => s.toLowerCase().includes(w.toLowerCase())); if (at < 0) words.push(s); else words[at] = s; }
    return [...words, ...links].join(' ');
  };

  // O endereço com que o app abre quando alguém escolhe o Mundim na lista de compartilhar.
  const from = search => {
    const q = new URLSearchParams(search), has = ['titulo', 'texto', 'link'].some(k => q.has(k));
    return has ? join({ title: q.get('titulo'), text: q.get('texto'), link: q.get('link') }) : null;
  };

  // Faz caber sem quebrar o link: quem encolhe é o texto. No gosto o link nem entra.
  const fit = (text, kind) => {
    const max = MAX[kind], all = flat(text);
    if (kind === 'like') return flat(all.replace(LINKS, ' ')).replace(LOVES, '').split(',').map(s => s.trim().slice(0, max).trim()).filter(Boolean).join(', ');
    const first = all.match(LINK)?.[0], link = first ? tidy(first, max) : '';
    const whole = all.replace(LINKS, l => tidy(l)); if (whole.length <= max) return whole;
    const words = flat(all.replace(LINKS, ' ')), room = max - (link ? link.length + 1 : 0);
    const cut = words.length <= room ? words : room < 12 ? '' : `${words.slice(0, room - 1).replace(/\s+\S*$/, '')}…`;
    return [cut, link].filter(Boolean).join(' ');
  };

  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // O nome de alguém no meio do texto já escolhe a pessoa, se for uma só.
  const who = (text, people) => {
    const words = new Set(plain(flat(text).replace(LINKS, ' ')).split(/[^\p{L}\p{N}]+/u)), hit = people.filter(p => { const first = plain(p.name).match(/[\p{L}\p{N}]+/u)?.[0] || ''; return first.length > 2 && words.has(first); });
    return hit.length === 1 ? hit[0].id : null;
  };
  const kind = text => (LINK.test(text) || !text ? 'gift' : LOVES.test(flat(text)) ? 'like' : 'note');
  return { MAX, tidy, join, from, fit, who, kind };
})();
if (typeof module !== 'undefined') module.exports = Guarda;
