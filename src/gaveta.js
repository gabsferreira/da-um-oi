// As gavetas: o que é opcional espera fechado, com uma pista do que tem dentro. Quem abre uma gaveta encontra ela aberta em todo mundim.
const Gaveta = (() => {
  // Os passeios do Hoje chegam aos poucos: com uma pessoa só no céu, o que importa é o oi. from: quanta gente precisa ter.
  const OUTINGS = [
    { key: 'treno', from: 1 },
    { key: 'galera', from: 2 },
    { key: 'fios', from: 3 },
    { key: 'gazeta', from: 3 },
    { key: 'sonho', from: 3 },
    { key: 'regar', from: 4 },
    { key: 'tudo', from: 3 },
  ];
  // has: { treno, regar, sonho }, o que existe agora.
  const outings = (n, has = {}) => OUTINGS.filter(q => n >= q.from && (!(q.key in has) || has[q.key])).map(q => q.key);
  const clean = list => (Array.isArray(list) ? [...new Set(list.filter(k => typeof k === 'string' && /^[a-z]{2,16}$/.test(k)))].slice(0, 40) : []);
  // Põe o miolo de uma seção pronta dentro da gaveta. O título vira o puxador. hint: a pista ao lado dele, já em HTML seguro.
  const fold = (key, html, { hint = '', open = false } = {}) => {
    const m = html.match(/^\s*(<section[^>]*>)<h2>([\s\S]*?)<\/h2>([\s\S]*)<\/section>\s*$/);
    if (!m) return html;
    return `${m[1]}<details class="fold" data-fold="${key}"${open ? ' open' : ''}><summary><h3>${m[2]}</h3>${hint ? `<span class="soft">${hint}</span>` : ''}</summary><div class="fold-in">${m[3]}</div></details></section>`;
  };
  // Quem vem antes e quem vem depois na lista. Ela dá a volta; com duas pessoas, só existe a outra.
  const beside = (list, id) => {
    const i = list.findIndex(p => p.id === id), n = list.length;
    return i < 0 || n < 2 ? { prev: null, next: null, at: 0, of: n } : { prev: n > 2 ? list[(i + n - 1) % n] : null, next: list[(i + 1) % n], at: i + 1, of: n };
  };
  return { outings, clean, fold, beside };
})();
if (typeof module !== 'undefined') module.exports = Gaveta;
