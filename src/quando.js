// A data de aniversário do jeito que a pessoa escrever: 12/3, 12 de março, 12 mar 90, 1203. O dia vem primeiro, como a gente fala.
const Quando = (() => {
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const monthOf = w => (w.length < 3 ? -1 : MONTHS.findIndex(m => plain(m).startsWith(w) || (w.length > 4 && plain(m).startsWith(w.slice(0, 4)))));
  const LOST = 'Não entendi a data. Tente assim: 12/3 ou 12 de março.';
  // Devolve { birthday: { d, m, y } } (y pode ser null), { birthday: null } se ficou em branco, ou { error }.
  const read = (text, today) => {
    const raw = plain(String(text ?? '')).replace(/[ºª°]/g, '').trim(), now = Number(today.slice(0, 4));
    if (!raw) return { birthday: null };
    let d, m, y = null, nums, bits;
    const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), solid = raw.match(/^(\d{2})(\d{2})(\d{2}|\d{4})?$/);
    if (raw === 'hoje') [, m, d] = today.split('-').map(Number);
    else if (iso) [y, m, d] = iso.slice(1).map(Number);
    else if (solid) { [d, m] = [Number(solid[1]), Number(solid[2])]; y = solid[3] ?? null; }
    else {
      const parts = raw.match(/\d+|[a-z]+/g) || [], words = parts.filter(w => /^[a-z]/.test(w) && !['de', 'do', 'dia', 'em', 'o', 'primeiro'].includes(w));
      nums = parts.filter(w => /^\d/.test(w)); if (parts.includes('primeiro')) nums.unshift('1');
      bits = words.map(monthOf);
      if (words.length > 1 || bits.includes(-1)) return { error: LOST };
      if (words.length) { m = bits[0] + 1; [d, y = null] = nums; if (!nums.length) return { error: 'Falta o dia. Ex.: 12 de março.' }; if (nums.length > 2) return { error: LOST }; }
      else { if (nums.length === 1) return { error: 'Falta o mês. Ex.: 12/3.' }; if (nums.length !== 3 && nums.length !== 2) return { error: LOST }; [d, m, y = null] = nums; m = Number(m); }
      d = Number(d);
    }
    // 3/25 só pode ser 25 de março.
    if (m > 12 && d <= 12) [d, m] = [m, d];
    if (y !== null) {
      const short = String(y).length <= 2; y = Number(y);
      if (short) y += y <= now % 100 ? Math.floor(now / 100) * 100 : Math.floor(now / 100) * 100 - 100;
      if (y <= 1900 || y > now) return { error: 'Confira o ano de nascimento.' };
    }
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= new Date(y || 2024, m, 0).getDate())) return { error: 'Essa data não existe. Confira o dia e o mês.' };
    return { birthday: { d, m, y } };
  };
  const say = b => (b ? `${b.d === 1 ? '1º' : b.d} de ${MONTHS[b.m - 1]}${b.y ? ` de ${b.y}` : ''}` : '');
  return { read, say };
})();
if (typeof module !== 'undefined') module.exports = Quando;
