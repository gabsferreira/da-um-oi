// Lê o arquivo de contatos do celular (.vcf). Tudo acontece neste aparelho: nada do arquivo vai pra internet nem fica guardado.
const Contatos = (() => {
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const bytes = text => { const out = []; for (let i = 0; i < text.length; i++) { if (text[i] === '=' && /^[\da-f]{2}$/i.test(text.slice(i + 1, i + 3))) { out.push(parseInt(text.slice(i + 1, i + 3), 16)); i += 2; } else out.push(...new TextEncoder().encode(text[i])); } return new Uint8Array(out); };
  const quoted = (text, charset) => { try { return new TextDecoder(charset || 'utf-8').decode(bytes(text)); } catch { return new TextDecoder().decode(bytes(text)); } };
  const unescape = text => text.replace(/\\([nN,;:\\])/g, (_, c) => (c === 'n' || c === 'N' ? ' ' : c)).replace(/\s+/g, ' ').trim();
  // Corta no separador, menos quando ele vem escapado ("Silva\, Ana").
  const split = text => text.match(/(?:\\.|[^;\\])*(?:;|$)/g).slice(0, 5).map(s => unescape(s.replace(/;$/, '')));

  // Uma linha: "item1.TEL;type=CELL:+55 11 9..." vira { name: 'TEL', params: ['TYPE=CELL'], value }.
  const property = line => {
    let at = -1, quote = false;
    for (let i = 0; i < line.length; i++) { if (line[i] === '"') quote = !quote; else if (line[i] === ':' && !quote) { at = i; break; } }
    if (at < 1) return null;
    const [name, ...params] = line.slice(0, at).split(';');
    return { name: name.split('.').pop().toUpperCase(), params: params.map(p => p.toUpperCase().replace(/"/g, '')), value: line.slice(at + 1) };
  };
  // Linhas compridas vêm dobradas: continuam na de baixo com um espaço na frente ou, no jeito antigo, com um "=" no fim.
  const lines = text => {
    const out = [];
    let soft = false;
    for (const raw of text.split(/\r\n|\r|\n/)) {
      if (soft) out[out.length - 1] += raw;
      else if (/^[ \t]/.test(raw) && out.length) { if (!/^(\w+\.)?(PHOTO|LOGO|KEY|SOUND)\b/i.test(out[out.length - 1])) out[out.length - 1] += raw.slice(1); continue; }
      else out.push(raw);
      soft = /ENCODING=QUOTED-PRINTABLE|;QUOTED-PRINTABLE/i.test(out[out.length - 1].split(':')[0]) && raw.endsWith('=');
      if (soft) out[out.length - 1] = out[out.length - 1].slice(0, -1);
    }
    return out;
  };

  // "1990-05-12", "19900512", "--05-12" e "--0512". O iPhone escreve 1604 quando a pessoa não sabe o ano.
  const birthday = (text, omit) => {
    const [, y, m, d] = text.trim().match(/^(\d{4}|--)-?(\d{2})-?(\d{2})(?:$|T|\s)/) || [];
    if (!m) return null;
    const day = Number(d), month = Number(m), year = Number(y), now = new Date().getFullYear();
    if (month < 1 || month > 12 || day < 1 || day > new Date(2024, month, 0).getDate()) return null;
    return { d: day, m: month, y: year > 1900 && year <= now && year !== omit ? year : null };
  };

  const card = props => {
    const one = name => props.find(p => p.name === name && p.value.trim()), say = (p, parts) => { const text = p.params.some(q => q.includes('QUOTED-PRINTABLE')) ? quoted(p.value, p.params.find(q => q.startsWith('CHARSET='))?.slice(8)) : p.value; return parts ? split(text) : unescape(text); };
    const full = one('FN'), parts = one('N'), nick = one('NICKNAME');
    let name = full ? say(full) : '';
    if (!name && parts) { const [last, first, middle] = say(parts, true); name = [first, middle, last].filter(Boolean).join(' '); }
    if (!name && nick) name = say(nick);
    // Só número ou só e-mail não é nome de gente.
    if (!name || !/\p{L}/u.test(name) || /^\S+@\S+$/.test(name)) return null;
    const phones = props.filter(p => p.name === 'TEL' && !p.params.some(q => q.includes('FAX') || q.includes('PAGER'))).map(p => {
      const wa = p.params.find(q => q.startsWith('WAID='))?.slice(5), kind = p.params.join(' '), number = wa ? `+${wa}` : unescape(p.value).replace(/^tel:/i, '').replace(/;.*$/, '');
      return { number, rank: (wa ? 8 : 0) + (/CELL|IPHONE|MOBILE/.test(kind) ? 4 : 0) + (/PREF/.test(kind) ? 2 : 0) };
    }).filter(p => p.number.replace(/\D/g, '').length >= 8).sort((a, b) => b.rank - a.rank);
    const born = one('BDAY'), omit = Number(born?.params.find(p => p.startsWith('X-APPLE-OMIT-YEAR='))?.slice(18)) || 1604;
    return { name: name.slice(0, 80), phone: phones[0]?.number.slice(0, 30) || '', birthday: born ? birthday(say(born), omit) : null };
  };

  const read = text => {
    const out = [];
    let props = null;
    for (const line of lines(text)) {
      if (/^BEGIN:VCARD/i.test(line)) props = [];
      else if (/^END:VCARD/i.test(line)) { const one = props && card(props); if (one) out.push(one); props = null; }
      else if (props) { const p = property(line); if (p) props.push(p); }
    }
    return tidy(out);
  };
  // Arquivo antigo pode vir em outro alfabeto: se aparecer letra quebrada, tenta o jeito velho.
  const decode = buffer => { const text = new TextDecoder().decode(buffer); return text.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(buffer) : text; };

  const trim = name => name.replace(/^[^\p{L}\p{N}]+/u, '') || name;
  const tail = phone => phone.replace(/\D/g, '').slice(-8);
  const same = (a, b) => (tail(a.phone).length === 8 && tail(a.phone) === tail(b.phone)) || plain(a.name) === plain(b.name);
  // A mesma pessoa aparece duas vezes na agenda: vira uma só, com o que cada uma sabia.
  const tidy = list => {
    const byName = new Map(), out = [];
    for (const c of list) {
      const key = plain(c.name), twin = byName.get(key);
      if (twin) { twin.phone ||= c.phone; twin.birthday ||= c.birthday; } else { const one = { ...c }; byName.set(key, one); out.push(one); }
    }
    return out.sort((a, b) => trim(a.name).localeCompare(trim(b.name), 'pt-BR'));
  };
  // Quem já mora no céu não vira planeta de novo: só ganha o que faltava.
  const meet = (list, people) => list.map((c, i) => {
    const p = people.find(q => plain(q.name) === plain(c.name)) || people.find(q => same(q, c));
    const gains = p ? [!p.birthday && c.birthday && 'aniversário', !p.phone && c.phone && 'número'].filter(Boolean) : [];
    return { ...c, id: String(i), known: p?.id || null, gains };
  });
  return { read, decode, meet, tidy, plain };
})();
if (typeof module !== 'undefined') module.exports = Contatos;
