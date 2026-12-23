// O planeta dentro do app: um cartão na tela de cada amigo. Vira docs/planeta.js, que o app só baixa quando precisa.
import { freshness, recipe } from './receita.js';
import { createPlanet } from './planeta.js';
import { gestures } from './gestos.js';

export const create = () => {
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
  const host = make('div', 'world-in'), canvas = make('canvas', ''), tag = make('p', 'world-tag'), caption = make('p', 'world-text');
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); tag.setAttribute('aria-hidden', 'true');
  host.append(canvas, tag, caption);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const planet = createPlanet(canvas, { still });
  planet.run(false);

  planet.onSky = (top, low, f) => {
    host.style.setProperty('--top', top); host.style.setProperty('--low', low); host.style.setProperty('--on-sky', f > 0.42 ? '#1d0a12' : '#ffffff'); host.style.setProperty('--on-low', f > 0.1 ? '#1d0a12' : '#ffffff');
  };

  let id = null, key = '', things = [], goal = 1, flying = false, tagged = -1, tagTimer = 0, turn = 0, size = { w: 0, h: 0, party: false }, party = false;
  const hideTag = () => { tagged = -1; clearTimeout(tagTimer); tagTimer = 0; tag.classList.remove('on'); };
  const showTag = i => {
    hideTag(); tagged = i;
    tag.textContent = things[i].gift ? `Ideia de presente: ${things[i].text}` : `Gosta de ${things[i].text}`;
    planet.focus(i);
  };
  planet.onFrame = () => {
    if (tagged < 0) return;
    const at = planet.spot(tagged);
    tag.classList.toggle('on', !!at);
    if (!at) return;
    if (!tagTimer && planet.settled) tagTimer = setTimeout(hideTag, 4200);
    const half = tag.offsetWidth / 2 + 8, top = tag.offsetHeight + 8;
    tag.style.transform = `translate(${Math.max(half, Math.min(size.w - half, at.x))}px, ${Math.max(top, at.y)}px) translate(-50%, -100%)`;
  };
  gestures(canvas, planet, { inPage: true, onTap: i => { if (i >= 0) showTag(i); else hideTag(); } });

  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === size.w && h === size.h && party === size.party)) return;
    size = { w, h, party };
    // Em dia de aniversário sobra espaço em cima pros balões.
    const top = party ? h * 0.1 : 0;
    planet.resize(w, h, { cx: w / 2, cy: (h + top) / 2, w, h: h - top });
  };
  new ResizeObserver(layout).observe(host);
  // Fora da tela, o planeta para de desenhar e não gasta bateria.
  new IntersectionObserver(([e]) => planet.run(e.isIntersecting)).observe(host);

  const describe = (name, never) => {
    caption.textContent = never ? 'Um oi faz este planeta florescer.' : goal >= 0.8 ? 'Tudo florido por aqui.' : goal >= 0.42 ? 'O mato começou a crescer.' : 'Virou mato. Um oi faz florescer.';
    canvas.setAttribute('aria-label', `Planeta de ${name}. ${caption.textContent}`);
  };

  return {
    host,
    // ratio: tempo sem conversa / combinado. before: o ratio de antes, quando uma conversa acabou de ser registrada.
    update({ person, name, tone, ratio, never, birthday, before = null }) {
      const world = recipe(person), nextKey = tone + JSON.stringify(world), to = freshness(ratio), mine = ++turn;
      const sameFriend = id === person.id, old = things, from = before === null ? null : Math.min(to, freshness(before));
      const paint = () => {
        party = birthday; layout();
        if (key !== nextKey) {
          planet.show(world, tone, from ?? to, birthday);
          key = nextKey; things = world.things; goal = from ?? to; flying = false; hideTag(); describe(name, never);
          // Gosto novo: o planeta gira pra mostrar o que nasceu.
          const born = sameFriend ? things.findIndex(t => !old.some(o => o.text === t.text && o.gift === t.gift)) : -1;
          if (born >= 0) showTag(born);
        }
        planet.setBirthday(birthday);
        host.classList.remove('new');
        if (from !== null) {
          goal = to; hideTag();
          if (from < to) planet.setFresh(from);
          flying = true;
          planet.sayHi({ x: size.w / 2, y: size.h }, () => { if (goal !== to || id !== person.id) return; flying = false; planet.bloom(to); describe(name, never); });
        } else if (goal !== to) { goal = to; flying = false; planet.setFresh(to); }
        if (!flying) describe(name, never);
      };
      id = person.id;
      if (sameFriend) { paint(); return; }
      // Outro amigo: deixa a página aparecer antes de montar o planeta.
      host.classList.add('new'); caption.textContent = ''; canvas.setAttribute('aria-label', `Planeta de ${name}`);
      requestAnimationFrame(() => setTimeout(() => { if (mine === turn) paint(); }));
    },
  };
};
