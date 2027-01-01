// Remembers a whole patrol, so any missile's end can be watched again: where each one was, how each launch went, and when
// each target was hit. No drawing here. show.js writes it down as it happens, and reel.js plays it back.
import { spot } from './sim/land.js';
import { LAUNCH } from './sim/mission.js';
import { part } from './data/weapons.js';

const tapes = new WeakMap(); // a mission -> its tape
export const tapeOf = run => tapes.get(run);
export function start(run) {
  tapes.set(run, {
    own: [], // the ship: [t, x, z, heading]
    movers: new Map(run.sites.filter(m => m.kind === 'ship' || m.moves).map(m => [m, []])), // [t, L, z, heading, way, slid]
    flights: new Map(), // a missile -> { rows: [t, x, y, z, yaw, pitch, roll, v, fire, hp, seen], notes: what happened to it, launch }
    hits: [], // { t, f, m, dead, hp }: every missile's end, and how it left what it was sent at
    hp: new Map(run.sites.map(m => [m, m.hp])), // as they were at the start
  });
}
const due = (rows, t, gap) => !rows.length || t - rows.at(-1)[0] >= gap;
/** Once a frame: where the ships are. */
export function sea(run) {
  const tape = tapes.get(run),
    { ship: s, t } = run;
  if (!tape) return;
  if (due(tape.own, t, 0.5)) tape.own.push([t, s.x, s.z, s.heading]);
  for (const [m, rows] of tape.movers) if (due(rows, t, 1)) rows.push([t, m.L, m.z, m.heading || 0, m.way || 0, m.slid || 0]);
}
/** A missile has left its launch behind. l: the launch. */
export function leave(run, f, l) {
  const { h, b = h.b, from, bear } = l;
  tapes.get(run)?.flights.set(f, { rows: [], notes: [], launch: from && { t: run.t - LAUNCH.clear, hatch: h.i, b: { ...b }, from, bear } });
}
/** Once a frame for each missile in the air. fire: how hard its engine burns. */
export function air(run, f, roll, fire) {
  const log = tapes.get(run)?.flights.get(f);
  if (!log) return;
  for (const e of f.ev) if (/sam|kick|decoy|pop/.test(e)) log.notes.push({ t: run.t, e, at: e === 'pop' ? [...f.popAt] : null });
  // closely while it matters, and now and then on the long way there
  const [x, , z] = spot(f.m),
    busy = f.t < 5 || f.guns || f.inc.length || f.dive || Math.hypot(x - f.x, z - f.z) < 1500;
  if (busy || due(log.rows, run.t, 0.35)) if (due(log.rows, run.t, 0.07)) log.rows.push(row(run.t, f, roll, fire));
}
function row(t, f, roll, fire) {
  const r = [t, f.x, f.y, f.z, f.yaw, f.pitch, roll, f.v, fire, f.hp, f.seen ? 1 : 0];
  if (f.guns) r.guns = f.guns;
  if (f.inc.length) r.inc = f.inc.map(q => ({ q, x: q.x, y: q.y, z: q.z, dx: q.dx, dy: q.dy, dz: q.dz, t: q.t }));
  return r;
}
/** It is over, one way or another. */
export function end(run, f) {
  const tape = tapes.get(run),
    log = tape?.flights.get(f);
  if (!log) return;
  // the last place it was, exactly, and never two at the same moment
  while (log.rows.length && log.rows.at(-1)[0] >= run.t - 0.01) log.rows.pop();
  log.rows.push(row(run.t, f, log.rows.at(-1)?.[6] || 0, 0));
  log.end = run.t;
  tape.hits.push({ t: run.t, f, m: f.m, dead: !!f.m.dead, hp: f.m.hp });
}

// Which row comes at or before t.
function find(rows, t) {
  let a = 0,
    b = rows.length - 1;
  while (a < b) {
    const c = (a + b + 1) >> 1;
    rows[c][0] <= t ? (a = c) : (b = c - 1);
  }
  return a;
}
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** The row for any moment, worked out between the two nearest. smooth: how many columns after the time follow a curve, not
 *  straight lines, or slow motion would show every corner. angles: which columns are angles. */
export function at(rows, t, smooth = 0, angles = []) {
  const i = find(rows, t),
    a = rows[i],
    b = rows[i + 1];
  if (!b || t <= a[0]) return a;
  const d = b[0] - a[0],
    k = (t - a[0]) / d,
    p = rows[i - 1] || a,
    n = rows[i + 2] || b;
  return a.map((v, c) => {
    if (!c) return t;
    if (angles.includes(c)) return turn(v, b[c], k);
    if (c > smooth) return v + (b[c] - v) * k;
    const into = ((b[c] - p[c]) / (b[0] - p[0])) * d,
      out = ((n[c] - v) / (n[0] - a[0])) * d,
      q = k * k,
      w = q * k;
    return (2 * w - 3 * q + 1) * v + (w - 2 * q + k) * into + (3 * q - 2 * w) * b[c] + (w - q) * out;
  });
}
export const flightAt = (log, t) => {
  const i = find(log.rows, t),
    now = log.rows[i];
  // now and next: the two rows it lies between, which also say who was shooting
  return Object.assign([...at(log.rows, t, 3, [4, 5, 6])], { guns: now.guns, inc: now.inc, now, next: log.rows[i + 1] });
};
export const shipAt = (tape, t) => {
  const [, x, z, heading] = at(tape.own, t, 2, [3]);
  return { x, z, heading };
};
export const moverAt = (rows, t) => at(rows, t, 2, [3]);
/** How a target stood at t: what it had left, and how long it had been finished, or null. */
export function stood(tape, m, t) {
  let hp = tape.hp.get(m) ?? 1,
    dead = null;
  for (const h of tape.hits) if (h.m === m && h.t <= t) ((hp = h.hp), h.dead && (dead ??= t - h.t));
  return { hp, dead };
}

const HIT = /hit|hurt|fooled/;
/** Can this one be watched again? */
export const kept = (run, f) => !!tapes.get(run)?.flights.get(f)?.end;
/** How far it came, as it flew. */
export const flown = f => f.path.reduce((d, p, i, all) => (i ? d + Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) : 62), 0);
/** What makes a hit worth watching: what it sank, how far it came and what it got past. */
export function worth(f) {
  const { m } = f;
  return (
    (m.dead && f.end !== 'hurt' ? 3 : 0) +
    (m.must ? 2 : 0) +
    (m.kind === 'ship' ? 2 : 0) +
    (f.end === 'fooled' ? -3 : 0) +
    Math.min(3, flown(f) / 8000) +
    Math.min(3, f.fired) +
    (f.hp < 1 ? 1 : 0) +
    (part('frame', f.b.frame).sly ? 1 : 0)
  );
}
/** The best hit of the patrol, or undefined when nothing got there. Of two as good, the later one. */
export const best = run =>
  run.shots.filter(f => HIT.test(f.end) && !f.m.friendly && kept(run, f)).reduce((a, f) => (a && worth(a) > worth(f) ? a : f), undefined);
