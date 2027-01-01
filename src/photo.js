// The camera. The clock stands still, or creeps on while you hold a key, and you walk round the ship, a missile or whatever it
// hit. It works at sea, in port and in the middle of a replay.
//
//   openPhoto(done)   done() is called when the camera is put away
import { Vector3 } from 'three';
import * as W from './world/index.js';
import * as A from './audio.js';
import { stage } from './stage.js';
import { game, screen } from './game.js';
import { frame, on } from './ui.js';
import { makeGauges } from './ui/gauges.js';
import { cam, lens, snap } from './camera.js';
import { meshOf } from './show.js';
import { orbit } from './input.js';
import { grand } from './quality.js';
import { land } from './sim/land.js';
import { crop } from './world/lens.js';
import { coast } from './world/coast.js';

const V = new Vector3(),
  SIDE = new Vector3(),
  UP = new Vector3(),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  touch = matchMedia('(pointer: coarse)').matches,
  SLOW = 0.25, // how fast the clock creeps
  LONG = grand ? 2560 : 2048; // dots along the longer side of a picture
// Its shape: width over height. Full is whatever the window is.
const SHAPES = { full: ['Full', 0], wide: ['Wide', 16 / 9], square: ['Square', 1], tall: ['Tall', 9 / 16] };
// The film in it. Each step is a filter a browser knows by name, and matrix() below does the same sums for the picture you keep.
const FILMS = {
  plain: ['Plain', []],
  press: ['Press', [['grayscale', 1], ['brightness', 1.24], ['contrast', 1.12]]],
  old: ['Faded', [['sepia', 0.5], ['saturate', 1.15], ['contrast', 0.92], ['brightness', 1.1]]],
  cold: ['Cold', [['saturate', 0.55], ['contrast', 1.14]]],
};
const gauges = makeGauges(); // for the bare steel on a tall card
const KINDS = { ship: 'Ship', missile: 'Missile', target: 'Target' };

let P = null, // the camera while it is out
  film = 'plain',
  shape = 'full';

export function openPhoto(done) {
  if (P) return;
  const gun = game.run?.gun,
    held = game.held;
  P = { done, held, from: screen, orbit: orbit.a, sighting: gun?.sighting, touches: new Map(), lens: 50, lean: 0, crop: 0 };
  if (gun) gun.sighting = false; // the roof you were looking out of is drawn again
  game.held = true;
  A.air(0, 0.1);
  stage.pace = 0;
  stage.eye = eye;
  frame.el.classList.add('filming', 'photo');
  box.hidden = false;
  aim(subjects().includes('missile') ? 'missile' : stage.reel && subjects().includes('target') ? 'target' : 'ship');
  card();
  develop();
}
function close() {
  const { done, held, sighting, from } = P;
  if (sighting && screen === from) game.run.gun.sighting = true;
  orbit.a = P.orbit;
  P = null;
  stage.pace = 0;
  stage.eye = null;
  game.held = held;
  frame.el.classList.remove('photo');
  if (!stage.reel) frame.el.classList.remove('filming');
  box.hidden = true;
  frame.menu('');
  done?.();
}

// ---- What to point it at

// Where a thing is, or null if it isn't there just now.
function find(what) {
  if (stage.reel) return stage.reel.subject(what);
  if (what === 'ship') return V.copy(W.ship.position).setY(6);
  if (what !== 'missile' || !game.run) return null;
  const { flights, launches } = game.run,
    q = (flights.includes(game.f) && game.f) || [...launches].reverse().find(l => l.from) || flights.at(-1),
    m = q && meshOf(q);
  return m ? V.copy(m.group.position) : null;
}
const subjects = () => Object.keys(KINDS).filter(k => find(k));
function aim(what) {
  const at = find(what);
  if (!at) return;
  const big = W.kit.long || 72,
    [near, far, usual] = { ship: [14, big * 5, big * 1.05], missile: [7, 420, 24], target: [22, 600, 110] }[what];
  Object.assign(P, { what, near, far, at: at.clone(), off: new Vector3() });
  // from wherever you were looking, as near as it allows
  V.subVectors(cam.position, at);
  P.dist = clamp(P.seen === what ? V.length() : usual * Math.max(1, 1.1 / cam.aspect), near, far);
  P.seen = what;
  P.turn = Math.atan2(V.z, V.x);
  P.high = clamp(Math.asin(clamp(V.y / (V.length() || 1), -1, 1)), 0.05, 1.1);
}
// It hangs on to what it is pointed at, so it goes along while the clock creeps.
function eye() {
  const at = find(P.what);
  if (at) P.at.copy(at);
  const { at: a, off, dist, turn, high } = P,
    x = a.x + off.x + Math.cos(turn) * Math.cos(high) * dist,
    z = a.z + off.z + Math.sin(turn) * Math.cos(high) * dist,
    low = Math.max(W.heightAt(x, z) + 0.9, (coast && !W.docked() ? land(coast, x, z) : -20) + 1.6);
  cam.position.set(x, Math.max(a.y + off.y + Math.sin(high) * dist, low), z);
  lens(P.crop || P.lens);
  cam.lookAt(a.x + off.x, a.y + off.y, a.z + off.z);
  cam.rotateZ((P.lean * Math.PI) / 180);
}
// Slide the whole view across or up, by so many dots of the window.
function slide(x, y) {
  const k = (2 * P.dist * Math.tan((P.lens * Math.PI) / 360)) / frame.size().h,
    most = P.dist * 0.9 + 20;
  SIDE.setFromMatrixColumn(cam.matrixWorld, 0);
  UP.setFromMatrixColumn(cam.matrixWorld, 1);
  P.off.addScaledVector(SIDE, -x * k).addScaledVector(UP, y * k).clampLength(0, most);
}
const closer = k => (P.dist = clamp(P.dist * k, P.near, P.far));

