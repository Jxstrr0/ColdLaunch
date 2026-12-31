// Air defence missiles. No drawing here.
//
// The crew can cope with a few threats by itself. Late in the game there are more than it can handle, and pointing them
// out yourself is quicker. run.cover.free is the other choice. Free: the crew launches at whatever comes. Hold: they save them, and launch only at
// what you point out with cover(run, q). The ship needs launchers (sams or longsams in data/ships.js) and the fit for them.
import { SAMS } from '../data/guns.js';
import { down } from './defence.js';
import { radarOut } from './damage.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function startCover(run) {
  const { kit, fit } = run,
    more = fit.includes('loaders') ? 1.5 : 1,
    stock = (key, on, from) => ({ k: SAMS[key], key, from: from || [], left: on && from?.length ? Math.round(SAMS[key].rounds * more) : 0, wait: 0, n: 0 });
  run.cover = { free: true, short: stock('short', fit.includes('sam1'), kit.sams), long: stock('long', fit.includes('sam2'), kit.longsams), flights: [] };
}
export const covers = run => run.cover.short.left + run.cover.long.left;
const chased = (run, q) => run.cover.flights.some(c => c.q === q && !c.end && !c.past);

// Launch one at q now. False if nothing aboard can reach it, or one is already on its way.
export function cover(run, q) {
  if (!q || q.end || !q.k.hurt || chased(run, q) || radarOut(run)) return false; // they can't be guided without the radar
  for (const s of [run.cover.long, run.cover.short]) if (s.left && s.wait <= 0 && q.d > s.k.near && q.d < s.k.far && send(run, s, q)) return true;
  return false;
}
function send(run, s, q) {
  const { x, z, heading: h } = run.ship,
    yaw = Math.atan2(q.z - z, q.x - x),
    // the lids take turns; a launcher has to be able to turn that way
    from = s.k.cold ? s.from[s.n % s.from.length] : s.from.find(m => Math.abs(wrap(yaw - h - m.face)) < 2.4);
  if (!from) return false;
  const c = {
    s,
    k: s.k,
    q,
    from,
    x: x + from.x * Math.cos(h) - (from.z || 0) * Math.sin(h),
    y: from.y + (run.gun.lift || 0),
    z: z + from.x * Math.sin(h) + (from.z || 0) * Math.cos(h),
    dir: s.k.cold ? [0, 1, 0] : [Math.cos(yaw) * 0.9, 0.44, Math.sin(yaw) * 0.9],
    v: s.k.cold ? 34 : 90,
    t: 0,
    end: null,
  };
  s.left--;
  s.n++;
  s.wait = s.k.load;
  run.cover.flights.push(c);
  run.ev.push({ on: 'cover', c, q });
  if (!covers(run)) run.ev.push({ on: 'cover-out' });
  return true;
}
export function stepCover(run, dt) {
  const C = run.cover;
  C.short.wait -= dt;
  C.long.wait -= dt;
  // give it a couple of seconds, as a crew would, then take the closest first
  if (C.free && covers(run)) for (const q of [...run.threats].sort((a, b) => a.d - b.d)) if (q.t > 2.5) cover(run, q);
  for (const c of C.flights) fly(run, c, dt);
  C.flights = C.flights.filter(c => !c.end);
}
function fly(run, c, dt) {
  const { q, k } = c;
  c.t += dt;
  c.lit = !k.cold || c.t > 1;
  if (c.lit) {
    c.v = Math.min(k.speed, c.v + 260 * dt);
    if (!q.end && !c.past) {
      const t = Math.min(4, Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) / (c.v + 100)),
        to = [q.x + q.vx * t - c.x, Math.max(3, q.y + q.vy * t) - c.y, q.z + q.vz * t - c.z],
        n = Math.hypot(...to) || 1,
        turn = Math.min(1, k.turn * dt);
      c.dir = c.dir.map((v, i) => v + (to[i] / n - v) * turn);
      const m = Math.hypot(...c.dir);
      c.dir = c.dir.map(v => v / m);
    }
  }
  // how close it passes during this step, both of them moving
  const v = c.dir.map(d => d * c.v),
    r = [c.x - q.x, c.y - q.y, c.z - q.z],
    w = [v[0] - q.vx, v[1] - q.vy, v[2] - q.vz],
    s = Math.max(0, Math.min(dt, -(r[0] * w[0] + r[1] * w[1] + r[2] * w[2]) / (w[0] ** 2 + w[1] ** 2 + w[2] ** 2 || 1))),
    d = Math.hypot(r[0] + w[0] * s, r[1] + w[1] * s, r[2] + w[2] * s);
  c.x += v[0] * dt;
  c.y += v[1] * dt;
  c.z += v[2] * dt;
  if (!q.end && !c.past && d < 14) {
    if (Math.random() < (run.fit.includes('guides') ? (2 + k.sure) / 3 : k.sure)) return (c.end = 'hit'), down(run, q);
    c.past = true;
    run.ev.push({ on: 'cover-miss', c, q });
  }
  if (c.y < 0 || c.t > 14 || (c.past && (c.over = (c.over || 0) + dt) > 0.8) || (q.end && c.t > 1.5)) c.end = 'gone';
}
