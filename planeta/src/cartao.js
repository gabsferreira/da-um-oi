// O planeta dentro do app: um cartão na tela de cada amigo. Vira docs/planeta.js, que o app só baixa quando precisa.
import { freshness, recipe } from './receita.js';
import { createPlanet } from './planeta.js';
import { gestures } from './gestos.js';
import { caption as describeMood, line } from './falas.js';

export const create = () => {
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
  const host = make('div', 'world-in'), canvas = make('canvas', ''), tag = make('p', 'world-tag'), say = make('p', 'sr'), caption = make('p', 'world-text');
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); tag.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status');
  host.append(canvas, tag, caption, say);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const planet = createPlanet(canvas, { still });
  planet.run(false);

  // As cores do céu valem pra página toda em volta do planeta.
  let paint = () => {}, sound = () => {};
  planet.onSky = ([top, mid, low], stars) => {
    const slot = host.parentElement;
    if (!slot) return;
    for (const [k, v] of Object.entries({ top, mid, low })) slot.style.setProperty(`--sky-${k}`, v);
    slot.style.setProperty('--stars', stars.toFixed(2));
    paint(top);
  };

  let id = null, key = '', friend = '', night = false, things = [], goal = 1, flying = false, tagged = -1, tagTimer = 0, turn = 0, size = { w: 0, h: 0, party: false }, party = false, talks = 0;
  const hideTag = () => { if (tagged !== -1) { planet.leave(); say.textContent = ''; } tagged = -1; tag.classList.remove('talk'); clearTimeout(tagTimer); tagTimer = 0; tag.classList.remove('on'); };
  const showTag = (i, note = 'toque') => {
    hideTag(); tagged = i;
    const { place, gift, all } = things[i], what = all.length > 1 ? `${all.slice(0, -1).join(', ')} e ${all.at(-1)}` : all[0];
    tag.replaceChildren(Object.assign(document.createElement('b'), { textContent: gift ? place : `${place} de ${friend}` }), Object.assign(document.createElement('span'), { textContent: gift ? `ideia: ${what}` : `gosta de ${what}` }));
    say.textContent = [...tag.children].map(n => n.textContent).join(', ');
    planet.focus(i); sound(note);
  };
  const talk = () => {
    hideTag(); tagged = 'morador';
    const now = planet.meet();
    say.textContent = tag.textContent = line({ ...now, fresh: goal, birthday: party }, talks++);
    tag.classList.add('talk'); sound('voz', tag.textContent, now.low);
  };
  planet.onFrame = () => {
    if (tagged === -1) return;
    const at = tagged === 'morador' ? planet.spotFriend(0.37) : planet.spot(tagged);
    tag.classList.toggle('on', !!at);
    if (!at) return;
    if (!tagTimer && planet.settled) tagTimer = setTimeout(hideTag, tagged === 'morador' ? 4200 : 6500);
    const half = tag.offsetWidth / 2 + 8, top = tag.offsetHeight + 8;
    tag.style.transform = `translate(${Math.max(half, Math.min(size.w - half, at.x))}px, ${Math.max(top, at.y)}px) translate(-50%, -100%)`;
  };
  canvas.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); talk(); } });
  gestures(canvas, planet, { inPage: true, onTap: i => { if (i === 'morador') talk(); else if (i >= 0) showTag(i); else hideTag(); } });

  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, css = getComputedStyle(host);
    // Espaço que a página reserva pros textos em volta do planeta.
    const [side, from, head, foot] = ['side', 'from', 'head', 'foot'].map(k => parseFloat(css.getPropertyValue(`--${k}`)) || 0);
    if (!w || !h || (w === size.w && h === size.h && party === size.party && side === size.side)) return;
    size = { w, h, party, side, from };
    // Em dia de aniversário sobra espaço em cima pros balões.
    const top = head + (party ? h * 0.08 : 0), bottom = h - foot;
    planet.resize(w, h, { cx: (w - side + from) / 2, cy: (bottom + top) / 2, w: w - side - from, h: bottom - top });
  };
  new ResizeObserver(layout).observe(host);
  // Fora da tela, o planeta para de desenhar e não gasta bateria.
  new IntersectionObserver(([e]) => planet.run(e.isIntersecting)).observe(host);

  const describe = (name, never) => {
    caption.textContent = describeMood(goal, never, name, night);
    canvas.setAttribute('aria-label', `Mundim de ${name}. ${caption.textContent}`);
  };

  return {
    host,
    // O app pede pra ver o cantinho de um gosto. Devolve se ele existe.
    see(text, gift = false) {
      const i = things.findIndex(t => t.gift === gift && t.all.includes(text));
      if (i >= 0 && !flying) showTag(i);
      return i >= 0;
    },
    // Retrato do planeta de um amigo. Só dá certo com o cartão fora da tela.
    photo({ person, tone, ratio, birthday }, px) {
      planet.run(false); hideTag();
      const image = planet.photo(recipe(person), tone, freshness(ratio), birthday, px);
      id = null; key = ''; things = []; flying = false; size = { w: 0, h: 0, party: false };
      return image;
    },
    // ratio: tempo sem conversa / combinado. before: o ratio de antes, quando uma conversa acabou de ser registrada.
    update({ person, name, tone, ratio, never, birthday, hour = 'dia', before = null, ready = () => {}, onTop = () => {}, sound: play = () => {} }) {
      planet.setHour(hour); paint = onTop; sound = play; friend = name; night = hour === 'noite';
      const world = recipe(person), nextKey = tone + JSON.stringify(world), to = freshness(ratio), mine = ++turn;
      const sameFriend = id === person.id, old = things, from = before === null ? null : Math.min(to, freshness(before));
      const draw = () => {
        party = birthday; layout();
        if (key !== nextKey) {
          planet.show(world, tone, from ?? to, birthday);
          key = nextKey; things = world.things; goal = from ?? to; flying = false; hideTag(); describe(name, never);
          // Gosto novo: o planeta gira pra mostrar o que nasceu.
          const born = sameFriend ? things.findIndex(t => t.all.some(text => !old.some(o => o.gift === t.gift && o.all.includes(text)))) : -1;
          if (born >= 0) showTag(born, 'nasceu');
        }
        planet.setBirthday(birthday);
        host.classList.remove('new'); ready();
        if (from !== null) {
          goal = to; hideTag();
          if (from < to) planet.setFresh(from);
          flying = true; sound('voo');
          planet.sayHi({ x: (size.w - size.side + size.from) / 2, y: size.h }, () => { if (goal !== to || id !== person.id) return; flying = false; sound('flor'); planet.bloom(to); describe(name, never); });
        } else if (goal !== to) { goal = to; flying = false; planet.setFresh(to); }
        if (!flying) describe(name, never);
      };
      id = person.id;
      if (sameFriend) { draw(); return; }
      // Outro amigo: deixa a página aparecer antes de montar o planeta.
      host.classList.add('new'); caption.textContent = ''; canvas.setAttribute('aria-label', `Mundim de ${name}`);
      requestAnimationFrame(() => setTimeout(() => { if (mine === turn) draw(); }));
    },
  };
};
