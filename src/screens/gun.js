// The gun's station on the ship's console: the live view above, the gun's controls below.
// Hold a finger down to fire and drag to aim, on the thumb pad or on the view itself. Lift it, and the crew swings the gun
// roughly towards whatever comes next. Ships with interceptors also get a key to hold them or let the crew launch,
// and tapping a threat on the scope spends one on it.
//
//   const gun = makeGunStation(el, { view })   once. el: where the controls go. view: the element over the 3D picture.
//   gun.open(run) / gun.close()                take the gun, or hand it back to the crew
//   gun.look('gun' or 'outside')               along the barrels, or from wherever you put the camera
//   gun.frame(dt, cam)                         every frame while open. Looking along the barrels, it places the camera too
//   gun.on(e)                                  every event from run.ev, open or not
//   gun.alert(run)                             true while something is inbound, to light the station's lamp
import * as T from 'three';
import { counter, dial } from '../ui/console.js';
import { cover, covers } from '../sim/cover.js';
import { radarOut } from '../sim/damage.js';
import { feel } from '../camera.js';
import { named } from '../input.js';
import { set } from '../settings.js';
import { INK } from '../ui/ink.js';
import { gunAt, sway, nearest, leadOn, swing, inbound } from '../sim/defence.js';
const P = new T.Vector3(),
  FOV = 38,
  OVER = 1, // the eye's height over the barrels, in metres
  FAR = 2000, // metres from the middle of the scope to its rim
  EDGE = 46; // drag further than this from where you touched, and the gun keeps turning
