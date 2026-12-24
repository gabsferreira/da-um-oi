// O postal da turma: os mundins de uma constelação juntos na mesma imagem, pra mandar no grupo.
const Turma = (() => {
  const W = 1080, WIDE = 980, FLOOR = 985, MAX = 12, FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';
  // Quantos planetas moram em cada fileira. Uma fileira se encaixa no vão da outra.
  const ROWS = { 1: [1], 2: [1, 1], 3: [1, 2], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3], 10: [3, 4, 3], 11: [4, 3, 4], 12: [4, 4, 4] };
  // Céu do cartão em cada hora: três cores, de cima pra baixo, e quanto das estrelas aparece.
  const SKIES = { manha: [['#a98bb4', '#f6bfa6', '#ffd3b8'], 0.25], dia: [['#7fa6e8', '#c3b6ec', '#ffd9c4'], 0.2], tarde: [['#6a5486', '#d183a4', '#ffb98d'], 0.55], noite: [['#1b1546', '#43307c', '#a35f97'], 1] };

  // Cada lugar: centro e raio, no tamanho do postal. O canto de cima à esquerda é do carimbo.
  const seats = n => {
    if (n < 1) return [];
    if (n === 1) return [{ x: 540, y: 610, r: 300 }];
    if (n === 2) return [{ x: 735, y: 425, r: 200 }, { x: 335, y: 715, r: 200 }];
    const rows = ROWS[Math.min(MAX, n)], top = rows[0] > 2 ? 272 : 205, tall = (FLOOR - top) / rows.length, wide = WIDE / Math.max(...rows), r = Math.min((tall - 48) / 2 * (rows.length > 2 ? 1.05 : 1), wide * 0.45);
    return rows.flatMap((many, i) => Array.from({ length: many }, (_, j) => {
      // Fileiras iguais andam meio passo pros lados, pra não virar tabela.
      const same = many === rows[i - 1] || many === rows[i + 1], slip = same ? (i % 2 ? -1 : 1) * Math.min(wide * 0.12, (W - 92 - wide * many) / 2 + wide / 2 - r) : many === 1 ? 90 : 0;
      return { x: W / 2 + (j - (many - 1) / 2) * wide + slip, y: top + tall * i + (tall - 48) / 2 + ((i + j) % 2 ? 8 : -8), r };
    }));
  };
  // O fio da constelação: uma fileira vai, a outra volta.
  const ties = n => { let at = 0; const path = (ROWS[Math.min(MAX, n)] || []).flatMap((many, i) => { const row = Array.from({ length: many }, (_, j) => at + j); at += many; return i % 2 ? row.reverse() : row; }); return path.slice(1).map((b, i) => [path[i], b]); };

  const ALWAYS = ['Olha a gente no mesmo céu', 'Saudade dessa turma', 'Bora marcar alguma coisa?', 'Que bom ter vocês por perto', 'Todo mundo tem um mundim aqui', 'Um oi pra turma inteira'];
  const FEASTS = { natal: 'Feliz Natal, gente!', anonovo: 'Feliz ano novo, gente!', carnaval: 'Bom Carnaval, gente!', pascoa: 'Feliz Páscoa, gente!', junina: 'Bora pro arraiá, gente?', amigo: 'Feliz Dia do Amigo, gente!', bruxas: 'Doces ou travessuras, gente?' };
  // born: nome de quem faz festa hoje.
  // always: as frases de todo dia, quando o postal não é de uma constelação só.
  const lines = ({ born = [], feast = null, always = ALWAYS } = {}) => [...(born.length === 1 ? [`Hoje a festa é de ${born[0]}!`] : born.length ? ['Hoje tem festa em dobro!'] : []), ...(FEASTS[feast] ? [FEASTS[feast]] : []), ...always];

  // who: [{ name, initials, tone, image }]. Sem retrato, vai um planetinha simples com as iniciais.
  const paint = (pen, { w, h, who, rest = 0 }) => {
    const k = w / W, spots = seats(who.length);
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, w, h); pen.setTransform(k, 0, 0, k, 0, 0);
    pen.lineCap = 'round'; pen.strokeStyle = 'rgba(255,255,255,.92)'; pen.lineWidth = 6; pen.setLineDash([1, 15]);
    for (const [a, b] of ties(who.length)) { const p = spots[a], q = spots[b]; pen.beginPath(); pen.moveTo(p.x, p.y); pen.lineTo(q.x, q.y); pen.stroke(); }
    pen.setLineDash([]);
    who.forEach(({ initials, tone, image }, i) => {
      const { x, y, r } = spots[i];
      const halo = pen.createRadialGradient(x, y, r * 0.5, x, y, r * 1.22); halo.addColorStop(0, 'rgba(255,244,222,.5)'); halo.addColorStop(1, 'rgba(255,244,222,0)'); pen.fillStyle = halo; pen.beginPath(); pen.arc(x, y, r * 1.22, 0, 7); pen.fill();
      // O retrato tem uma folga em volta: aumenta um tiquinho.
      if (image) { const s = r * 1.12; pen.drawImage(image, x - s, y - s, s * 2, s * 2); return; }
      const q = r * 0.76, ball = pen.createRadialGradient(x - q * 0.35, y - q * 0.4, q * 0.1, x, y, q); ball.addColorStop(0, '#fff'); ball.addColorStop(0.35, tone); ball.addColorStop(1, tone); pen.fillStyle = ball; pen.beginPath(); pen.arc(x, y, q, 0, 7); pen.fill();
      pen.fillStyle = '#2b1c3f'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `600 ${q * 0.62}px ${FONT}`; pen.fillText(initials, x, y + q * 0.04);
    });
    // Os nomes por último, por cima de qualquer planeta vizinho.
    who.forEach(({ name }, i) => {
      const { x, y, r } = spots[i], size = r > 130 ? 36 : 30, room = r * 2 + 6; let s = size;
      pen.font = `600 ${s}px ${FONT}`; while (s > 20 && pen.measureText(name).width > room - 36) pen.font = `600 ${--s}px ${FONT}`;
      let text = name; while (text.length > 3 && pen.measureText(text).width > room - 36) text = `${text.replace(/…$/, '').slice(0, -1)}…`;
      const wide = pen.measureText(text).width + 36, tall = size * 1.44, top = y + r - 4;
      pen.fillStyle = '#fdf6f1'; pen.beginPath(); pen.roundRect(x - wide / 2, top, wide, tall, tall / 2); pen.fill();
      pen.fillStyle = '#2b1c3f'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(text, x, top + tall * 0.53);
    });
    if (rest) { pen.fillStyle = '#fff'; pen.textAlign = 'right'; pen.textBaseline = 'middle'; pen.font = `600 34px ${FONT}`; pen.shadowColor = 'rgba(40,20,70,.5)'; pen.shadowBlur = 12; pen.fillText(`e mais ${rest}`, W - 84, 96); pen.shadowBlur = 0; }
  };
  return { MAX, SKIES, seats, ties, lines, paint };
})();
if (typeof module !== 'undefined') module.exports = Turma;
