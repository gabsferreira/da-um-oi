// Guardar isso: um link ou um texto que veio de outro app (ou foi colado) vira presente, gosto ou lembrete de alguém.
const Guarda = (() => {
  const LINK = /https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)]/, LINKS = new RegExp(LINK, 'g');
  // Até onde cada coisa cabe, igual à limpeza dos dados em logic.js.
  const MAX = { gift: 700, like: 80, note: 1000 };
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

  const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
  // As lojas escrevem o nome da coisa no próprio endereço: "caneca-de-gatinho-azul" vira "Caneca de gatinho azul". Código e número ficam de fora.
  const named = url => {
    let parts; try { parts = decodeURIComponent(new URL(url).pathname).split('/'); } catch { return null; }
    let best = [];
    for (const part of parts) {
      const words = part.replace(/\.\w{2,5}$/, '').replace(/[-.]i\.\d+\.\d+$/, '').split(/[-_+\s]+/).filter(w => /^\p{L}{1,18}$/u.test(w) || /^\d{1,4}$/.test(w)).filter(w => !/^(MLB|JM|dp|gp|html|p)$/.test(w));
      if (words.filter(w => /\p{L}{3}/u.test(w)).length >= 2 && words.length > best.length) best = words;
    }
    if (!best.length) return null;
    const cut = best.slice(0, 8); while (cut.length > 2 && /^(d[aeo]s?|e|com|para|pra|por|em|n[ao]|\d+)$/i.test(cut.at(-1))) cut.pop();
    const said = cut.join(' ').toLowerCase(); return said[0].toUpperCase() + said.slice(1);
  };
  // Como o link aparece na tela. Sozinho, tenta contar o que é; no meio de um texto, só o nome do site.
  const label = (url, alone) => { const name = alone && named(url); return name ? `${name} (${host(url)})` : host(url); };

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
  return { MAX, label, tidy, join, from, fit, who, kind };
})();
if (typeof module !== 'undefined') module.exports = Guarda;