// One finger walks round it. Two come closer, and slide. With a mouse: drag, the wheel, and drag with the other button or Shift.
const cv = frame.canvas;
cv.addEventListener('pointerdown', e => {
  if (!P) return;
  P.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
});
cv.addEventListener('pointermove', e => {
  const t = P?.touches.get(e.pointerId);
  if (!t) return;
  const dx = e.clientX - t.x,
    dy = e.clientY - t.y,
    other = [...P.touches].find(([id]) => id !== e.pointerId)?.[1];
  if (other) {
    const was = Math.hypot(t.x - other.x, t.y - other.y),
      now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
    if (now > 20) closer(was / now);
    slide(dx / 2, dy / 2);
  } else if (e.shiftKey || e.buttons & 6) slide(dx, dy);
  else {
    P.turn += dx * 0.006;
    P.high = clamp(P.high + dy * 0.005, -0.5, 1.5);
  }
  Object.assign(t, { x: e.clientX, y: e.clientY });
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => P?.touches.delete(e.pointerId));
cv.addEventListener('contextmenu', e => P && e.preventDefault());
cv.addEventListener('wheel', e => P && (e.preventDefault(), closer(Math.exp(clamp(e.deltaY, -120, 120) * 0.0015))), { passive: false });

// ---- The card beside it

const box = Object.assign(document.createElement('div'), { id: 'crop', hidden: true });
frame.canvas.after(box);
box.addEventListener('animationend', () => box.classList.remove('flash'));
// The part of the window that will be in the picture: [width, height] in points.
function cut() {
  const { w, h } = frame.size(),
    k = SHAPES[shape][1] || w / h;
  return w / h > k ? [h * k, h] : [w, w / k];
}
function develop() {
  if (!P) return;
  const [w, h] = cut();
  Object.assign(box.style, { width: w + 'px', height: h + 'px' });
  frame.el.style.setProperty('--film', FILMS[film][1].map(([n, v]) => `${n}(${v})`).join(' ') || 'none'); // css/cine.css: over whatever a missile's own camera does to the window
}
frame.onsize(develop);

const after = (all, k) => ((all = Object.keys(all)), all[(all.indexOf(k) + 1) % all.length]); // the next one round
const keys = (list, lit, name) => `<div class="row ph-row">${list.map(([id, label]) => `<button class="con-key${id === lit ? ' on' : ''}" aria-pressed="${id === lit}" data-${name}="${id}">${label}</button>`).join('')}</div>`;
function card() {
  stage.pace = 0; // the key that was held down is about to go
  const menu = frame.menu(
    `<div class="body ph">${keys(subjects().map(k => [k, KINDS[k]]), P.what, 'what')}
      <div class="faders"><label for="ph-lens">Zoom</label><input class="con-fader" id="ph-lens" type="range" min="0" max="20" step="1">
        <label for="ph-lean">Lean</label><input class="con-fader" id="ph-lean" type="range" min="-10" max="10" step="1"></div>
      <div class="row ph-row"><button class="con-key" id="ph-shape">${SHAPES[shape][0]}<small>Shape</small></button><button class="con-key" id="ph-film">${FILMS[film][0]}<small>Film</small></button>
        <button class="con-key" id="ph-run">Hold: run<small>Time, slowly</small></button></div></div>
    <div class="keys"><button class="con-key back" id="ph-back">Back</button><button class="con-key red" id="ph-take">Take photo</button></div>`,
  );
  menu.firstChild.after(gauges);
  on('[data-what]', d => (aim(d.what), card()), menu);
  on('#ph-shape', () => ((shape = after(SHAPES, shape)), develop(), card()), menu);
  on('#ph-film', () => ((film = after(FILMS, film)), develop(), card()), menu);
  on('#ph-back', close, menu);
  on('#ph-take', take, menu);
  // 0 is as wide as it goes, 20 as long
  const fader = (id, set, from) => {
    const f = menu.querySelector(id),
      draw = () => f.style.setProperty('--at', (f.value - f.min) / (f.max - f.min));
    f.value = from;
    f.oninput = () => (set(+f.value), draw());
    draw();
  };
  fader('#ph-lens', v => (P.lens = 90 * 0.9 ** v), Math.round(Math.log(P.lens / 90) / Math.log(0.9)));
  fader('#ph-lean', v => (P.lean = v * 2), P.lean / 2);
  const go = menu.querySelector('#ph-run'),
    let_ = yes => e => {
      if (e.type.startsWith('key') && e.key !== ' ' && e.key !== 'Enter') return;
      if (!P || (yes && e.repeat)) return;
      stage.pace = yes ? SLOW : 0;
      go.classList.toggle('on', yes);
      if (!yes && subjects().join() !== [...menu.querySelectorAll('[data-what]')].map(b => b.dataset.what).join()) card(); // something has come or gone
    };
  for (const n of ['pointerdown', 'keydown']) go.addEventListener(n, let_(true));
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) go.addEventListener(n, let_(false));
  go.oncontextmenu = e => e.preventDefault();
}

