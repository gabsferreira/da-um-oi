// Álbum do céu: figurinhas do que já aconteceu entre você e seus amigos e do que você descobriu mexendo nos mundins.
// Sem contagem do que falta: cada página dá no máximo uma pista, e figurinha colada não sai mais.
const Album = (() => {
  const rules = () => (typeof Oi === 'undefined' ? require('./logic.js') : Oi), feasts = () => (typeof Festas === 'undefined' ? require('./festas.js') : Festas);

  // ---------- desenhos ----------
  // Tudo num quadro de 64 por 64. A borda branca de figurinha nasce do próprio contorno, no estilo da página.
  const PINK = '#ff93ba', PEACH = '#ffb48c', SUN = '#ffd35c', MINT = '#86dcb4', LEAF = '#3fae85', SKY = '#8fc6ff', LILAC = '#bda4ff', GRAPE = '#7c5cd6', CREAM = '#fff0d6', INK = '#4a3573', WOOD = '#b98058', RED = '#ea5f7e';
  const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`, o = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`, e = (x, y, a, b, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" ${more}/>`;
  const line = (d, color, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const box = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const face = (x, y, k = 1, shut = false) => `<g transform="translate(${x} ${y}) scale(${k})">${shut ? line('M-8.500 0q2 2.200 4 0M4.500 0q2 2.200 4 0', INK, 1.8) : o(-6, 0, 1.9, INK) + o(6, 0, 1.9, INK) + o(-5.300, -.7, .6, '#fff') + o(6.700, -.7, .6, '#fff')}${line('M-2.800 2.800q2.800 2.800 5.600 0', INK, 1.7)}${e(-9.600, 3.300, 2.300, 1.400, '#ff6f9c', 'opacity=".5"')}${e(9.600, 3.300, 2.300, 1.400, '#ff6f9c', 'opacity=".5"')}</g>`;
  const heart = (x, y, k, fill, more = '') => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 9C-6 4.500-10 1-10-3.500-10-7-7.500-9-5-9-2.800-9-1-7.800 0-6 1-7.800 2.800-9 5-9 7.500-9 10-7 10-3.500 10 1 6 4.500 0 9Z" fill="${fill}" ${more}/>`;
  const spark = (x, y, k, fill) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-7C.9-1.900 1.900-.9 7 0 1.900.9.9 1.900 0 7-.9 1.900-1.900.9-7 0-1.900-.9-.9-1.900 0-7Z" fill="${fill}"/>`;
  const star = (x, y, r, fill) => { const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .56 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }); return `<path d="M${pts.join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="${(r * .22).toFixed(1)}" stroke-linejoin="round"/>`; };
  const bloom = (x, y, r, fill, eye = SUN) => Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI * .4; return o((x + Math.cos(a) * r).toFixed(1), (y + Math.sin(a) * r).toFixed(1), (r * .72).toFixed(1), fill); }).join('') + o(x, y, (r * .62).toFixed(1), eye);
  const cloud = (x, y, k, fill) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-16 9a8 8 0 0 1-1-16A11 11 0 0 1 3-13a9.500 9.500 0 0 1 14 7A7.600 7.600 0 0 1 16 9Z" fill="${fill}"/>`;

  const ART = {
    oi: () => p('M32 8c14.500 0 25 8.300 25 19.500S46.500 47 32 47c-2.800 0-5.500-.3-8-.9L12.500 54l1.700-12.200C9.700 38.300 7 33.200 7 27.500 7 16.300 17.500 8 32 8Z', PINK) + p('M32 11.500c-9 0-16.500 3.600-19.800 9 5-3.300 11.400-5 19.800-5s14.800 1.700 19.800 5c-3.300-5.400-10.800-9-19.800-9Z', '#fff', 'opacity=".35"') + face(32, 27, 1.250),
    flor: () => line('M32 38c0 8 0 12-1 19', LEAF, 3.4) + p('M31 51c-8 1-12-3-13-8 7-1 12 2 13 8Z', MINT) + p('M32 54c7 0 11-4 11-9-7 0-11 3-11 9Z', LEAF) + bloom(32, 23, 11.5, PINK) + o(32, 23, 9.500, SUN) + face(32, 22.500, .78),
    abraco: () => o(22, 35, 15, PEACH) + o(42, 35, 15, LILAC) + face(20, 35, .74, true) + face(44, 35, .74, true) + heart(32, 14, .75, RED),
    voz: () => box(19, 8, 26, 48, 7, GRAPE) + box(22, 14, 20, 34, 3.500, '#dfeaff') + face(32, 30, .86) + o(32, 52, 1.700, '#dfeaff') + line('M13 24c-3 5-3 11 0 16M51 24c3 5 3 11 0 16M7.500 20c-4.500 8-4.500 16 0 24M56.500 20c4.500 8 4.500 16 0 24', PINK, 2.6),
    volta: () => Array.from({ length: 9 }, (_, i) => `<path transform="rotate(${i * 40} 34 27)" d="M34 4.500 37 11h-6Z" fill="${PEACH}" stroke="${PEACH}" stroke-width="2" stroke-linejoin="round"/>`).join('') + o(34, 27, 15, SUN) + face(34, 25, .95) + cloud(27, 46, 1.050, '#dcecff') + cloud(47, 49, .62, '#c4dcff'),
    galera: () => o(18, 38, 13, MINT) + o(46, 38, 13, SKY) + o(32, 28, 14.500, PEACH) + face(16.500, 39, .6) + face(47.500, 39, .6) + face(32, 26, .8) + spark(12, 15, .8, SUN) + spark(52, 14, .95, PINK),
    desejo: () => p('M18 20h28c5 6 7 12 7 20 0 11-6 17-21 17s-21-6-21-17c0-8 2-14 7-20Z', '#cfe6ff') + star(32, 38, 13, SUN) + face(32, 38.500, .7) + box(17, 10, 30, 9, 4, WOOD) + p('M17 25c-3 6-4 11-3.500 17', 'none', 'stroke="#fff" stroke-width="2.600" stroke-linecap="round"') + spark(46, 28, .5, '#fff'),
    mascote: () => e(23, 18, 5.500, 13, CREAM, 'transform="rotate(-10 23 18)"') + e(41, 18, 5.500, 13, CREAM, 'transform="rotate(10 41 18)"') + e(23, 19, 2.600, 9, PINK, 'transform="rotate(-10 23 19)"') + e(41, 19, 2.600, 9, PINK, 'transform="rotate(10 41 19)"') + e(32, 41, 18, 16, CREAM) + face(32, 40, 1.100) + p('M32 39.500 30.200 38h3.600Z', RED) + bloom(47, 29, 3.600, LILAC),
    balao: () => p('M32 5c12 0 20 8 20 19 0 9-7 15-13 21H25c-6-6-13-12-13-21C12 13 20 5 32 5Z', PINK) + p('M32 5c5 0 8 9 8 19 0 9-3 16-5 21h-6c-2-5-5-12-5-21 0-10 3-19 8-19Z', CREAM) + face(32, 23, .85) + line('M27 45l1 6M37 45l-1 6', INK, 1.5) + box(26, 50, 12, 9, 3, WOOD) + line('M26.500 54h11', '#8f5c3a', 1.5),
    anel: () => o(32, 32, 16, SKY) + p('M18 26c5-3 9 1 13-2s8-5 13-1c-2-4-7-7-12-7s-11 3-14 10Z', MINT) + face(32, 32, .9) + line('M15.500 28C7 32 4 36.500 6 40c3.500 6 18 4 31-1.500S60.500 24 58 19c-1.500-3-5.500-3-11-1.500', LILAC, 4) + bloom(8, 39, 3.400, PINK) + bloom(26, 43, 3.400, SUN, RED) + bloom(45, 35.500, 3.400, PINK) + bloom(57, 22, 3.400, CREAM),
    parabens: () => box(30.500, 13, 3.400, 11, 1.700, SKY) + p('M32.200 4c3 3.500 3.200 5 3.200 6a3.200 3.200 0 0 1-6.400 0c0-1 .2-2.500 3.200-6Z', SUN) + box(12, 30, 40, 24, 6, PEACH) + p('M12 34c0-7 4-11 10-11h20c6 0 10 4 10 11v3c-2 4-6 4-8 0-2 4-6 4-8 0-2 4-6 4-8 0-2 4-6 4-8 0-2 4-6 4-8 0Z', PINK) + face(32, 45.500, .9) + e(32, 55.500, 25, 3.500, '#e6dcff'),
    presente: () => box(11, 28, 42, 28, 5, SKY) + box(8, 20, 48, 12, 4, '#6fb0fa') + box(28, 20, 8, 36, 0, SUN) + p('M32 20C24 20 16 17 17 11c.8-5 10-4 15 9 5-13 14.200-14 15-9 1 6-7 9-15 9Z', SUN) + o(32, 18.500, 3.600, PEACH) + face(32, 44, .8),
    capsula: () => p('M10 32c0-13 9-21 22-21s22 8 22 21Z', LILAC) + line('M22 13.500c-2 6-3 11-3 18M32 11v20M42 13.500c2 6 3 11 3 18', '#9a7cec', 2.2) + p('M10 33h44c0 14-9 22-22 22S10 47 10 33Z', '#a98cf7') + box(8, 29.500, 48, 6, 3, SUN) + heart(32, 33, .85, RED) + line('M27.500 45.500q4.500 3.600 9 0', INK, 1.7) + o(23, 43, 1.600, INK) + o(41, 43, 1.600, INK),
    aberta: () => p('M9 29 32 12l23 17v23a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4Z', PEACH) + p('M14 24V12a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v24H14Z', CREAM) + heart(32, 21, .95, RED) + p('M9 29l23 16 23-16v23a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4Z', '#ff9f7a') + p('M10 55 32 39l22 16c-1 .7-2 1-3 1H13c-1 0-2-.3-3-1Z', PEACH),
    patinhas: () => e(17, 28, 5.600, 7.500, WOOD, 'transform="rotate(-22 17 28)"') + e(26.500, 17.500, 5.800, 8, WOOD, 'transform="rotate(-6 26.500 17.500)"') + e(38.500, 17.500, 5.800, 8, WOOD, 'transform="rotate(6 38.500 17.500)"') + e(48, 28, 5.600, 7.500, WOOD, 'transform="rotate(22 48 28)"') + p('M32.500 30c8 0 16 9 16 17 0 6-5 8-9 7-3-.8-4-1.300-7-1.300s-4 .5-7 1.300c-4 1-9-1-9-7 0-8 8-17 16-17Z', PINK) + face(32.500, 43, .8),
    visual: () => e(32, 25, 17, 19, SUN) + e(32, 25, 13, 15, '#d6ecff') + p('M24 34 41 16c-3-3-7-4-10-3.700L20 24c0 4 1.500 7.500 4 10Z', '#fff', 'opacity=".6"') + face(32, 26, .8) + box(28.500, 43, 7, 17, 3.500, PEACH) + o(32, 44, 3.600, SUN) + spark(52, 12, .95, PINK) + spark(11, 40, .7, LILAC),
    casa: () => box(41, 12, 7, 13, 2, WOOD) + p('M15 28h34v24a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4Z', CREAM) + p('M32 7 58 29c1.500 1.500.6 3.500-1.500 3.500h-49C5.400 32.500 4.500 30.500 6 29Z', RED) + face(32, 40, .85) + p('M28 56v-5.500a4 4 0 0 1 8 0V56Z', GRAPE) + heart(50.500, 7, .36, PINK) + bloom(19, 54, 2.800, LILAC),
    constelacao: () => o(32, 32, 25, '#3d2d7c') + p('M12 22c8-9 26-13 38-4-4-8-11-11-18-11-9 0-17 6-20 15Z', '#6a50b8') + line('M17 39 27 24l14 6 7-11M41 30l-3 15', '#b9a6ff', 1.6, 'stroke-dasharray="1 3.400"') + star(17, 39, 4, SUN) + star(27, 24, 5, '#fff') + star(41, 30, 6, SUN) + star(48, 19, 4, PINK) + star(38, 46, 4.500, '#bfe0ff'),
    ponte: () => [[24, RED], [20, SUN], [16, MINT], [12, SKY]].map(([r, ink]) => line(`M${32 - r} 38A${r} ${r} 0 0 1 ${32 + r} 38`, ink, 4)).join('') + o(14, 45, 12, PEACH) + o(50, 45, 12, LILAC) + face(14, 44.500, .66) + face(50, 44.500, .66) + heart(32, 50, .5, PINK) + spark(32, 7, .7, SUN),
    lua: () => e(31, 35, 28, 10, 'none', `stroke="${SKY}" stroke-width="2.200" stroke-dasharray="1 4.500" stroke-linecap="round" transform="rotate(-24 31 35)"`) + o(28, 37, 18, MINT) + p('M12 30c6-4 10 1 15-2s8-5 13-1c-3-5-7-8-12-8-7 0-13 4-16 11Z', LEAF, 'opacity=".55"') + face(28, 38, 1) + o(52, 15, 9, SUN) + o(49, 11.500, 1.600, '#f0b94a') + o(56, 18, 1.300, '#f0b94a') + face(52, 15.500, .5) + spark(12, 11, .8, PINK),
    fios: () => box(14, 8, 36, 9, 4, WOOD) + box(14, 47, 36, 9, 4, WOOD) + box(18, 16, 28, 32, 5, PINK) + line('M18 22l28-3M18 42l28-3M18 47l28-3', '#ff6f9d', 2) + face(32, 31, .95) + line('M46 42c9 1 4 10 12 12', PINK, 2.400) + spark(56, 10, .8, SUN) + spark(8, 32, .7, LILAC),
    laco: () => p('M31 27C22 12 6 12 7 25s15 13 24 5ZM33 27C42 12 58 12 57 25s-15 13-24 5Z', RED) + p('M27 26c-6-7-14-8-14-1s8 6 14 2ZM37 26c6-7 14-8 14-1s-8 6-14 2Z', '#c93b55', 'opacity=".45"') + p('M29 32 17 57l8-3 4 6 5-25ZM35 32l12 25-8-3-4 6-5-25Z', PINK) + o(32, 29, 9, SUN) + face(32, 29, .55) + spark(10, 47, .8, LILAC) + spark(55, 46, .8, MINT),
    duvida: () => o(17, 42, 13, MINT) + o(47, 42, 13, LILAC) + face(17, 43, .72) + face(47, 43, .72) + line('M30 42h4', '#fff', 3) + p('M20 5h24a7 7 0 0 1 7 7v7a7 7 0 0 1-7 7h-8l-4 6-4-6h-8a7 7 0 0 1-7-7v-7a7 7 0 0 1 7-7Z', SUN) + line('M28.500 12.500q0-4 3.800-4 3.700 0 3.700 3.200 0 2.300-3.800 4.300v1.200', WOOD, 2.800) + o(32.200, 21.500, 1.700, WOOD),
    apresentar: () => line('M20 21q12-15 24 0', PINK, 3, 'stroke-dasharray="1 5"') + o(15, 36, 13, SKY) + o(49, 36, 13, SUN) + p('M3 32c5-3 8 1 12-1s8-4 12-1c-2-5-7-7-12-7-6 0-10 4-12 9Z', MINT) + p('M37 32c5-3 8 1 12-1s8-4 12-1c-2-5-7-7-12-7-6 0-10 4-12 9Z', PEACH) + face(15, 38, .72) + face(49, 38, .72) + line('M25 47q7 8 14 0', WOOD, 4) + heart(32, 11, .62, RED) + spark(8, 14, .7, SUN) + spark(56, 13, .7, LILAC),
    noite: () => p('M40 7C25 7 13 18 13 32s12 25 27 25c5 0 9-1.500 12-4-11-1-19-10-19-21S41 12 52 11c-3-2.500-7-4-12-4Z', SUN) + `<g transform="rotate(-8 24 34)">${face(24, 34, .66, true)}</g>` + p('M20 13c4-6 12-9 20-7-6 1-9 4-11 9Z', GRAPE) + line('M20 15c3-3 6-4 10-3', '#e6dcff', 3.6) + spark(49, 29, .95, LILAC) + spark(56, 42, .6, SKY) + spark(43, 40, .5, PINK),
    cometa: () => line('M8 55c9-15 17-22 30-29', RED, 5) + line('M14 58c8-13 15-20 27-26', SUN, 5) + line('M21 60c6-11 13-17 23-22', MINT, 5) + line('M28 61c5-9 10-14 18-18', SKY, 5) + star(43, 22, 16, SUN) + face(43, 22.500, .85),
    cafune: () => p('M13 27 14.500 9 27 18h10L49.500 9 51 27Z', PEACH) + p('M17.500 21l.8-6 5 4ZM46.500 21l-.8-6-5 4Z', PINK) + e(32, 35, 21, 18, PEACH) + face(32, 35, 1.150, true) + p('M32 36.500 30.200 34.800h3.600Z', RED) + line('M9 33l6 1.500M8.500 40l6.500-1M55 33l-6 1.500M55.500 40l-6.500-1', '#fff', 1.6) + line('M27 19.500l1 4M32 18.500v5M37 19.500l-1 4', '#e98b5d', 2.4) + heart(53, 11, .5, RED) + heart(9, 51, .4, PINK),
    voltinha: () => box(29.500, 5, 5, 13, 2.500, WOOD) + p('M10 25c0-6 9-9 22-9s22 3 22 9c0 11-14 21-22 32-8-11-22-21-22-32Z', MINT) + p('M10 25c0 3 1 6 3 9 12 4 26 4 38 0 2-3 3-6 3-9-10 5-34 5-44 0Z', PINK) + face(32, 27.500, .8) + line('M5 45c3 5 8 8 14 9M59 45c-3 5-8 8-14 9', LILAC, 2.6),
    entrar: () => heart(24, 21, 1.550, SUN) + heart(24, 21, .55, '#e59a2c') + p('M29 28 53 52l-4 5-5-1-1-5-5-1-1-5-5-1-7-7Z', SUN, `stroke="${SUN}" stroke-width="2" stroke-linejoin="round"`) + p('M31 33 50 52', 'none', 'stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".7"') + spark(49, 17, .95, PINK) + spark(16, 48, .8, LILAC),
    curioso: () => line('M42 42 55 55', GRAPE, 8) + o(27, 27, 20, LILAC) + o(27, 27, 15, '#dff2ff') + p('M15.500 25c1-7 6-11 12-11', 'none', 'stroke="#fff" stroke-width="3" stroke-linecap="round"') + face(27, 28, .95),
    visita: () => line('M25 6c-3 4 3 6 0 10M35 6c-3 4 3 6 0 10', LILAC, 2.8) + p('M46 28h4a8 8 0 0 1 0 16h-5', 'none', `stroke="${MINT}" stroke-width="4.500" stroke-linecap="round"`) + p('M10 23h38v14c0 11-7 17-19 17s-19-6-19-17Z', MINT) + e(29, 23, 19, 4.500, WOOD) + heart(29, 23.500, .28, CREAM) + face(29, 37, 1.050) + e(29, 56, 23, 3.400, '#d9ccff'),
    gazeta: () => `<g transform="rotate(-7 32 33)">${box(9, 9, 46, 48, 5, LILAC)}${box(9, 7, 43, 48, 5, CREAM)}${line('M16 15h29', RED, 4.500)}${line('M16 22h29', INK, 1.500)}${face(30.500, 33, 1.050)}${line('M16 44h12M16 49h9M34 44h11M34 49h11', LILAC, 2.600)}</g>` + spark(55, 12, 1, SUN) + spark(8, 56, .75, PINK),
    fuso: () => o(32, 32, 25, CREAM) + p('M32 7a25 25 0 0 0 0 50Z', SKY) + p('M32 7a25 25 0 0 1 0 50Z', GRAPE) + o(32, 32, 19.500, '#fff8ea') + [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return o((32 + Math.sin(a) * 16).toFixed(1), (32 - Math.cos(a) * 16).toFixed(1), 1.500, LILAC); }).join('') + line('M32 20v-3.500M32 20l7-4.500', RED, 2.600) + face(32, 33, 1.100) + o(9, 13, 7, SUN) + spark(56, 12, 1, SUN) + p('M57 45a9 9 0 1 0 3 12 7 7 0 0 1-3-12Z', SUN),
    carteiro: () => p('M14 32C5 30 1 23 3 15c6 1 12 5 15 11Z', '#dcecff') + p('M50 32c9-2 13-9 11-17-6 1-12 5-15 11Z', '#dcecff') + box(11, 20, 42, 32, 6, CREAM) + p('M12 24.500 29 38a5 5 0 0 0 6 0l17-13.500c0-3-2-4.500-5-4.500H17c-3 0-5 1.500-5 4.500Z', PINK) + heart(32, 36, .8, RED) + face(32, 45, .74) + spark(52, 10, .8, SUN) + spark(12, 55, .7, LILAC),
    filme: () => box(9, 25, 46, 31, 6, LILAC) + p('M9 25 53 13.500a3 3 0 0 1 3.700 2.100l1 3.900L11 31.500Z', GRAPE) + p('M18 22.700l6.500-1.700 3.500 5.500-6.500 1.700ZM32 19l6.500-1.700 3.500 5.500-6.500 1.700ZM46 15.300l5.500-1.400 3.400 5.500-5.400 1.400Z', CREAM) + face(32, 41, 1.05) + spark(54, 8, .8, SUN) + spark(8, 15, .7, SUN),
    carona: () => box(13, 26, 38, 32, 5, PINK) + box(28, 26, 8, 32, 0, SUN) + box(10, 19, 44, 11, 4, '#ffb3cf') + box(28, 19, 8, 11, 0, SUN) + p('M32 19c-13 0-15-13-6-13 5 0 6 8 6 13 0-5 1-13 6-13 9 0 7 13-6 13Z', RED) + face(32, 43, .95) + spark(9, 12, .8, SUN) + spark(55, 11, .8, SUN),
    role: () => `<g transform="rotate(-5 32 46)">${box(5, 33, 54, 26, 5, CREAM)}${[0, 1, 2, 3, 4, 5].flatMap(i => [0, 1, 2].filter(j => (i + j) % 2 === 0).map(j => box(5 + i * 9, 33 + j * 8.667, 9, 8.667, i % 5 || j % 2 ? 0 : 3.500, RED))).join('')}</g>` + line('M19 25C19 4 45 4 45 25', '#9a6a45', 4) + p('M13 23h38l-4.500 23a5 5 0 0 1-5 4h-19a5 5 0 0 1-5-4Z', WOOD) + box(11, 20, 42, 8, 4, '#cf9a70') + face(32, 37, .95) + heart(32, 24, .42, RED) + spark(8, 16, .8, SUN) + spark(56, 13, .7, PINK),
    terreno: () => e(32, 47, 26, 11, LEAF) + e(32, 44, 26, 11, MINT) + box(29.500, 27, 5, 20, 2, WOOD) + box(14, 9, 36, 22, 5, CREAM) + face(32, 20, .9) + bloom(14, 42, 3.600, PINK) + bloom(50, 44, 3.600, SUN) + spark(8, 14, .8, SUN) + spark(56, 13, .7, SKY),
    placa: () => line('M32 26v32', WOOD, 5) + e(32, 57, 19, 4.500, LEAF) + p('M7 10h42l9 10.500L49 31H7a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4Z', SUN) + face(28, 20.500, .95) + bloom(15, 53, 4, PINK) + bloom(49, 53, 3.600, LILAC) + spark(56, 41, .9, PEACH),
    potes: () => [[8, 25, SKY, .72], [35, 22, PINK, .82]].map(([x, y, ink, k]) => box(x, y, 21, 30, 6, '#eaf3ff') + p(`M${x} ${y + 9}q5.300-3.500 10.500 0t10.500 0v15a6 6 0 0 1-6 6h-9a6 6 0 0 1-6-6Z`, ink) + box(x + 2, y - 6, 17, 7, 2.500, WOOD) + face(x + 10.500, y + 18, k * .8)).join('') + heart(32, 10, .62, RED) + spark(12, 11, .8, SUN) + spark(54, 9, .7, SUN),
    caida: () => line('M50 8 41 19M57 19l-8 7M38 5l-4 9', SUN, 3) + star(30, 31, 20, SUN) + face(30, 30.500, .92) + cloud(19, 55, .8, '#e3ecff') + cloud(43, 54, .85, '#fff'),
    carta: () => box(29, 40, 6, 19, 2.500, WOOD) + p('M9 27c0-8 5-13 12-13h21c8 0 13 5 13 13v15a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z', SUN) + p('M9 27c0-8 5-13 12-13s12 5 12 13v18H12a3 3 0 0 1-3-3Z', '#ffc02e') + `<g transform="rotate(-9 21 12)">${box(10, 5, 23, 16, 2.500, CREAM)}${line('M12 7.500l9.500 7 9.500-7', '#e7b98a', 1.800)}${heart(21.500, 14.500, .36, RED)}</g>` + p('M11 24h20v3H11Z', '#e59a2c') + face(21, 35, .85) + line('M46 33V9', GRAPE, 3) + p('M46 8h12l-3.500 4.500L58 17H46Z', RED, `stroke="${RED}" stroke-width="1.500" stroke-linejoin="round"`) + o(46, 33, 2.600, GRAPE) + spark(7, 10, .7, PINK) + spark(57, 52, .8, SKY),
    regador: () => p('M47 30c7-3 12 0 12 6s-6 10-13 11', 'none', `stroke="${SKY}" stroke-width="4.500" stroke-linecap="round"`) + p('M24 40 9 24l5-4 14 12Z', '#6fb0fa', 'stroke="#6fb0fa" stroke-width="2" stroke-linejoin="round"') + p('M4 25 14 14l4 4L8 29Z', LILAC, `stroke="${LILAC}" stroke-width="2" stroke-linejoin="round"`) + p('M22 27h27l3 26a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4Z', SKY) + e(35.500, 27, 13.500, 3.400, '#5a9bf0') + face(35.500, 41, 1) + bloom(43, 21, 4.600, PINK) + bloom(33, 18, 5.400, PEACH) + line('M4 34v3M9 37v4M4 42v3', SKY, 3),
    sonho: () => cloud(31, 41, 1.320, '#dfe9ff') + face(31, 41, 1, true) + p('M44 9h9l-7 9h8', 'none', `stroke="${GRAPE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`) + p('M35 6h5l-4 5.500h5', 'none', `stroke="${LILAC}" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"`) + spark(12, 14, .8, SUN) + spark(55, 29, .5, PINK),
    postal: () => `<g transform="rotate(-7 32 32)">${box(8, 13, 48, 38, 3.500, CREAM)}${box(12, 17, 25, 30, 2, GRAPE)}${o(24.500, 35, 8.500, MINT)}${face(24.500, 35, .46)}${spark(17, 23, .4, '#fff')}${spark(31.500, 22, .5, SUN)}${box(42, 17, 10, 11, 1.500, PINK)}${heart(47, 22.700, .3, '#fff')}${line('M41.500 34h11M41.500 39h11M41.500 44h7', '#c9b8a0', 1.8)}</g>`,
    natal: () => p('M32 7 45 24h-6l11 14h-7l11 14H10l11-14h-7l11-14h-6Z', LEAF, `stroke="${LEAF}" stroke-width="3" stroke-linejoin="round"`) + box(28, 52, 8, 7, 2, WOOD) + star(32, 8, 5.500, SUN) + face(32, 39, .9) + o(24, 27, 2.300, RED) + o(40, 28, 2.300, SUN) + o(18, 48, 2.500, PINK) + o(46, 48, 2.500, SKY),
    anonovo: () => Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 32 32)">${line(i % 2 ? 'M32 18V10' : 'M32 16V5', [RED, SUN, MINT, SKY, PINK, LILAC][i % 6], 3.4)}</g>`).join('') + o(32, 32, 13.500, SUN) + face(32, 31.500, .9),
    carnaval: () => p('M32 16c4-7 9-9 13-12M32 16C31 9 32 5 31 2M32 16c-4-7-9-9-13-12', 'none', `stroke="${MINT}" stroke-width="5" stroke-linecap="round"`) + p('M5 25c9-3 18-6 27-1 9-5 18-2 27 1 0 14-7 23-15 23-6 0-9-4-12-8-3 4-6 8-12 8-8 0-15-9-15-23Z', GRAPE) + e(19.500, 33, 6, 4.500, '#fff') + e(44.500, 33, 6, 4.500, '#fff') + o(20.500, 33, 2.600, INK) + o(43.500, 33, 2.600, INK) + spark(32, 24, .8, SUN) + o(10, 28, 1.500, PINK) + o(54, 28, 1.500, PINK) + o(12, 53, 2, RED) + o(52, 54, 2, SKY) + o(32, 53, 2, SUN),
    pascoa: () => p('M32 6c11 0 20 17 20 30 0 13-9 21-20 21S12 49 12 36C12 23 21 6 32 6Z', SKY) + p('M14.500 25 20 20l6 5 6-5 6 5 6-5 5.500 5c1 2.500 1.700 5 2.100 7.500L46 28l-7 5-7-5-7 5-7-5-5.600 4.500c.4-2.500 1.100-5 2.100-7.500Z', PINK) + face(32, 41, 1) + o(28, 13, 2, SUN) + o(36.500, 13, 2, CREAM) + o(24, 51, 2, SUN) + o(40, 51, 2, CREAM),
    junina: () => p('M32 5c8 0 12 12 12 24s-4 24-12 24S20 41 20 29 24 5 32 5Z', SUN) + [[27, 12], [32, 10], [37, 12], [25, 18.500], [32, 17], [39, 18.500]].map(([x, y]) => e(x, y, 2.100, 2.600, '#f2b233')).join('') + face(32, 29, .85) + p('M33 58C20 58 11 48 13 31c10 2 18 11 20 27Z', MINT) + p('M31 58c13 0 22-10 20-27-10 2-18 11-20 27Z', LEAF) + p('M6 8l8 3-5 6ZM58 8l-8 3 5 6Z', RED, `stroke="${RED}" stroke-width="1.500" stroke-linejoin="round"`),
    amigo: () => heart(23, 26, 1.750, SUN) + heart(42, 38, 1.750, PINK) + face(22, 23, .66) + face(43, 35.500, .7) + spark(49, 11, .8, LILAC) + spark(12, 49, .8, SKY),
    bruxas: () => p('M31 18c-1-6 1-10 7-12l2 4c-3 1-4 4-4 8Z', LEAF) + e(17, 37, 12, 17, '#ff9a4d') + e(47, 37, 12, 17, '#ff9a4d') + e(32, 37, 15, 19, '#ffae66') + face(32, 36, 1.150) + p('M29 41.500h2.500v2.500H29Z', '#fff'),
  };

  // ---------- figurinhas ----------
  // clue: a pista de quem ainda não apareceu. tale: a história de quem já está colada (n é o nome de quem estava lá, se der).
  const PAGES = [
    { key: 'conversas', name: 'Conversas', of: [
      ['oi', 'Primeiro oi', 'Todo céu começa com um oi.', n => `O oi que começou tudo${n && `, com ${n}`}.`],
      ['flor', 'Lembrança em flor', 'Conte em poucas palavras como foi um papo e veja o que nasce.', n => `A primeira conversa${n && ` com ${n}`} que virou flor.`],
      ['abraco', 'Cara a cara', 'Tem coisa que só um encontro de verdade resolve.', n => `Um encontro ao vivo${n && ` com ${n}`}.`],
      ['voz', 'A voz do outro lado', 'Tem risada que chega inteirinha numa ligação.', n => `Uma ligação${n && ` pra ${n}`}, com voz e tudo.`],
      ['volta', 'Depois da chuva', 'Um oi depois de muito tempo vale tanto quanto os outros. Ou mais.', n => `Fazia tempo, e aí teve papo${n && ` com ${n}`}. O sol voltou na hora.`],
      ['galera', 'Todo mundo junto', 'O Hoje tem um botão pra quando a galera se encontra.', n => `Um encontro da turma, com ${n || 'todo mundo'} e companhia.`],
      ['desejo', 'Vontade no potinho', 'Às vezes aparece uma vontade em cima da cabeça de alguém.', n => `Uma vontade${n && ` de ${n}`} que virou realidade.`],
    ] },
    { key: 'lacos', name: 'Laços', of: [
      ['mascote', 'Quem chegou pra ficar', 'Dizem que no terceiro dia de papo alguém aparece no quintal.', n => `O bichinho que veio morar no mundim${n && ` de ${n}`}.`],
      ['balao', 'Volta de balão', 'Amizade de muitos papos ganha um passeio pelo céu.', n => `O balão que dá a volta no mundim${n && ` de ${n}`}.`],
      ['anel', 'Anel de flores', 'Há quem jure ter visto um planeta com um anel todo florido.', n => `O anel do mundim${n && ` de ${n}`}. Coisa rara.`],
      ['parabens', 'Parabéns no dia', 'Bolo bom é bolo no dia certo.', n => `Um oi${n && ` pra ${n}`} bem no dia do aniversário.`],
      ['presente', 'Entregue com laço', 'Aquela ideia de presente que você guardou, sabe?', n => `Um presente seu${n && ` pra ${n}`}.`],
      ['capsula', 'Recado enterrado', 'Tem terra fofinha no quintal, boa pra guardar um recado.', n => `Uma cápsula do tempo${n && ` no quintal de ${n}`}.`],
      ['aberta', 'O futuro chegou', 'Um recado enterrado só espera o dia certo.', n => `O dia em que a cápsula${n && ` de ${n}`} se abriu.`],
      ['patinhas', 'Família de patinhas', 'O bichinho de estimação de alguém também cabe no mundim.', n => `Os bichos${n && ` de ${n}`} também moram aqui.`],
      ['visual', 'Cara de um, jeito do outro', 'O guarda-roupa de quem mora no mundim abre com um toque.', n => `O visual${n && ` de ${n}`}, do jeitinho certo.`],
      ['casa', 'Casa com alma', 'As paredes lá de dentro aceitam outra cor.', n => `A casa${n && ` de ${n}`} ganhou um toque seu.`],
      ['lua', 'Gente próxima', 'Cada amigo tem gente querida girando em volta.', n => `Você contou quem gira em volta${n && ` de ${n}`}, com nome e tudo.`],
      ['ponte', 'Ponte entre mundins', 'Tem amigo que já veio junto com outro amigo.', () => 'Alguém querido que outro amigo trouxe pro seu céu.'],
      ['laco', 'Laço com nome', 'Em Quem conhece quem, um par ligado aceita dizer que laço é esse.', () => 'Dois amigos ligados, e agora o céu sabe por quê.'],
      ['constelacao', 'Turma reunida', 'Quem é da mesma turma pode brilhar junto no céu.', () => 'Amigos da mesma turma, ligados no céu.'],
    ] },
    { key: 'segredos', name: 'Segredos do mundim', of: [
      ['entrar', 'Pode entrar', 'A porta das casinhas não fica trancada.', () => 'Você bateu na porta e entrou.'],
      ['cafune', 'Cafuné', 'Tem bicho pedindo carinho por aí.', () => 'Um carinho num bichinho. Ele adorou.'],
      ['curioso', 'De cantinho em cantinho', 'Quase tudo nos planetas responde a um toque.', () => 'Você fuçou um monte de cantinhos.'],
      ['visita', 'Café com visita', 'De vez em quando um amigo aparece no mundim do outro.', () => 'Você deu um oi pra quem estava de visita.'],
      ['noite', 'Luzinhas acesas', 'Os mundins ficam diferentes depois que anoitece.', () => 'Você passou num mundim de noite.'],
      ['cometa', 'Faz um pedido', 'De noite, fique um pouquinho olhando pro céu.', () => 'Uma estrela cadente passou bem na hora.'],
      ['voltinha', 'Voltinha no espelho', 'Na frente do espelho, um toque faz alguém girar.', () => 'Uma voltinha pra mostrar o visual.'],
      ['postal', 'Direto do mundim', 'Planeta também sai bem em foto.', () => 'Seu primeiro cartão-postal.'],
      ['regador', 'Céu regado', 'Três cuidados pequenos regam um céu inteiro.', () => 'Um passeio pelo céu, um cuidado de cada vez.'],
      ['carteiro', 'Carteiro do céu', 'Em época de festa, o Hoje abre uma agência de correio.', () => 'Você levou votos de festa de mundim em mundim.'],
      ['gazeta', 'Na mosca', 'O Jornalzinho do céu publica uma charada por dia.', () => 'Você acertou a charada do Jornalzinho do céu.'],
      ['carta', 'Carta pra você', 'Tem uma caixa amarela no quintal. De vez em quando a bandeirinha sobe.', () => 'Você leu uma carta escrita num mundim.'],
      ['potes', 'Tudo cheinho', 'Cada mundim tem quatro potinhos. Papo é só um deles.', () => 'Os quatro potinhos de um mundim, cheios ao mesmo tempo.'],
      ['placa', 'Placa na entrada', 'Lugar bom merece nome. Tem um alfinete esperando na página de cada pessoa.', () => 'Você batizou um mundim.'],
      ['role', 'Rolou mesmo', '“Vamos marcar” só vale com dia e hora.', () => 'Um rolê que saiu do “vamos marcar” e aconteceu.'],
      ['terreno', 'Pedra fundamental', 'Todo mundim tem um terreninho vazio esperando uma resposta.', () => 'Você descobriu uma coisa nova sobre alguém, e nasceu um cantinho ali.'],
      ['caida', 'Caiu do céu', 'Uma vez por dia alguma coisa cai nas nuvens do Hoje.', () => 'Você achou a estrelinha que caiu nas nuvens.'],
      ['carona', 'Entrega especial', 'Em dia de festa, alguém cruza o céu do Hoje.', () => 'Um presente caiu do céu, e era uma lembrança de vocês.'],
      ['fuso', 'Dois relógios', 'Quando aqui é de tarde, em algum mundim já é de noite.', () => 'Você visitou um mundim que vive em outra hora.'],
      ['filme', 'Sessão pipoca', 'Depois de uns dias de papo, toda amizade dá um filme.', () => 'Você assistiu a uma amizade crescer, do primeiro papo até hoje.'],
      ['fios', 'Seguindo o fio', 'Em Quem conhece quem, acenda um planeta e depois toque num outro, bem longe.', () => 'Você seguiu o fio até o amigo do amigo.'],
      ['apresentar', 'Dois mundos, um oi', 'Em Quem conhece quem tem gente que ia se dar bem e ainda não sabe.', () => 'Você apresentou dois amigos. Isso não tem preço.'],
      ['duvida', 'Eles se conhecem!', 'De vez em quando o Mundim fica curioso sobre duas pessoas.', () => 'O Mundim perguntou, você respondeu, e nasceu um fio no céu.'],
      ['sonho', 'Modo sonho', 'Tem um botão com uma lua esperando você no Hoje.', () => 'Você deixou a câmera passear sozinha.'],
    ] },
    { key: 'festas', name: 'Festas do ano', of: [
      ['anonovo', 'Ano-Novo', '', n => `Um oi${n && ` pra ${n}`} na virada do ano.`],
      ['carnaval', 'Carnaval', '', n => `Um oi${n && ` pra ${n}`} em pleno Carnaval.`],
      ['pascoa', 'Páscoa', '', n => `Um oi${n && ` pra ${n}`} na semana da Páscoa.`],
      ['junina', 'Festa junina', '', n => `Um oi${n && ` pra ${n}`} em época de arraiá.`],
      ['amigo', 'Dia do Amigo', '', n => `Um oi${n && ` pra ${n}`} no dia 20 de julho.`],
      ['bruxas', 'Dia das Bruxas', '', n => `Um oi${n && ` pra ${n}`} na semana das bruxas.`],
      ['natal', 'Natal', '', n => `Um oi${n && ` pra ${n}`} em clima de Natal.`],
    ] },
  ].map(q => ({ ...q, of: q.of.map(([id, name, clue, tale]) => ({ id, name, clue, tale, page: q.key })) }));
  const ALL = PAGES.flatMap(q => q.of), byId = new Map(ALL.map(f => [f.id, f])), TOUCH = new Set(PAGES.find(q => q.key === 'segredos').of.map(f => f.id));
  // Quantas coisas diferentes precisa tocar pra ganhar a lupa.
  const CORNERS = 5;

  // O que as conversas e os mundins já contam sozinhos: Map de id pra { date, who }. Vale a primeira vez de cada coisa.
  const lived = people => {
    const R = rules(), out = new Map(), put = (id, who, date = null) => { const was = out.get(id); if (!was || (date && was.date && date < was.date)) out.set(id, { date, who }); };
    const groups = new Map();
    for (const q of people) {
      const talks = [...q.talks].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)), days = [...new Set(talks.map(t => t.date))];
      talks.forEach((t, i) => {
        put('oi', q, t.date);
        if (t.note) put('flor', q, t.date);
        if (t.via === 'Pessoalmente') put('abraco', q, t.date);
        if (t.via === 'Ligação') put('voz', q, t.date);
        if (t.gang) put('galera', q, t.date);
        if (t.wish) put('desejo', q, t.date);
        if (i && R.diffDays(talks[i - 1].date, t.date) >= Math.max(45, R.paceOf(q) * 1.6)) put('volta', q, t.date);
        if (q.birthday && R.nextBirthday(q.birthday, t.date).inDays === 0) put('parabens', q, t.date);
        const feast = feasts().of(t.date); if (feast) put(feast, q, t.date);
      });
      for (const [id, n] of [['mascote', 3], ['balao', 18], ['anel', 30]]) if (days.length >= n) put(id, q, days[n - 1]);
      for (const g of q.gifts) if (g.done) put('presente', q, g.doneAt || null);
      for (const c of q.capsules || []) { put('capsula', q, c.made); if (c.opened) put('aberta', q, c.opened); }
      if (q.pets?.length) put('patinhas', q);
      if (q.look) put('visual', q);
      if (q.casa) put('casa', q);
      if (q.moons?.length) put('lua', q);
      if (q.by && people.some(o => o.id === q.by)) put('ponte', q);
      if (Object.keys(q.kin || {}).some(id => people.some(o => o.id === id))) put('laco', q);
      if (q.group) { if (groups.has(q.group)) put('constelacao', q); groups.set(q.group, q); }
    }
    return out;
  };

  // O que fica guardado neste aparelho: { got: { id: { d, w } }, seen: [cantinhos tocados], fresh: [figurinhas ainda não vistas] }.
  const clean = raw => {
    const day = d => (rules().isDate(d) ? d : null), got = {};
    for (const [id, it] of Object.entries(raw?.got || {})) if (byId.has(id)) got[id] = { d: day(it?.d), w: typeof it?.w === 'string' ? it.w.slice(0, 40) : null };
    const texts = list => (Array.isArray(list) ? list.filter(t => typeof t === 'string').slice(0, 60) : []);
    return { got, seen: texts(raw?.seen), fresh: texts(raw?.fresh).filter(id => got[id]) };
  };
  // Cola as novidades. Exemplos aparecem no álbum, mas não ficam: quando eles vão embora, as figurinhas deles vão junto.
  const stick = (store, people) => {
    const next = { ...store, got: { ...store.got } }, news = [];
    for (const [id, { date, who }] of lived(people.filter(q => !q.sample))) if (!next.got[id]) { next.got[id] = { d: date, w: who.id }; news.push(id); }
    next.fresh = [...store.fresh, ...news];
    return { store: next, news };
  };
  // Uma descoberta de quem está mexendo no mundim. Devolve a figurinha nova, ou null.
  const touch = (store, kind, now) => {
    if (kind.startsWith('canto:')) {
      if (store.got.curioso || store.seen.includes(kind)) return { store, news: [] };
      const seen = [...store.seen, kind], next = { ...store, seen };
      return seen.length < CORNERS ? { store: next, news: [] } : touch(next, 'curioso', now);
    }
    if (!TOUCH.has(kind) || store.got[kind]) return { store, news: [] };
    return { store: { ...store, got: { ...store.got, [kind]: { d: now, w: null } }, fresh: [...store.fresh, kind] }, news: [kind] };
  };

  // As páginas prontas pra desenhar: as figurinhas coladas e uma pista só, que muda com o dia.
  const pages = (store, people, now) => {
    const samples = lived(people.filter(q => q.sample)), who = new Map(people.map(q => [q.id, q])), turn = rules().diffDays('2024-01-01', now);
    return PAGES.map(q => {
      const found = [], left = [];
      for (const f of q.of) {
        const g = store.got[f.id], s = samples.get(f.id);
        if (g) found.push({ ...f, date: g.d, who: who.get(g.w) || null, fresh: store.fresh.includes(f.id) }); else if (s) found.push({ ...f, date: s.date, who: s.who, fresh: false }); else left.push(f);
      }
      let clue = null;
      if (q.key === 'festas') { const f = feasts().next(now).find(f => left.some(l => l.id === f.key)); if (f) clue = { id: f.key, text: f.inDays === 0 ? `Hoje é dia de ${f.name}. Um oi hoje já vale.` : `Um oi no clima de ${f.name} vira figurinha.` }; }
      else if (left.length) { const f = left[turn % left.length]; clue = { id: f.id, text: f.clue }; }
      return { key: q.key, name: q.name, found, clue };
    });
  };
  const art = id => { const it = ART[id](); return `<svg class="fig" viewBox="0 0 64 64" aria-hidden="true"><g class="cut">${it}</g>${it}</svg>`; };
  // Só o desenho, sem a borda: serve de molde pro brilho.
  const shape = id => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${ART[id]()}</svg>`;
  return { PAGES, ALL, CORNERS, of: id => byId.get(id), lived, clean, stick, touch, pages, art, shape };
})();
if (typeof module !== 'undefined') module.exports = Album;
