// What is drawn over the window: warnings, the ring round the target, and the names of places. Dials are on the desk.
import * as T from 'three';
import { $, km, frame } from './ui.js';
import { game, save } from './game.js';
import { cam } from './camera.js';
import { part } from './data/weapons.js';
import { floorAt, spot } from './sim/land.js';
import { guess, lineTo } from './sim/flight.js';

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
};
let eye = null;
// Outside view or sensor view. f: the missile you are looking from, if any.
export function eyes(f) {
  const nose = !!f && game.nose;
  frame.over.classList.toggle('guided', f?.stage === 2);
  $('#fly').className = f ? (nose ? 'show nose' : 'show') : '';
  if (!f) say('');
  eye = nose ? EYES[f.b.eye] || EYES.sharp : null;
  $('#fly').classList.toggle('crude', nose && f.b.eye === 'old');
  $('#grain').style.opacity = eye ? eye.grain : 0;
  frame.canvas.style.filter = eye ? eye.look : '';
}
export function tick(f) {
  const clear = part('eye', f.b.eye).clear,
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
  put($('#altl'), Math.round(f.y - floorAt(f.m, f.x, f.z)) + ' m up');
  if (eye) $('#grain').style.opacity = f.cut ? 0.65 : eye.grain; // too far away, or jammed
  if (eye)
    $('#grain').style.backgroundPosition = `${(Math.random() * 220) | 0}px ${(Math.random() * 220) | 0}px`;
  if (f.stall) say('Too slow, falling', 'hot');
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
        ? 'Drag the amber cross onto the target.'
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
// Names floating over the targets on the coast.
const V = new T.Vector3();
export function tags(sites, target) {
  const box = $('#tags'),
    { w, h } = frame.size(),
    radio = $('#radio'),
    tv = $('#tv'),
    // They need the top of the window. Names keep out from under them.
    low = radio.classList.contains('on') ? radio.offsetTop + radio.offsetHeight : 36,
    [left, under] = tv.hidden ? [w, 0] : [tv.offsetLeft, tv.offsetTop + tv.offsetHeight];
  while (box.children.length < sites.length)
    box.append(Object.assign(document.createElement('div'), { className: 'tag' }));
  const up = []; // names already up, so that the next one can go above them: from far out they all sit close together
  [...box.children].forEach((e, i) => {
    const m = sites[i];
    if (!m || m.dead) return void (e.style.display = 'none');
    const [x, y, z] = spot(m);
    V.set(x, y + 40, z).project(cam);
    const px = ((V.x + 1) / 2) * w,
      py = ((1 - V.y) / 2) * h,
      top = Math.max(low, px > left - 60 ? under : 0),
      below = py < top + 44; // no room above the place, so its name hangs under it
    e.style.display = V.z < 1 && Math.abs(V.x) < 0.8 && py > top && py < h * 0.7 ? '' : 'none';
    put(e, m.name);
    const wide = (m.name || '').length * 4;
    let step = 0;
    while (up.some(u => u.step === step && Math.abs(u.x - px) < u.wide + wide)) step++;
    if (!e.style.display) up.push({ x: px, wide, step });
    e.style.setProperty('--stem', 20 + step * 21 + 'px');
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