// ---- Taking it

// The same as the browser's own filters, as one set of sums on red, green and blue: [[r, g, b, plus], ...].
function matrix(steps) {
  let M = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]];
  const L = [0.2126, 0.7152, 0.0722];
  for (const [n, v] of steps) {
    const S = {
      saturate: () => L.map((_, i) => L.map((l, j) => l * (1 - v) + (i === j ? v : 0))),
      grayscale: () => L.map((_, i) => L.map((l, j) => l * v + (i === j ? 1 - v : 0))),
      sepia: () => [[0.393, 0.769, 0.189], [0.349, 0.686, 0.168], [0.272, 0.534, 0.131]].map((r, i) => r.map((l, j) => l * v + (i === j ? 1 - v : 0))),
      contrast: () => L.map((_, i) => L.map((_, j) => (i === j ? v : 0))),
      brightness: () => L.map((_, i) => L.map((_, j) => (i === j ? v : 0))),
    }[n]();
    const plus = n === 'contrast' ? 127.5 * (1 - v) : 0;
    M = S.map(r => [0, 1, 2, 3].map(j => r[0] * M[0][j] + r[1] * M[1][j] + r[2] * M[2][j] + (j === 3 ? plus : 0)));
  }
  return M;
}
function dip(canvas) {
  const steps = FILMS[film][1];
  if (!steps.length) return;
  const g = canvas.getContext('2d'),
    all = g.getImageData(0, 0, canvas.width, canvas.height),
    { data: d } = all,
    [a, b, c] = matrix(steps);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      q = d[i + 1],
      s = d[i + 2];
    d[i] = a[0] * r + a[1] * q + a[2] * s + a[3];
    d[i + 1] = b[0] * r + b[1] * q + b[2] * s + b[3];
    d[i + 2] = c[0] * r + c[1] * q + c[2] * s + c[3];
  }
  g.putImageData(all, 0, 0);
}
async function take() {
  const my = P,
    [w, h] = cut(),
    k = LONG / Math.max(w, h),
    size = frame.size();
  stage.pace = 0;
  // a picture cut out of the window sees less, up and down, than the window does
  P.crop = (Math.atan(Math.tan((P.lens * Math.PI) / 360) * (h / size.h)) * 360) / Math.PI;
  crop(w / size.w, h / size.h); // and the same drops, as round as they were
  const c = snap(Math.round(w * k), Math.round(h * k), stage.draw);
  P.crop = 0;
  crop();
  stage.draw();
  A.tick();
  flash();
  dip(c);
  const blob = await new Promise(f => c.toBlob(f, 'image/jpeg', 0.93));
  if (P && P === my && blob) show(blob);
}
function flash() {
  box.classList.remove('flash');
  void box.offsetWidth;
  box.classList.add('flash');
}
// The print, and how to keep it. A phone asks where it should go, and a computer puts it with your downloads.
function show(blob) {
  const now = new Date(),
    name = `cold-launch-${[now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join('-')}.jpg`,
    file = new File([blob], name, { type: 'image/jpeg' }),
    url = URL.createObjectURL(blob),
    share = touch && !!navigator.canShare?.({ files: [file] }),
    menu = frame.menu(
      `<div class="body ph"><h1 class="con-plate">Photo</h1><div class="ph-print"><img alt="The photo you took" src="${url}"></div>
        <p class="slip">${touch ? 'Press Save, or hold your finger on the picture.' : 'Press Save, or right-click the picture to copy it.'}</p></div>
      <div class="keys"><button class="con-key back" id="ph-more">Take another</button><button class="con-key red" id="ph-save">Save</button></div>`,
    ),
    save = menu.querySelector('#ph-save');
  on('#ph-more', () => (URL.revokeObjectURL(url), card()), menu);
  on('#ph-save', async () => {
    if (share)
      try {
        await navigator.share({ files: [file] });
        save.textContent = 'Saved';
        return;
      } catch (e) {
        if (e.name === 'AbortError') return; // changed your mind
      }
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    save.textContent = 'Saved';
  }, menu);
}
