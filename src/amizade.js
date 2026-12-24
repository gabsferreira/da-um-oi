// A amizade faz o planeta crescer: conta os dias em que houve conversa. Nada aqui diminui com o tempo, só cresce.
const Amizade = (() => {
  // O que chega em cada degrau. Os primeiros vêm rápido.
  const STEPS = [
    { key: 'arvore', days: 1, icon: '🌳', name: 'Árvore das conversas', news: 'Nasceu a árvore das conversas!', more: 'cada dia de papo acende uma luzinha' },
    { key: 'bicho', days: 3, icon: '🐾', name: 'Bichinho', news: 'Chegou um bichinho!', more: 'veio morar aqui' },
    { key: 'varal', days: 6, icon: '🏮', name: 'Varal de luzes', news: 'O quintal ganhou luzinhas!', more: 'de noite fica ainda mais bonito' },
    { key: 'torre', days: 10, icon: '🏰', name: 'Torre', news: 'A casa ganhou uma torre!', more: 'dá pra ver o mundim inteiro lá de cima' },
    { key: 'balao', days: 18, icon: '🎈', name: 'Balão', news: 'Tem um balão no céu!', more: 'ele dá a volta no mundim, devagarinho' },
    { key: 'anel', days: 30, icon: '💫', name: 'Anel de flores', news: 'O mundim ganhou um anel de flores!', more: 'coisa rara, de amizade grande' },
  ];
  const PETS = [['coelho', 'um coelhinho', '🐰'], ['pintinho', 'um pintinho', '🐥'], ['raposa', 'uma raposinha', '🦊'], ['tartaruga', 'uma tartaruguinha', '🐢'], ['urso', 'um ursinho', '🐻'], ['sapo', 'um sapinho', '🐸']];
  const NAMES = ['Paçoca', 'Pipoca', 'Farofa', 'Tapioca', 'Jujuba', 'Cocada', 'Pudim', 'Biscoito', 'Cuscuz', 'Dengo', 'Quindim', 'Fubá', 'Mingau', 'Pitanga', 'Caju', 'Bolota'];
  const hash = text => [...text].reduce((n, c) => Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
  const of = person => {
    const days = new Set(person.talks.map(t => t.date)).size, level = STEPS.filter(s => days >= s.days).length, next = STEPS[level] || null;
    const seed = hash(`bicho ${person.id}`), [kind, species, icon] = PETS[seed % PETS.length];
    return { days, level, next, left: next ? next.days - days : 0, pet: { kind, species, icon, name: NAMES[(seed >>> 8) % NAMES.length] } };
  };
  // O que já foi vivido junto e ficou anotado, do mais novo pro mais antigo.
  const memories = person => person.talks.filter(t => t.note).sort((a, b) => (a.date < b.date ? 1 : -1)).map(t => ({ date: t.date, note: t.note }));
  return { STEPS, PETS, NAMES, of, memories };
})();
if (typeof module !== 'undefined') module.exports = Amizade;
