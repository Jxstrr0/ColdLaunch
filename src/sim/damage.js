// What a hit does to your own ship. The hull is how much she can take. A hit also knocks something out for a while: a hatch,
// a gun or the radar. The crew repairs one thing at a time, by itself, and you can send them to another first. No drawing here.
//
// Shells from shore batter her but never finish her: with 1 hull left the captain breaks off and heads out. Only a missile
// that gets through can sink her. Then run.damage.lost counts the seconds until run.sunk.
//
//   run.damage = {
//     hits: [{ x, z, y, big, side, t }]   where she was hit, in metres from her middle: x ahead, z to starboard. For the picture
//     out: [{ kind, i, name, left, need }]   what is broken, in the order it will be repaired. kind: hatch, gun or radar
//     lean     how far she leans, in radians, to starboard if positive
//     pace     her speed, as a share of full speed
//     lost     null, or seconds since she was lost
//   }
import { inbound } from './defence.js';

const SHELL = { odds: 0.5, more: 0, fix: [14, 22] }, // odds: chance that it knocks something out. more: a second thing
  MISSILE = { odds: 1, more: 0.3, fix: [18, 30] },
  BAD = 0.34, // with less than this share of her hull left, she slows down
  SLOW = 0.7,
  MOST = 3, // broken at once. After that a hit only costs hull
  GOING = 12; // seconds from the last hit until it is over
const rnd = (a, b) => a + Math.random() * (b - a);

export function startDamage(run) {
  run.damage = { hits: [], out: [], lean: 0, pump: 0, pace: 1, lost: null };
  run.beaten = run.sunk = false; // beaten: one more shell would be too many, so she went home
}
export const isOut = (run, kind, i) => run.damage.out.some(o => o.kind === kind && (i === undefined || o.i === i));
export const radarOut = run => isOut(run, 'radar');
/** Send the repair crew to this one first. */
export function mend(run, o) {
  const { out } = run.damage;
  if (!out.includes(o)) return;
  out.splice(out.indexOf(o), 1);
  out.unshift(o);
  o.asked = true;
}

// Everything aboard that could be knocked out right now, and where it is.
function working(run) {
  const { kit, gun } = run,
    list = run.hatches.filter(h => h.state === 'ready').map(h => ({ kind: 'hatch', i: h.i, name: `Hatch ${h.i + 1}`, x: h.x, z: h.z }));
  gun.mounts.forEach((m, i) => m.out || list.push({ kind: 'gun', i, name: i ? 'Stern gun' : 'Bow gun', x: m.x, z: 0 }));
  if (kit.mast !== undefined && !radarOut(run)) list.push({ kind: 'radar', i: 0, name: 'Radar', x: kit.mast, z: 0 });
  return list;
}
function knockOut(run, at, [a, b]) {
  if (run.damage.out.length >= MOST) return;
  // whatever is nearest to the hit, more or less
  const o = working(run)
    .map(o => [Math.hypot(o.x - at.x, o.z - at.z) + Math.random() * (run.kit.long || 72) * 0.25, o])
    .sort((p, q) => p[0] - q[0])[0]?.[1];
  // never the last hatch she has: you can always shoot back
  if (!o || (o.kind === 'hatch' && run.hatches.filter(h => h.state === 'ready').length < 2)) return;
  o.left = o.need = rnd(a, b) * (run.fit.includes('parties') ? 0.5 : 1);
  if (o.kind === 'hatch') run.hatches[o.i].state = 'out';
  if (o.kind === 'gun') run.gun.mounts[o.i].out = true;
  run.damage.out.push(o);
  run.ev.push({ on: o.kind + '-out', o });
}
function fixed(run, o) {
  if (o.kind === 'hatch') run.hatches[o.i].state = 'ready';
  if (o.kind === 'gun') run.gun.mounts[o.i].out = false;
  run.ev.push({ on: 'fixed', o });
}

// n: hull lost. at: { x, z, y } where. big: a missile, not a shell. Returns true if she should break off and head home.
export function hit(run, n, at, big) {
  const D = run.damage,
    was = run.hull,
    K = big ? MISSILE : SHELL,
    side = Math.sign(at.z) || 1;
  if (D.lost !== null) return false;
  run.hull = Math.max(big ? 0 : Math.min(1, was), was - n);
  D.hits.push(Object.assign(at, { big, side, t: run.t })); // the same object as in the event, so the bang goes where the mark is
  D.pump += (side * n * 0.3) / run.kit.hull;
  if (run.hull <= 0) {
    D.lost = 0;
    D.side = Math.sign(D.pump) || side;
    for (const m of run.gun.mounts) m.out = true;
    run.ev.push({ on: 'lost' });
    return false;
  }
  if (was > 2 && run.hull <= 2) run.ev.push({ on: 'hull-low' });
  if (Math.random() < K.odds) knockOut(run, at, K.fix);
  if (Math.random() < K.more) knockOut(run, at, K.fix);
  return !big && (run.beaten = run.hull <= 1);
}

// The pumps win back most of a lean, but not all of it.
const settled = (hits, run) => hits.reduce((a, h) => a + h.side * (h.big ? 2 : 1), 0) * (0.09 / run.kit.hull),
  leanOf = pump => Math.max(-0.17, Math.min(0.17, pump));
/** How she looked at t, for a replay: only the marks she had by then, and nothing broken. */
export function asAt(run, t) {
  const hits = run.damage.hits.filter(h => h.t <= t);
  return { damage: { hits, out: [], lean: leanOf(settled(hits, run)), lost: null }, hull: hits.length < run.damage.hits.length ? run.kit.hull : run.hull };
}

export function stepDamage(run, dt) {
  const D = run.damage,
    ease = (v, to, k) => v + (to - v) * (1 - Math.exp(-k * dt));
  if (D.lost !== null) {
    D.lost += dt;
    D.pace = ease(D.pace, 0, 0.25);
    D.lean = ease(D.lean, D.side * 0.3, 0.12);
    if (D.lost > GOING && !run.sunk) (run.sunk = run.done = true), run.ev.push({ on: 'end' });
    return;
  }
  D.pump = ease(D.pump, settled(D.hits, run), 0.03);
  D.lean = ease(D.lean, leanOf(D.pump), 0.3);
  D.pace = ease(D.pace, run.hull / run.kit.hull < BAD ? SLOW : 1, 0.15);
  // A gun matters most while something is coming, unless you have sent them elsewhere.
  if (D.out.length > 1 && !D.out[0].asked && D.out[0].kind !== 'gun' && inbound(run)) {
    const g = D.out.findIndex(o => o.kind === 'gun');
    if (g > 0) D.out.unshift(...D.out.splice(g, 1));
  }
  const o = D.out[0];
  if (o && (o.left -= dt) <= 0) D.out.shift(), fixed(run, o);
}
