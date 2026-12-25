// Cofre: as cópias do céu que o app guarda sozinho neste aparelho, e o jeito de juntar uma cópia sem perder ninguém.
const Cofre = (() => {
  const rules = () => (typeof Oi !== 'undefined' ? Oi : require('./logic.js'));
  const names = () => (typeof Contatos !== 'undefined' ? Contatos : require('./contatos.js'));

  // Chave de uma cópia: dia, hora e o motivo. Ex.: 2026-12-24T08:15~dia
  const key = (day, time, why) => `${day}T${time}~${why}`;
  const parse = k => { const [, day, time, why] = String(k).match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})~([a-z]+)$/) || []; return day ? { key: k, day, time, why } : null; };
  // Ficam as dos últimos 7 dias usados, a primeira de cada um dos últimos 6 meses e as 3 últimas de antes de uma mudança grande.
  const extra = keys => {
    const all = keys.map(parse), bad = keys.filter((_, i) => !all[i]), list = all.filter(Boolean).sort((a, b) => (a.key < b.key ? 1 : -1));
    const daily = list.filter(c => c.why === 'dia'), keep = new Set([...daily.slice(0, 7), ...list.filter(c => c.why !== 'dia').slice(0, 3)].map(c => c.key)), months = new Map();
    for (const c of daily) months.set(c.day.slice(0, 7), c.key);
    for (const k of [...months.values()].slice(0, 6)) keep.add(k);
    return [...bad, ...list.map(c => c.key).filter(k => !keep.has(k))];
  };

  // Mesma pessoa: o mesmo cadastro ou, se ela foi cadastrada de novo, o mesmo nome. Quem já tem par pelo cadastro não vale pelo nome.
  const twin = (list, p, taken = []) => list.find(q => q.id === p.id) || list.find(q => names().plain(q.name) === names().plain(p.name) && !taken.some(x => x.id === q.id));
  const union = (a = [], b = [], same) => [...a, ...b.filter(x => !a.some(y => y.id === x.id || same(x, y)))];
  // Junta duas versões da mesma pessoa: nada do que está aqui se perde, e o que falta vem da cópia.
  const both = (p, q) => {
    const text = (x, y) => x.text === y.text, gifts = union(p.gifts, q.gifts, text).map(g => { const other = q.gifts.find(x => x.id === g.id); return !g.done && other?.done ? { ...g, done: true, ...(other.doneAt && { doneAt: other.doneAt }) } : g; });
    const caps = union(p.capsules, q.capsules, (x, y) => x.text === y.text && x.open === y.open).map(c => { const other = q.capsules?.find(x => x.id === c.id); return !c.opened && other?.opened ? { ...c, opened: other.opened } : c; });
    const low = p.likes.map(l => l.toLowerCase());
    return {
      ...q, ...p, phone: p.phone || q.phone, birthday: p.birthday ? { ...p.birthday, y: p.birthday.y || (q.birthday?.d === p.birthday.d && q.birthday?.m === p.birthday.m ? q.birthday.y : null) } : q.birthday,
      likes: [...p.likes, ...q.likes.filter(l => !low.includes(l.toLowerCase()))], gifts, notes: union(p.notes, q.notes, text),
      talks: union(p.talks, q.talks, (x, y) => x.date === y.date && x.note === y.note && x.via === y.via), reminders: union(p.reminders, q.reminders, (x, y) => x.text === y.text && x.date === y.date), ...(caps.length && { capsules: caps }),
    };
  };
  const merge = (mine, theirs) => {
    const used = new Set(), out = mine.map(p => { const q = twin(theirs.filter(x => !used.has(x)), p, mine); if (!q) return p; used.add(q); return both(p, q); });
    return [...out, ...theirs.filter(q => !used.has(q))];
  };
  // O que muda ao trocar o céu de agora pela cópia: quem volta, quem sai e quantas conversas daqui ela não tem.
  const compare = (mine, theirs) => {
    const back = theirs.filter(q => !twin(mine, q)), gone = mine.filter(p => !twin(theirs, p)), count = list => list.reduce((n, p) => n + p.talks.length, 0);
    return { back, gone, fewer: Math.max(0, count(mine.filter(p => !gone.includes(p))) - count(theirs.filter(q => !back.includes(q)))) };
  };

  // Hora de lembrar da cópia em arquivo? Só com 3 pessoas ou mais, dois meses depois da última e no máximo uma vez a cada dois meses.
  const EVERY = 60;
  const due = ({ people, file = null, asked = null }, now) => people >= 3 && !!asked && [file, asked].every(d => !d || rules().diffDays(d, now) >= EVERY);
  // Quem acabou de chegar só ouve falar disso depois de uns dez dias de uso.
  const start = now => rules().addDays(now, 10 - EVERY);

  // No iPhone, o navegador apaga o que um site guardou depois de 7 dias sem visita. O app da tela de início escapa disso.
  // Vale chamar pra mudança cedo, com pouca gente; "depois" descansa uns dias, e quem já levou não ouve mais.
  const REST = 5;
  const move = ({ people, apple, installed, moved = false, later = null }, now) => people > 0 && !!apple && !installed && !moved && (!later || rules().diffDays(later, now) >= REST);

  // O que vai junto no arquivo além das pessoas: figurinhas, cartas, perguntas já feitas, o dia combinado. Cada tela confere o seu ao abrir.
  const EXTRAS = ['album', 'cartas', 'pontes', 'perguntas', 'terreno', 'ritual', 'correio', 'estrela', 'dicas'].map(k => `mundim-${k}`), BIG = 200000;
  const pack = get => Object.fromEntries(EXTRAS.map(k => [k, get(k)]).filter(([, v]) => typeof v === 'string' && v && v.length <= BIG));
  const unpack = text => {
    let data = null; try { data = JSON.parse(text)?.mais; } catch { return {}; }
    return data && typeof data === 'object' && !Array.isArray(data) ? pack(k => (Object.hasOwn(data, k) ? data[k] : null)) : {};
  };

  // O armário de verdade: o banco do navegador, separado da lista principal.
  const box = () => new Promise((yes, no) => { const r = indexedDB.open('mundim-copias', 1); r.onupgradeneeded = () => r.result.createObjectStore('copias'); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
  const work = async (mode, fn) => {
    const db = await box();
    try { return await new Promise((yes, no) => { const t = db.transaction('copias', mode), r = fn(t.objectStore('copias')); t.oncomplete = () => yes(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
  };
  const list = async () => (await work('readonly', s => s.getAllKeys())).map(parse).filter(Boolean).sort((a, b) => (a.key < b.key ? 1 : -1));
  const read = k => work('readonly', s => s.get(k));
  const keep = async (text, why = 'dia') => {
    const d = new Date(), day = rules().today(), time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, now = await list();
    if (why === 'dia' && now.some(c => c.why === 'dia' && c.day === day)) return;
    await work('readwrite', s => s.put(text, key(day, time, why)));
    const old = extra([...now.map(c => c.key), key(day, time, why)]);
    if (old.length) await work('readwrite', s => { for (const k of old) s.delete(k); });
  };

  // Link aberto de dentro de uma rede social: o navegador embutido guarda tudo separado, e a lista não aparece no navegador de verdade.
  const inside = ua => (/Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /musical_ly|BytedanceWebview|TikTok/i.test(ua) ? 'TikTok' : /LinkedInApp/.test(ua) ? 'LinkedIn' : /Twitter for/.test(ua) ? 'X' : '');

  return { key, parse, inside, extra, merge, compare, due, start, move, pack, unpack, list, read, keep };
})();
if (typeof module !== 'undefined') module.exports = Cofre;
