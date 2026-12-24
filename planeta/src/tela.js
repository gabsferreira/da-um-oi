// Liga os botões ao planeta. As regras de tempo vêm do app de verdade (src/logic.js).
import Oi from '../../src/logic.js';
import { freshness, recipe } from './receita.js';
import { createPlanet } from './planeta.js';
import { gestures } from './gestos.js';

const $ = s => document.querySelector(s);
const TONES = ['#a9dcc3', '#ffd977', '#bcd3ff', '#ffc4a3', '#dcc8f5', '#c9e07f'];
const tone = p => TONES[[...p.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length];
const EVERY = { 7: 'toda semana', 14: 'a cada 2 semanas', 30: 'todo mês', 60: 'a cada 2 meses', 90: 'a cada 3 meses' };
const ago = d => d === 0 ? 'Vocês se falaram hoje' : d === 1 ? 'Vocês se falaram ontem' : `${d} dias sem conversa`;

const now = Oi.today();
const friends = Oi.samples(now).map(p => ({ person: p, recipe: recipe(p), tone: tone(p), days: Oi.status(p, now).days, birthday: Oi.nextBirthday(p.birthday, now)?.inDays === 0 }));
let me = friends.find(f => f.person.id === 'ex-4') || friends[0], busy = false, tagged = -1, tagTimer, turnId = 0;

const canvas = $('#planet'), slider = $('#days'), hi = $('#hi'), tag = $('.tag'), say = $('[role=status]');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let planet;
try { planet = createPlanet(canvas, { still }); }
catch (e) { console.error(e); canvas.hidden = true; $('.panel').hidden = true; $('.friends').hidden = true; $('.fail').hidden = false; throw e; }

planet.onSky = ([top, , low], stars, f) => {
  const s = document.documentElement.style;
  s.setProperty('--top', top); s.setProperty('--low', low); s.setProperty('--on-sky', f > 0.42 ? '#1d0a12' : '#ffffff');
  $('meta[name=theme-color]').content = top;
};

const fresh = () => freshness(me.days / me.person.every);
const texts = () => {
  $('.status').textContent = `${ago(me.days)}. Combinado: ${EVERY[me.person.every] || `a cada ${me.person.every} dias`}.`;
  $('.time output').textContent = me.days === 0 ? 'hoje' : me.days === 1 ? '1 dia' : `${me.days} dias`;
  slider.setAttribute('aria-valuetext', $('.time output').textContent);
};
const hideTag = () => { if (tagged >= 0) planet.leave(); tagged = -1; clearTimeout(tagTimer); tagTimer = 0; tag.classList.remove('on'); };
const showTag = i => {
  const t = me.recipe.things[i];
  tag.textContent = t.gift ? `Ideia de presente: ${t.text}` : `${t.place}: gosta de ${t.all.join(' e ')}`;
  tagged = i; clearTimeout(tagTimer); tagTimer = 0;
  planet.focus(i);
  say.textContent = tag.textContent;
};
planet.onFrame = () => {
  if (tagged < 0) return;
  const at = planet.spot(tagged);
  tag.classList.toggle('on', !!at);
  if (!at) return;
  // O tempo da etiqueta só corre depois que o planeta parou de girar.
  if (!tagTimer && planet.settled) tagTimer = setTimeout(hideTag, 4200);
  const half = tag.offsetWidth / 2 + 8;
  tag.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, at.x))}px, ${at.y}px) translate(-50%, -100%)`;
};

const el = (name, props, ...kids) => { const n = Object.assign(document.createElement(name), props); n.append(...kids); return n; };
const show = () => {
  turnId++; busy = false; slider.disabled = false; hi.removeAttribute('aria-disabled'); hideTag();
  $('h1').textContent = Oi.firstName(me.person.name);
  document.querySelectorAll('.friends button').forEach((b, i) => { const on = friends[i] === me; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  slider.max = Math.max(Math.round(me.person.every * 2.5), me.days); slider.value = me.days;
  const cake = el('button', { type: 'button', textContent: 'É aniversário', onclick: () => { me.birthday = !me.birthday; cake.setAttribute('aria-pressed', me.birthday); planet.setBirthday(me.birthday); hideTag(); planet.goHome(); } });
  cake.setAttribute('aria-pressed', me.birthday);
  $('.chips').replaceChildren(cake, ...me.recipe.things.map((t, i) => el('button', { type: 'button', textContent: t.gift ? `Presente: ${t.text}` : t.text, onclick: () => showTag(i) })));
  $('.chips').scrollLeft = 0;
  texts(); layout();
  planet.show(me.recipe, me.tone, fresh(), me.birthday);
};

$('.friends').append(...friends.map(f => {
  const face = el('span', { textContent: Oi.initials(f.person.name) });
  const b = el('button', { type: 'button', onclick: () => { if (me !== f) { me = f; show(); } } }, face);
  b.style.setProperty('--tone', f.tone); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.person.name);
  return b;
}));
$('.friends').addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  me = friends[(friends.indexOf(me) + step + friends.length) % friends.length];
  show(); $('.friends [aria-checked=true]').focus();
});

slider.addEventListener('input', () => { me.days = Number(slider.value); texts(); planet.setFresh(fresh()); });

hi.addEventListener('click', () => {
  if (busy) return;
  busy = true; hi.setAttribute('aria-disabled', 'true'); slider.disabled = true; hideTag();
  const b = hi.getBoundingClientRect(), id = turnId;
  planet.sayHi({ x: b.left + b.width / 2, y: b.top }, () => {
    if (id !== turnId) return;
    me.days = 0; slider.value = 0; slider.disabled = false; texts();
    navigator.vibrate?.(20);
    planet.bloom();
    say.textContent = `Conversa registrada hoje. O planeta de ${Oi.firstName(me.person.name)} floresceu.`;
    busy = false; hi.removeAttribute('aria-disabled');
  });
});

gestures(canvas, planet, { onTap: i => { if (i !== 'morador' && i >= 0) showTag(i); else hideTag(); } });

function layout() {
  const w = innerWidth, h = innerHeight, head = $('header').getBoundingClientRect(), panel = $('.panel').getBoundingClientRect();
  const beside = panel.width < w * 0.6;
  const x0 = beside ? panel.right : 0, y0 = beside ? 0 : head.bottom, y1 = beside ? h : panel.top;
  planet.resize(w, h, { cx: (x0 + w) / 2, cy: (y0 + y1) / 2, w: w - x0, h: y1 - y0 });
}
addEventListener('resize', layout);
show();
