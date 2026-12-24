// Modo sonho: a tela inteira vira céu e a câmera passeia sozinha de mundim em mundim. Aqui mora o roteiro; quem filma é o app.
const Sonho = (() => {
  const HOURS = ['manha', 'dia', 'tarde', 'noite'];
  const any = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const shuffle = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Uma volta por todo mundo. Quem acabou de passar não abre a volta seguinte.
  const order = (ids, last = null, rnd = Math.random) => { const a = shuffle(ids, rnd); if (a.length > 1 && a[0] === last) a.push(a.shift()); return a; };
  // Cada parada é numa hora do dia, começando pela hora de agora. A cada volta a conta anda um passo, pra ninguém ficar sempre na mesma luz.
  const hourAt = (start, step, lap = 0) => HOURS[(Math.max(0, HOURS.indexOf(start)) + step + lap) % HOURS.length];

  // A frase de quando o mundim aparece inteiro. Saudade aqui é só saudade, nunca cobrança.
  const opening = ({ days, fresh, party, soon, role = null }) =>
    party ? 'hoje é dia de festa por aqui'
      : role === 0 ? 'hoje tem rolê de vocês' : role === 1 ? 'amanhã tem rolê de vocês'
      : soon ? (soon === 1 ? 'amanhã tem festa por aqui' : `faltam ${soon} dias pra festa`)
        : role ? `faltam ${role} dias pro rolê de vocês`
        : days === null ? 'um mundim novinho, esperando o primeiro oi'
          : fresh < 0.42 ? 'tá tudo quietinho, à espera de um oi'
            : days === 0 ? 'vocês se falaram hoje' : days === 1 ? 'vocês se falaram ontem'
              : fresh < 0.8 ? 'por aqui já bate uma saudadinha' : `faz ${days} dias do último papo, e segue tudo florido`;
  const RESIDENT = { alto: ['de boa no quintal', 'cantarolando baixinho', 'olhando as nuvens passarem'], noite: ['no mundo da lua', 'num soninho bom', 'contando estrela'], baixo: ['pensando em você', 'olhando o céu'] };

  // Tudo que dá pra ver de perto naquele mundim, um tipo de cada vez.
  const sights = (it, rnd) => {
    const out = [], memory = it.memories?.length ? any(it.memories, rnd) : null, like = it.likes?.length ? any(it.likes, rnd) : null, pet = it.pets?.length ? Math.floor(rnd() * it.pets.length) : -1;
    if (memory) out.push({ key: `flor:${memory.id}`, text: `“${memory.text}”`, small: memory.when });
    if (like) out.push({ key: `gosto:${like}`, text: `gosta de ${like}` });
    if (pet >= 0) out.push({ key: `bicho:${pet}`, text: `${it.pets[pet].name} também mora aqui` });
    else if (it.pet) out.push({ key: 'bicho', text: `${it.pet.name} veio com a amizade de vocês` });
    if (it.talked > 1) out.push({ key: 'arvore', text: `${it.talked} dias de papo viraram essa árvore` });
    if (it.guest) out.push({ key: 'visita', text: `${it.guest} veio de visita` });
    return out;
  };
  // Três cenas por mundim: ele inteiro, uma coisa de perto e quem mora lá ou mais uma coisa. Lembrança tem lugar garantido.
  const scenes = (it, rnd = Math.random) => {
    const all = sights(it, rnd), memory = all.find(s => s.key.startsWith('flor:')), rest = shuffle(all.filter(s => s !== memory), rnd);
    const who = { key: 'amigo', text: `${it.name} ${any(RESIDENT[it.fresh < 0.42 ? 'baixo' : it.night ? 'noite' : 'alto'], rnd)}` };
    const picks = shuffle([memory || rest.shift(), rnd() < 0.6 ? who : rest.shift() || who].filter(Boolean), rnd);
    return [{ key: null, text: opening(it) }, ...(picks.length > 1 ? picks : [who, ...picks.filter(s => s !== who)])];
  };
  return { HOURS, order, hourAt, opening, scenes };
})();
if (typeof module !== 'undefined') module.exports = Sonho;
