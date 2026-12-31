// The gun view: you look along the barrels of whichever mount bears. Hold a finger down to fire, and drag to aim.
// Lift it, and the crew swings the gun roughly towards whatever comes next.
//
//   const gun = gunView(document.body);   once
//   gun.open(run) / gun.close()           take the gun, or hand it back to the crew
//   gun.frame(dt, run, cam)               every frame while open: puts the camera there and draws the sight
//   gun.on(e)                             every event from run.ev, open or not
import * as T from 'three';
import { dial } from '../ui/console.js';
import { gunAt, sway, nearest, leadOn, swing } from '../sim/defence.js';
const P = new T.Vector3(),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  FOV = 38;
const SIGHT = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor">
  <circle r="92" stroke-width="3"/><circle r="48" stroke-width="2"/><circle r="3" stroke-width="2.5"/>
  <path stroke-width="2.5" d="M-92 0H-60M60 0H92M0-92V-60M0 60V92"/></g></svg>`;

export function gunView(host) {
  const el = document.createElement('div');
  el.id = 'gun';
  el.hidden = true;
  el.innerHTML = `<div class="pad" aria-label="Hold to fire, drag to aim"></div><div class="sight">${SIGHT}</div><div class="lead"></div>
    <div class="mark"><span></span></div><div class="turn"></div><div class="call" aria-live="polite"></div>
    <div class="dials"><div class="heat"></div><div class="rounds con-screen"><b></b> shells</div></div>`;
  host.append(el);
  const $ = q => el.querySelector(q),
    pad = $('.pad'),
    heat = dial($('.heat'), { label: 'HEAT', max: 100, big: 25, red: 75, quick: true }),
    thumb = { id: null, x: 0, y: 0, dx: 0, dy: 0, t: 0, up: 9 },
    keys = new Set();
  let run = null,
    kick = 0,
    said = 0,
    shown = {};
  // Only touch the page when something changed: it keeps phones cool.
  const put = (key, v, fn) => shown[key] !== v && ((shown[key] = v), fn(v));
  const say = (s, t = 1.6) => ((said = t), put('call', s, v => ($('.call').textContent = v)));

  pad.onpointerdown = e => {
    if (thumb.id !== null) return;
    pad.setPointerCapture(e.pointerId);
    Object.assign(thumb, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: 0 });
  };
  pad.onpointermove = e => {
    if (e.pointerId !== thumb.id) return;
    thumb.dx += e.clientX - thumb.x;
    thumb.dy += e.clientY - thumb.y;
    thumb.x = e.clientX;
    thumb.y = e.clientY;
  };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
    if (e.pointerId === thumb.id) (thumb.id = null), (thumb.up = 0);
  };
  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '];
  addEventListener('keydown', e => run && KEYS.includes(e.key) && (keys.add(e.key), e.preventDefault()));
  addEventListener('keyup', e => keys.delete(e.key));
  addEventListener('blur', () => keys.clear());

  function open(r) {
    run = r;
    run.gun.manned = true;
    run.gun.trigger = false;
    keys.clear();
    Object.assign(thumb, { id: null, dx: 0, dy: 0, up: 9 });
    shown = {};
    el.hidden = false;
    el.classList.toggle('director', run.gun.sight.lead);
    swing(run);
    say(nearest(run) ? 'Hold to fire. Drag to aim.' : 'Nothing coming yet', 2.5);
  }
  function close() {
    if (run) (run.gun.manned = false), (run.gun.trigger = false);
    run = null;
    el.hidden = true;
  }

  function aim(dt, G, q) {
    const held = thumb.id !== null,
      key = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0),
      kx = key('ArrowRight', 'ArrowLeft'),
      ky = key('ArrowUp', 'ArrowDown');
    let k = ((FOV * Math.PI) / 180 / innerHeight) * 1.35;
    // a little stickier when you are nearly on
    if (q && Math.hypot(Math.sin(q.yaw - G.want.yaw), q.pitch - G.want.pitch) < 0.05) k *= 0.7;
    G.want.yaw += thumb.dx * k + kx * 0.5 * dt;
    G.want.pitch -= thumb.dy * k + -ky * 0.35 * dt;
    thumb.dx = thumb.dy = 0;
    thumb.t += dt;
    G.trigger = (held && thumb.t > 0.1) || keys.has(' ');
    if (held || kx || ky || keys.has(' ')) thumb.up = 0;
    else if ((thumb.up += dt) > 0.7) swing(run);
  }

  function frame(dt, r, cam) {
    const G = run.gun,
      q = nearest(run),
      lead = q && leadOn(run, q);
    aim(dt, G, lead);
    // the camera sits just above the barrels, and tips back with them
    const g = gunAt(run),
      w = sway(run),
      yaw = G.yaw + w.yaw,
      pitch = G.pitch + w.pitch;
    kick = G.trigger && !G.hot && G.rounds > 0 && !calm ? 0.0016 : 0;
    const j = () => (Math.random() - 0.5) * 2 * kick,
      c = Math.cos(pitch),
      dir = [c * Math.cos(yaw), Math.sin(pitch), c * Math.sin(yaw)];
    if (cam.fov !== FOV) (cam.fov = FOV), cam.updateProjectionMatrix();
    cam.up.set(0, 1, 0);
    cam.position.set(g.x - dir[0] * 0.3 - Math.cos(yaw) * dir[1] * 1.3, g.y + 1.3 * c, g.z - dir[2] * 0.3 - Math.sin(yaw) * dir[1] * 1.3);
    cam.lookAt(cam.position.x + dir[0], cam.position.y + dir[1] + j(), cam.position.z + dir[2] + j());
    cam.rotateZ(calm ? 0 : 0.02 * Math.sin(run.t * 0.9));
    cam.updateMatrixWorld();
    draw(dt, G, q, lead, g, cam);
  }
  const W = () => innerWidth,
    H = () => innerHeight,
    at = (node, x, y) => (node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);
  function draw(dt, G, q, lead, g, cam) {
    if ((said -= dt) < 0) say(G.rounds <= 0 ? 'Out of shells' : G.hot ? 'Too hot. Let it cool.' : '', 0);
    put('heat', Math.round(Math.min(1, G.heat) * 50), v => heat(v * 2, G.hot ? 'TOO HOT' : ''));
    put('hot', G.hot, () => (shown.heat = null));
    put('rounds', G.rounds, v => ($('.rounds b').textContent = v));
    put('few', G.rounds < 100, v => el.classList.toggle('few', v));
    let see = false;
    if (q) {
      P.set(q.x, q.y, q.z).project(cam);
      see = P.z < 1 && Math.abs(P.x) < 0.96 && Math.abs(P.y) < 0.94;
      if (see) {
        at($('.mark'), ((P.x + 1) / 2) * W(), ((1 - P.y) / 2) * H());
        const m = Math.max(0, Math.round(q.d / 50) * 50);
        put('range', m, v => ($('.mark span').textContent = v + ' m'));
        put('close', q.k.hurt && q.d < 500, v => $('.mark').classList.toggle('close', v));
      } else {
        // which way to swing: the bearing beats the projection, which flips for things behind you
        const side = Math.sin(Math.atan2(q.z - g.z, q.x - g.x) - G.yaw),
          ahead = P.z < 1 && Math.abs(P.x) < 0.96;
        put('way', ahead ? (P.y > 0 ? '▲' : '▼') : side > 0 ? '▶' : '◀', v => {
          $('.turn').textContent = v;
          $('.turn').dataset.way = v;
        });
      }
    }
    put('see', !!see, v => ($('.mark').hidden = !v));
    put('off', !!q && !see, v => ($('.turn').hidden = !v));
    let pip = false;
    if (q && G.sight.lead && q.d < G.kind.speed * G.kind.life) {
      const c = Math.cos(lead.pitch);
      P.set(cam.position.x + c * Math.cos(lead.yaw) * 100, cam.position.y + Math.sin(lead.pitch) * 100, cam.position.z + c * Math.sin(lead.yaw) * 100).project(cam);
      if ((pip = P.z < 1)) at($('.lead'), ((P.x + 1) / 2) * W(), ((1 - P.y) / 2) * H());
    }
    put('pip', pip, v => ($('.lead').hidden = !v));
  }
  function on(e) {
    if (!run) return;
    if (e.on === 'incoming') say(e.q.k.top ? 'Missile, coming in high' : 'Missile, coming in low');
    if (e.on === 'drone') say('Practice drone up. Hold to fire, drag to aim.', 3);
    if (e.on === 'stopped' || e.on === 'drone-down') say('Got it');
    if (e.on === 'struck') say('It got through');
    if (e.on === 'gun-empty') say('Out of shells');
  }
  return { open, close, frame, on, el, get active() { return !!run; } };
}
