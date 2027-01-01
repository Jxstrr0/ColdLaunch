// What is drawn over the window: warnings, the ring round the target, and the names of places. Dials are on the desk.
import * as T from 'three';
import { $, km, frame } from './ui.js';
import { game, save } from './game.js';
import { cam } from './camera.js';
import { is } from './data/weapons.js';
import { floorAt, spot } from './sim/land.js';
import { guess, knows, lineTo } from './sim/flight.js';

frame.over.insertAdjacentHTML(
  'beforeend',
  `<div id="tags"></div><div id="fly"><div id="grain"></div><div id="cross"></div><div id="box"><span></span></div>
    <div id="altl"></div><div id="warn" aria-live="polite"></div><div id="tip"></div></div>`,
);
frame.el.insertAdjacentHTML('beforeend', '<div id="knob"></div>'); // over the desk as well, because you can steer from there
const P = new T.Vector3(),
  put = (e, s) => e.textContent !== s && (e.textContent = s);
const say = (s, c = '') => {
  put($('#warn'), s);
  $('#warn').className = c;
};
// What each missile camera's picture is like. The first is an old tube that smears and hisses; each one after is clearer.
const EYES = {
  old: { grain: 0.24, look: 'grayscale(1) sepia(.45) contrast(1.35) brightness(1.02) blur(.9px)' },
  sharp: { grain: 0.05, look: 'grayscale(1) sepia(.2) contrast(1.2) brightness(1.06)' },
  heat: {
    grain: 0.03,
    look: 'grayscale(1) invert(1) sepia(.75) saturate(1.7) contrast(1.35) brightness(.92)',
  },
  match: { grain: 0, look: 'saturate(.65) contrast(1.15)' },
  // The Western ones are white where the Eastern ones are brown.
  tube: { grain: 0.22, look: 'grayscale(1) contrast(1.5) brightness(1.08) blur(.8px)' },
  zoom: { grain: 0.03, look: 'grayscale(1) contrast(1.4) brightness(1.06)' },
  ear: { grain: 0.14, look: 'grayscale(1) contrast(1.15) brightness(.72)' }, // it listens: the picture is only there for you
  scene: { grain: 0, look: 'grayscale(.7) contrast(1.3) brightness(1.04)' },
};
let eye = null;
// Outside view or sensor view. f: the missile you are looking from, if any.
export function eyes(f) {
  const nose = !!f && game.nose;
  frame.over.classList.toggle('guided', f?.stage === 2);
  $('#fly').className = f ? (nose ? 'show nose' : 'show') : '';
  if (!f) say('');
  eye = nose ? EYES[f.b.eye] || EYES.sharp : null;
  $('#fly').classList.toggle('crude', nose && is('eye', f.b.eye) === 'old');
  $('#grain').style.opacity = eye ? eye.grain : 0;
  frame.canvas.style.filter = eye ? eye.look : '';
}
export function tick(f) {
  const clear = knows(f),
    { w, h } = frame.size(),
    L = lineTo(f);
  P.set(...guess(f)).project(cam);
  const r = clear ? 34 : Math.max(40, Math.min(120, 36 + L.d * 0.045)),
    b = $('#box'),
    x = Math.max(24, Math.min(w - 24, ((P.x + 1) / 2) * w)),
    y = Math.max(60, Math.min(h - 108, ((1 - P.y) / 2) * h));
  b.className = clear ? 'sharp' : '';
  b.style.cssText = `display:${P.z < 1 ? 'block' : 'none'};width:${r}px;height:${r}px;transform:translate(${x - r / 2}px,${y - r / 2}px)`;
  put(
    b.firstChild,
    clear
      ? Math.round(L.d / 10) * 10 + ' m'
      : 'About ' + km(Math.round(L.d / 300) * 300 || 200).replace('0.0', '0.1'),
  );
  // Its distance stays in the window, and hangs under the ring when there are other words above it.
  const word = b.firstChild,
    half = word.offsetWidth / 2 + 8,
    under = y - r / 2 - word.offsetHeight - 4 < roof(x + half);
  word.style.left = Math.max(half, Math.min(w - half, x)) - x + r / 2 - 2 + 'px';
  word.style.bottom = under ? 'auto' : '';
  word.style.top = under ? 'calc(100% + 2px)' : '';
  put($('#altl'), Math.round(f.y - floorAt(f.m, f.x, f.z)) + ' m up');
  if (eye) $('#grain').style.opacity = f.cut ? 0.65 : eye.grain; // too far away, or jammed
  if (eye)
    $('#grain').style.backgroundPosition = `${(Math.random() * 220) | 0}px ${(Math.random() * 220) | 0}px`;
  if (f.mute > 0) say('Noise on. They have lost it.');
  else if (f.stall) say('Too slow, falling', 'hot');
  else if (f.guns) say('Guns!', 'hot');
  else if (f.inc.some(i => !i.fooled)) say('Missile coming', 'hot');
  else if (game.struck > 0) say('The ship is hit', 'hot');
  else if (f.seen) say(f.lock > 0.6 ? 'They see you. Get low.' : 'Something sees you', 'hot');
  else if (f.fuel <= 0) say('Out of fuel, gliding');
  else say('');
  put(
    $('#tip'),
    f.t > 9 || f.end
      ? ''
      : f.stage === 2 && !f.taken && !f.mark
        ? 'Put the cross on the target.'
        : save.flown < 3 && f.stage === 1
          ? 'Drag to steer. Let go to hold your height.'
          : '',
  );
}
// Where a point in the world is in the window.
export function at(x, y, z) {
  const { w, h } = frame.size();
  P.set(x, y, z).project(cam);
  return { x: ((P.x + 1) / 2) * w, y: ((1 - P.y) / 2) * h, front: P.z < 1 };
}
// How far down the window the radio line and the small monitor reach. right: how far across your words go.
function roof(right) {
  const radio = $('#radio'),
    tv = $('#tv'),
    low = radio.classList.contains('on') ? Math.max(36, radio.offsetTop + radio.offsetHeight) : 36;
  return tv.hidden || right < tv.offsetLeft ? low : Math.max(low, tv.offsetTop + tv.offsetHeight);
}
// Names floating over the targets on the coast.
const V = new T.Vector3();
export function tags(sites, target) {
  const box = $('#tags'),
    { w, h } = frame.size(),
    up = []; // names already up, so that the next one can go clear of them: from far out they all sit close together
  while (box.children.length < sites.length)
    box.append(Object.assign(document.createElement('div'), { className: 'tag', innerHTML: '<b></b>' }));
  [...box.children].forEach((e, i) => {
    const m = sites[i];
    if (!m || m.dead) return void (e.style.display = 'none');
    const [x, y, z] = spot(m);
    V.set(x, y + 40, z).project(cam);
    const px = ((V.x + 1) / 2) * w,
      py = ((1 - V.y) / 2) * h;
    put(e.firstChild, m.name);
    if (V.z > 1 || Math.abs(V.x) > 0.8 || py > h * 0.7) return void (e.style.display = 'none');
    e.style.display = '';
    const half = e.offsetWidth / 2 + 4,
      tall = e.firstChild.offsetHeight + 3,
      top = roof(px + half);
    if (py < top) return void (e.style.display = 'none');
    // On a phone the names would lie on each other and on our own mast. The keys below have them all, so the picture only
    // names the one you picked, and only while there is sky for it. The rest get a mark.
    const small = w < 500,
      room = py - top - tall;
    e.firstChild.hidden = small && (m !== target || room < 5);
    let below = !small && room < 20, // no room above the place, so its name hangs under it
      stem = small ? Math.max(5, Math.min(20, room)) : 20;
    const y0 = () => (below ? py + stem : py - stem - tall), // where the name starts, down the window
      hit = () =>
        up.find(u => Math.abs(u.x - px) < u.half + half && u.y < y0() + tall && u.y + u.tall > y0());
    for (let u; !small && (u = hit());) {
      stem = below ? u.y + u.tall - py + 1 : py - u.y + 1;
      if (y0() < top) ((below = true), (stem = 20));
    }
    up.push({ x: px, y: y0(), half, tall });
    e.style.setProperty('--stem', stem + 'px');
    e.firstChild.style.translate = `${Math.max(half, Math.min(w - half, px)) - px}px`; // all of it stays in the picture
    e.className = `tag${m === target ? ' on' : ''}${below ? ' below' : ''}`;
    e.style.transform = `translate(${px}px, ${py}px) translate(-50%, ${below ? 0 : -100}%)`;
  });
}
// Film grain for the old camera.
{
  const n = document.createElement('canvas');
  n.width = n.height = 110;
  const g = n.getContext('2d'),
    d = g.createImageData(110, 110);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  $('#grain').style.backgroundImage = `url(${n.toDataURL()})`;
}