const SIGHT = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor">
  <circle r="92" stroke-width="3"/><circle r="48" stroke-width="2"/><circle r="3" stroke-width="2.5"/>
  <path stroke-width="2.5" d="M-92 0H-60M60 0H92M0-92V-60M0 60V92"/></g></svg>`;

export function makeGunStation(el, { view }) {
  const over = document.createElement('div');
  over.className = 'gun-view';
  over.innerHTML = `<div class="sight">${SIGHT}</div><div class="lead"></div><div class="mark"><span></span></div>
    <div class="turn"></div><div class="call" aria-live="polite"></div>`;
  over.hidden = true;
  view.append(over);
  el.classList.add('gun-station');
  el.innerHTML = `<div class="col"><canvas class="scope" role="img" aria-label="Scope: what is coming, with the bow at the top. Tap one to swing the gun to it"></canvas>
    <span class="con-lamp incoming">Incoming</span>
    <button class="con-key cover" hidden aria-pressed="true"></button></div>
    <div class="stick" role="application" aria-label="Gun. Hold to fire, drag to aim. Or use the arrow keys and space"><i></i><span>Hold to fire<br>Drag to aim</span></div>
    <div class="col"><div class="heat"></div><div class="rounds con-screen"><b></b><small>shells</small></div></div>`;
  el.hidden = true;
  const $ = q => over.querySelector(q) || el.querySelector(q),
    stick = $('.stick'),
    knob = $('.stick i'),
    scope = $('.scope'),
    heat = dial($('.heat'), { label: 'Heat', max: 100, big: 25, red: 75, quick: true }),
    count = counter($('.rounds b'), 3),
    thumb = { id: null, x: 0, y: 0, x0: 0, y0: 0, dx: 0, dy: 0, t: 0, up: 9 },
    keys = new Set(),
    size = { w: 1, h: 1 };
  let run = null,
    said = 0,
    sweep = 0,
    beam = 0, // which way the old scope's beam points, from the bow
    seen = new WeakMap(), // what the scope remembers of each threat
    outside = false,
    shown = {};
  new ResizeObserver(() => ((size.w = view.clientWidth || 1), (size.h = view.clientHeight || 1))).observe(view);
  // Only touch the page when something changed: it keeps phones cool.
  const put = (key, v, fn) => shown[key] !== v && ((shown[key] = v), fn(v));
  const say = (s, t = 1.6) => ((said = t), put('call', s, v => ($('.call').textContent = v)));

  for (const pad of [stick, view]) {
    pad.addEventListener('pointerdown', e => {
      if (!run || thumb.id !== null || e.target.closest('button')) return;
      pad.setPointerCapture(e.pointerId);
      Object.assign(thumb, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, t: 0 });
      stick.classList.add('held');
    });
    pad.addEventListener('pointermove', e => {
      if (e.pointerId !== thumb.id) return;
      thumb.dx += e.clientX - thumb.x;
      thumb.dy += e.clientY - thumb.y;
      thumb.x = e.clientX;
      thumb.y = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => e.pointerId === thumb.id && let_go());
  }
  function let_go() {
    thumb.id = null;
    thumb.up = 0;
    knob.style.transform = '';
    stick.classList.remove('held');
  }
  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '];
  addEventListener('keydown', e => {
    const key = named(e.key);
    if (!run || !KEYS.includes(key) || e.target.closest?.('button, input')) return;
    keys.add(key);
    e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(named(e.key)));
  addEventListener('blur', () => keys.clear());
  // The crew's interceptors: let them launch, or save them.
  $('.cover').onclick = () => run && (run.cover.free = !run.cover.free);
  // Tap near a blip to pick it, and spend one of those on it if there are any.
  scope.onclick = e => {
    if (!run) return;
    const b = scope.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2;
    let best = null,
      near = 30;
    for (const q of run.threats) {
      const [bx, by] = blip(q, b.width / 2),
        d = Math.hypot(bx - x, by - y);
      if (d < near) [best, near] = [q, d];
    }
    if (best) (run.gun.pick = best), swing(run, true), cover(run, best);
  };

  function open(r) {
    run = r;
    run.gun.manned = true;
    run.gun.trigger = false;
    keys.clear();
    Object.assign(thumb, { id: null, dx: 0, dy: 0, up: 9 });
    shown = {};
    over.hidden = el.hidden = false;
    swing(run);
    say(nearest(run) ? 'Hold to fire. Drag to aim.' : 'Nothing coming yet', 2.5);
  }
  function close() {
    if (run) (run.gun.manned = run.gun.trigger = run.gun.sighting = false);
    let_go();
    run = null;
    over.hidden = el.hidden = true;
  }

  function aim(dt, G, q) {
    const held = thumb.id !== null,
      key = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0),
      kx = key('ArrowRight', 'ArrowLeft'),
      ky = key('ArrowUp', 'ArrowDown');
    let k = ((FOV * Math.PI) / 180 / size.h) * 1.2 * set.aim,
      px = 0,
      py = 0;
    // a little stickier when you are nearly on
    if (q && Math.hypot(Math.sin(q.yaw - G.want.yaw), q.pitch - G.want.pitch) < 0.05) k *= 0.7;
    if (held) {
      const x = thumb.x - thumb.x0,
        y = thumb.y - thumb.y0,
        d = Math.hypot(x, y) || 1,
        push = Math.min(1, Math.max(0, d - EDGE) / 50),
        reach = Math.min(d, EDGE) / d;
      px = (x / d) * push;
      py = (y / d) * push;
      knob.style.transform = `translate(${(x * reach).toFixed(1)}px,${(y * reach).toFixed(1)}px)`;
    }
    G.want.yaw += thumb.dx * k + (kx * 0.5 + px * 1.1) * set.aim * dt;
    G.want.pitch -= thumb.dy * k + (-ky * 0.35 + py * 0.5) * set.aim * dt;
    thumb.dx = thumb.dy = 0;
    thumb.t += dt;
    if (held || kx || ky || keys.has(' ')) (thumb.up = 0), (G.manned = true);
    else thumb.up += dt;
    // Looking on with your hands off? The crew keeps shooting until you take hold.
    const near = nearest(run),
      theirs = thumb.up > 2 && !!near?.k.hurt && near.d < 900;
    if (theirs && G.manned) say('Crew firing. Hold to take over.', 2.5);
    G.manned = !theirs;
    if (theirs) return;
    G.trigger = (held && thumb.t > 0.1) || keys.has(' ');
    if (thumb.up > (near ? 0.7 : 4)) swing(run);
  }

  function frame(dt, cam) {
    const G = run.gun,
      q = nearest(run),
      lead = q && leadOn(run, q),
      g = gunAt(run);
    aim(dt, G, lead);
    G.sighting = !outside; // the turret's own roof is not drawn while you look out of it
    if (!outside) {
      // the camera sits just above the barrels, and tips back with them
      const w = sway(run),
        yaw = G.yaw + w.yaw,
        pitch = G.pitch + w.pitch,
        c = Math.cos(pitch),
        UP = OVER + (G.mounts[G.mount].eye || 0),
        dir = [c * Math.cos(yaw), Math.sin(pitch), c * Math.sin(yaw)],
        shake = set.shake * Math.max(feel.quake * 0.03, G.trigger && !G.hot && G.rounds > 0 ? 0.0032 : 0),
        j = () => (Math.random() - 0.5) * shake;
      if (cam.fov !== FOV) (cam.fov = FOV), cam.updateProjectionMatrix();
      cam.up.set(0, 1, 0);
      const back = 0.7 * c + UP * dir[1]; // level: a little behind the pivot. Barrels up: further back and lower
      cam.position.set(g.x - Math.cos(yaw) * back, g.y + UP * c - 0.7 * dir[1], g.z - Math.sin(yaw) * back);
      cam.lookAt(cam.position.x + dir[0], cam.position.y + dir[1] + j(), cam.position.z + dir[2] + j());
      cam.rotateZ(set.tilt ? 0.02 * Math.sin(run.t * 0.9) : 0);
    }
    cam.updateMatrixWorld();
    put('outside', outside, v => ($('.sight').style.display = v ? 'none' : ''));
    draw(dt, G, q, lead, g, cam, outside);
  }
  const at = (node, x, y) => (node.style.transform = `translate(${(((x + 1) / 2) * size.w).toFixed(1)}px,${(((1 - y) / 2) * size.h).toFixed(1)}px)`);
  function draw(dt, G, q, lead, g, cam, outside) {
    if ((said -= dt) < 0) say(G.mute ? 'Both guns are out. The crew is on it.' : G.short ? 'The other gun is out. This one can’t turn that far.' : G.rounds <= 0 ? 'Out of shells' : G.hot ? 'Too hot. Let it cool.' : '', 0);
    put('hot', G.hot, () => (shown.heat = null));
    put('heat', Math.round(Math.min(1, G.heat) * 50), v => heat(v * 2, G.hot ? 'TOO HOT' : ''));
    put('rounds', G.rounds, count);
    put('few', G.rounds < 100, v => $('.rounds').classList.toggle('few', v));
    put('alarm', inbound(run), v => $('.incoming').classList.toggle('red', v));
    const C = run.cover,
      left = covers(run);
    put('cover', (C.short.from.length + C.long.from.length ? 1 : 0) && (left || shown.had) ? `${radarOut(run) ? 'No radar' : C.free ? 'Crew free' : 'On hold'}|${left}` : '', v => {
      const b = $('.cover'),
        [word, n] = v.split('|');
      shown.had = !!v;
      b.hidden = !v;
      b.classList.toggle('on', C.free && +n > 0 && !radarOut(run));
      b.setAttribute('aria-pressed', C.free);
      b.innerHTML = `${n > 0 ? word : 'None left'}<small>${n} interceptor${n === 1 ? '' : 's'}</small>`;
    });
    let see = false;
    if (q) {
      P.set(q.x, q.y, q.z).project(cam);
      see = P.z < 1 && Math.abs(P.x) < 0.96 && Math.abs(P.y) < 0.94;
      if (see) {
        at($('.mark'), P.x, P.y);
        put('range', Math.max(0, Math.round(q.d / 50) * 50), v => ($('.mark span').textContent = v + ' m'));
        put('close', !!q.k.hurt && q.d < 500, v => $('.mark').classList.toggle('close', v));
      } else if (!outside) {
        // which way to swing: the bearing beats the projection, which flips for things behind you
        const side = Math.sin(Math.atan2(q.z - g.z, q.x - g.x) - G.yaw),
          ahead = P.z < 1 && Math.abs(P.x) < 0.96;
        put('way', ahead ? (P.y > 0 ? '▲' : '▼') : side > 0 ? '▶' : '◀', v => {
          $('.turn').textContent = v;
          $('.turn').dataset.way = v;
        });
      }
    }
    put('see', see, v => ($('.mark').hidden = !v));
    put('off', !!q && !see && !outside, v => ($('.turn').hidden = !v));
    let pip = false;
    if (q && !outside && G.sight.lead && !radarOut(run) && q.d < G.kind.speed * G.kind.life) {
      const c = Math.cos(lead.pitch);
      P.set(cam.position.x + c * Math.cos(lead.yaw) * 100, cam.position.y + Math.sin(lead.pitch) * 100, cam.position.z + c * Math.sin(lead.yaw) * 100).project(cam);
      if ((pip = P.z < 1)) at($('.lead'), P.x, P.y);
    }
    put('pip', pip, v => ($('.lead').hidden = !v));
    if ((sweep -= dt) < 0) (sweep = 0.07), drawScope(G, q);
  }
  // The scope: bow up, the ship in the middle.
  function blip(q, r) {
    const dx = q.x - run.ship.x,
      dz = q.z - run.ship.z,
      a = Math.atan2(dz, dx) - run.ship.heading,
      d = Math.min(0.93, Math.hypot(dx, dz) / FAR) * r;
    return [Math.sin(a) * d, -Math.cos(a) * d];
  }
  function drawScope(G, q) {
    const w = scope.clientWidth,
      r = w / 2,
      k = Math.min(2, devicePixelRatio || 1),
      c = scope.getContext('2d');
    if (!w) return;
    if (scope.width !== Math.round(w * k)) scope.width = scope.height = Math.round(w * k);
    c.setTransform(k, 0, 0, k, r * k, r * k);
    c.clearRect(-r, -r, w, w);
    const up = -Math.PI / 2,
      { face, arc } = G.mounts[G.mount];
    c.fillStyle = INK.lit + '1c'; // where this mount can turn, out to where shells burn out
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, ((G.kind.speed * G.kind.life) / FAR) * r, up + face - arc, up + face + arc);
    c.fill();
    c.strokeStyle = INK.lit + '55';
    c.lineWidth = 1;
    for (const m of [500, 1000, 1500]) c.beginPath(), c.arc(0, 0, (m / FAR) * r, 0, 7), c.stroke();
    const a = up + G.yaw - run.ship.heading;
    c.strokeStyle = INK.pale;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    c.stroke();
    c.fillStyle = INK.pale; // the ship
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(3, 6);
    c.lineTo(-3, 6);
    c.fill();
    const era = +el.closest('[data-era]')?.dataset.era || 1,
      dot = (x, y, col, big = 4) => ((c.fillStyle = col), c.beginPath(), c.arc(x, y, big, 0, 7), c.fill()),
      hot = t => (t.k.hurt ? INK.hot : INK.pale),
      snow = (n, bright, big) => {
        for (let i = 0; i < n; i++) {
          c.fillStyle = `rgba(${INK.spark},${Math.random() * bright})`;
          const a = Math.random() * 6.3,
            d = Math.sqrt(Math.random()) * r;
          c.fillRect(Math.cos(a) * d, Math.sin(a) * d, big, big);
        }
      };
    if (radarOut(run)) return snow(300, 0.7, 2); // hit: nothing on it until the crew has mended it
    if (era === 1) {
      // An old scope: a beam goes round, and lights up what it passes. The spots fade until it comes by again.
      const was = beam;
      beam = (beam + 0.28) % (Math.PI * 2);
      for (let i = 0; i < 14; i++) {
        c.fillStyle = `rgba(${INK.sweep},${(0.02 * (14 - i)) / 2})`;
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, r, up + beam - (i + 1) * 0.07, up + beam);
        c.fill();
      }
      snow(26, 0.35, 1.5);
      for (const t of run.threats) {
        const [x, y] = blip(t, r),
          way = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2),
          passed = was < beam ? way >= was && way < beam : way >= was || way < beam;
        if (passed || !seen.has(t)) seen.set(t, { x, y, left: 1 });
        const s = seen.get(t);
        s.left = Math.max(0.35, s.left - 0.035);
        c.globalAlpha = s.left;
        dot(s.x, s.y, hot(t), 5);
        c.globalAlpha = 1;
      }
    } else
      for (const t of run.threats) {
        const [x, y] = blip(t, r),
          s = seen.get(t) || { trail: [], n: 0 };
        seen.set(t, s);
        if (s.n++ % 6 === 0) s.trail = [[x, y], ...s.trail].slice(0, 6);
        s.trail.forEach(([a, b], i) => ((c.globalAlpha = 0.5 - i * 0.08), dot(a, b, hot(t), 2)));
        c.globalAlpha = 1;
        dot(x, y, hot(t));
        if (era < 3) continue;
        // The newest set works out how long you have.
        c.fillStyle = INK.bright;
        c.font = '600 13px Oswald, Arial Narrow, Arial';
        c.textAlign = x > 0 ? 'right' : 'left';
        const speed = Math.hypot(t.vx || 0, t.vy || 0, t.vz || 0);
        if (speed > 20) c.fillText(Math.ceil(Math.hypot(t.x - run.ship.x, t.z - run.ship.z) / speed) + ' s', x + (x > 0 ? -11 : 11), y + 5);
      }
    if (!q || !run.threats.includes(q)) return;
    const [x, y] = era === 1 && seen.has(q) ? [seen.get(q).x, seen.get(q).y] : blip(q, r);
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, 9, 0, 7);
    c.stroke();
  }
  function on(e) {
    if (!run) return;
    if (e.on === 'incoming') say(e.q.k.top ? 'Missile, coming in high' : 'Missile, coming in low');
    if (e.on === 'drone') say('Practice drone up. Hold to fire, drag to aim.', 3);
    if (e.on === 'stopped' || /(drone|passer)-down/.test(e.on)) say('Got it');
    if (e.on === 'struck') say('It got through');
    if (e.on === 'gun-out') say(`${e.o.name} is out`);
    if (e.on === 'radar-out') say('Radar is out. Aim by eye.', 2.5);
    if (e.on === 'fixed') say(`${e.o.name} is working again`);
    if (e.on === 'gun-empty') say('Out of shells');
    if (e.on === 'cover') say('Missile away');
    if (e.on === 'cover-miss') say('It missed');
  }
  return { open, close, look: v => (outside = v === 'outside'), frame, on, alert: inbound, get active() { return !!run; } };
}
