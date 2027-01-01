// Your thumb: drag anywhere to steer, or use the arrow keys. On the ship, the same drag looks around.
import * as A from './audio.js';
import { $, frame } from './ui.js';
import { screen } from './game.js';
import { use } from './sim/flight.js';
import { game } from './game.js';
import { set } from './settings.js';

export const inp = { x: 0, y: 0, held: false, id: null, ox: 0, oy: 0 };
export const orbit = { a: 0 }; // how far round the ship you have looked
const keys = {},
  cv = frame.canvas,
  flying = () => screen.desk && !game.held && !!game.f && !game.f.end; // a missile is in the window
export const letGo = () => {
  Object.assign(inp, { x: 0, y: 0, held: false, id: null });
  $('#knob').style.display = 'none';
};
function drag(e) {
  if (!flying()) {
    orbit.a += (e.clientX - inp.ox) * 0.008;
    inp.ox = e.clientX;
    return;
  }
  const k = Math.min(110, frame.size().w * 0.24) / set.steer;
  inp.x = Math.max(-1, Math.min(1, (e.clientX - inp.ox) / k));
  const up = Math.max(-1, Math.min(1, (inp.oy - e.clientY) / k));
  inp.y = set.flip ? -up : up;
  $('#knob').style.cssText = `display:block;left:${inp.ox + inp.x * k}px;top:${inp.oy - up * k}px`;
}
// Let drags on this element steer.
export function steerOn(el) {
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => {
    A.wake();
    if (inp.id !== null) return;
    Object.assign(inp, { id: e.pointerId, held: flying(), ox: e.clientX, oy: e.clientY });
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    drag(e);
  });
  el.addEventListener('pointermove', e => e.pointerId === inp.id && drag(e));
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, e => e.pointerId === inp.id && letGo());
}
steerOn(cv);

export const dive = () => {
  const f = game.f;
  if (!flying() || !f) return;
  f.dive = !f.dive;
  if (!f.dive) f.hold = f.y;
  A.tick();
};
// W, A, S and D do the same as the arrows.
const WASD = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' };
export const named = key => WASD[key.toLowerCase()] || key;
export const extra = () => flying() && game.f && use(game.f);
addEventListener('keydown', e => {
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  keys[named(e.key)] = true;
  if (!flying()) return;
  if (!e.repeat && e.key === ' ') dive();
  if (!e.repeat && e.key === 'Shift') extra();
  if (/^Arrow| /.test(e.key)) e.preventDefault();
});
addEventListener('keyup', e => (keys[named(e.key)] = false));
// Leaving the page can swallow the moment you let go, so let go of everything.
for (const n of ['blur', 'pagehide'])
  addEventListener(n, () => {
    for (const k in keys) keys[k] = false;
    letGo();
  });
// What the watched missile is told to do.
export function thumb() {
  const x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0),
    y = ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * (set.flip ? -1 : 1);
  return x || y ? { x: x * Math.min(1, 0.8 * set.steer), y: y * Math.min(1, 0.7 * set.steer), held: true } : { x: inp.x, y: inp.y, held: inp.held };
}
