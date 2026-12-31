// One mission from leaving to coming home: the captain's route, the hatches, the shells from shore, and every missile in
// the air. No drawing here, so a computer can play it too (tools/patrol.mjs).
import { SHIPS } from '../data/ships.js';
import { makePlace, spot } from './land.js';
import { launch, reach, step } from './flight.js';
import { part } from '../data/weapons.js';
import { brief, report, settle, steer, thinkAll } from './guidance.js';
import { startDefence, stepDefence, inbound } from './defence.js';

// Things that happen, in the order a mission meets them. Each lands in run.ev as { on, ... } for the radio, the sound and
// the screen to pick up. target is a site, f a missile in flight, n a number.
export const EVENTS = [
  'start', // { }
  'leg', // { n } the ship starts leg n of its route (1 is the first)
  'inrange', // { target } something in a hatch can now reach it
  'launch', // { hatch, target } a hatch starts to open
  'flying', // { f } a missile is clear of the ship and on its way
  'seen', // { f } radar has noticed a missile
  'sam', // { f, target } a site sends one up at it
  'guns', // { f, target } a site's guns open up on it
  'locked', // { f, target } a missile has picked what it is going for
  'lookout', // { f } one of a pack climbs to look
  'ask', // { f, pack } a pack can see something: pack.seen lists what, and tell(pack, site) points at one
  'agreed', // { pack, target } a pack has made up its mind
  'target-hit', // { f, target }
  'hurt', // { f, target } hit, but it takes more than that
  'miss', // { f, target } any other end: see f.end
  'splash', // { target } a shell from shore lands near the ship
  'shiphit', // { target }
  'incoming', // { q, target } something is flying at the ship (q), sent by target
  'stopped', // { q } the autocannon got it
  'struck', // { q, n } it got through and cost n of the hull
  'drone', // { q } a practice drone is up, and drone-down when it is shot
  'gun-hit', // { q } a shell has hit it, but it is still coming; also gun-hot and gun-empty
  'cover', // { c, q } the crew launches an air defence missile (c) at q
  'cover-miss', // { c, q } it went past
  'cover-out', // { } the last one is gone
  'hull-low', // { }
  'last-missile', // { } the last hatch is empty
  'turn-home', // { }
  'end', // { }
];
// The launch, in seconds: hatch opens, missile is thrown out, tips over, lights, and is clear.
export const LAUNCH = { pop: 0.75, light: 2.15, clear: 3.15 };
const GAP = 1.6, // seconds between two hatches
  SHELLS = 7, // seconds between shells
  FAR = 3100, // past this, shells can't reach the ship
  HOME = 7; // seconds from "turning for home" to the debrief

// load: one build per hatch.
// fit: ids of what the ship has been fitted with, from FITS in data/guns.js.
export function startRun(mission, load, { fit = [] } = {}) {
  const kit = mission.kit || SHIPS[mission.ship],
    sites = makePlace(mission.targets.map(t => ({ ...t, hp: t.tough || 1 }))),
    [a, b] = mission.route;
  for (const m of sites) m.report = report(m);
  const run = {
    mission,
    kit,
    fit,
    sites,
    t: 0,
    ship: { x: a[0], z: a[1], heading: Math.atan2(b[1] - a[1], b[0] - a[0]) },
    leg: 1,
    hull: kit.hull,
    hatches: kit.hatches.map((h, i) => ({ ...h, i, b: { ...load[i] }, state: 'ready' })), // ready, opening or empty
    launches: [],
    flights: [],
    shots: [], // every missile fired, in order, for the debrief
    shell: SHELLS,
    routes: [], // every route you drew, for the campaign to remember
    near: new Set(),
    home: null,
    done: false,
    ev: [{ on: 'start' }],
  };
  startDefence(run);
  return run;
}
// Straight-line metres from the ship to a site.
export const range = (run, m) => Math.hypot(m.L - run.ship.x, spot(m)[2] - run.ship.z);
export const ready = run => run.hatches.filter(h => h.state === 'ready');
// How likely the next shell is to hit, from the live site that has the best shot.
export const danger = run =>
  Math.max(0, ...run.sites.map(m => (m.dead ? 0 : (m.shells || 0) * Math.max(0, Math.min(1, (FAR - range(run, m)) / 1000)))));

// Fire hatch i at a site. plan says how to get there (see guidance.js), and missiles that share a plan can work together. If another hatch is still at it, this one waits its turn.
export function fire(run, i, m, plan) {
  const h = run.hatches[i];
  if (h.state !== 'ready' || run.home !== null || run.done || m.dead) return false;
  h.state = 'opening';
  const last = run.launches.at(-1);
  run.launches.push({ h, m, plan, t: Math.min(0, last ? last.t - GAP : 0), from: null });
  return true;
}
export function turnHome(run) {
  if (run.home !== null) return;
  run.home = 0;
  run.ev.push({ on: 'turn-home' });
}

// Move everything on by dt. watched is the missile under the player's thumb, inp what the thumb is doing.
export function stepRun(run, dt, watched, inp) {
  if (run.done) return;
  run.t += dt;
  for (const m of run.sites) if (m.moves && !m.dead) m.slid = (m.slid || 0) + (m.moves === true ? 7 : m.moves) * dt;
  sail(run, dt);
  shore(run, dt);
  for (const l of run.launches) {
    const was = l.t;
    l.t += dt;
    if (was <= 0 && l.t > 0) run.ev.push({ on: 'launch', hatch: l.h.i, target: l.m });
    if (!l.from && l.t >= LAUNCH.pop) {
      const { x, z, heading: a } = run.ship;
      l.from = { x: x + l.h.x * Math.cos(a) - l.h.z * Math.sin(a), z: z + l.h.x * Math.sin(a) + l.h.z * Math.cos(a) };
      l.bear = Math.atan2(spot(l.m)[2] - l.from.z, l.m.L - l.from.x);
      l.h.state = 'empty';
      if (!ready(run).length && run.launches.every(q => q.from)) run.ev.push({ on: 'last-missile' });
    }
    if (l.t >= LAUNCH.clear) {
      const f = launch(l.m, l.h.b, { x: l.from.x + 62 * Math.cos(l.bear), z: l.from.z + 62 * Math.sin(l.bear), yaw: l.bear });
      f.n = run.shots.push(f);
      f.hatch = l.h.i;
      f.air = run.flights;
      brief(f, l.plan);
      if (l.plan && f.stage > 2 && !run.routes.includes(l.plan)) run.routes.push(l.plan);
      run.flights.push(f);
      run.ev.push({ on: 'flying', f });
    }
  }
  run.launches = run.launches.filter(l => l.t < LAUNCH.clear);
  thinkAll(run, dt);
  for (const f of run.flights) fly(run, f, dt, steer(f, run, dt, f === watched ? inp : null));
  for (let i = run.flights.length; i--; ) if (run.flights[i].end) run.flights.splice(i, 1); // same list: every missile holds on to it
  const lost = stepDefence(run, dt);
  if (lost) hurt(run, lost);
  wrapUp(run, dt);
}

// The captain keeps to the route: aim a little ahead along it and turn gently.
function sail(run, dt) {
  const s = run.ship,
    R = run.mission.route,
    to = R[run.leg];
  let aim = s.heading;
  if (run.home !== null) aim = Math.PI; // straight out to sea
  else if (to) {
    aim = Math.atan2(to[1] - s.z, to[0] - s.x);
    if (Math.hypot(to[0] - s.x, to[1] - s.z) < 150) {
      run.leg++;
      if (R[run.leg]) run.ev.push({ on: 'leg', n: run.leg });
      else turnHome(run);
    }
  }
  const off = Math.atan2(Math.sin(aim - s.heading), Math.cos(aim - s.heading));
  s.heading += Math.max(-0.07 * dt, Math.min(0.07 * dt, off));
  s.x += Math.cos(s.heading) * run.kit.speed * dt;
  s.z += Math.sin(s.heading) * run.kit.speed * dt;
}

// Shells from the coast, and word of what is in reach.
function shore(run, dt) {
  for (const m of run.sites) {
    if (m.dead || run.near.has(m)) continue;
    if (ready(run).some(h => reach(h.b) > range(run, m))) run.near.add(m), run.ev.push({ on: 'inrange', target: m });
  }
  if ((run.shell -= dt) > 0) return;
  run.shell = SHELLS;
  const p = danger(run);
  if (!p || run.home !== null) return;
  const target = run.sites.filter(m => !m.dead).sort((a, b) => range(run, a) - range(run, b))[0];
  if (Math.random() >= p) return run.ev.push({ on: 'splash', target });
  run.ev.push({ on: 'shiphit', target });
  hurt(run, 1);
}
function hurt(run, n) {
  const was = run.hull;
  run.hull -= n;
  if (was > 2 && run.hull <= 2) run.ev.push({ on: 'hull-low' });
  if (run.hull <= 0) turnHome(run);
}

function fly(run, f, dt, inp) {
  const guns = f.guns;
  if (!f.end) step(f, dt, inp.x, inp.y, inp.held, inp.cmd);
  if (f.lock > 0.5 && !f.wasSeen) (f.wasSeen = true), run.ev.push({ on: 'seen', f });
  if (f.ev.includes('sam')) run.ev.push({ on: 'sam', f });
  if (f.guns && !guns) run.ev.push({ on: 'guns', f, target: f.guns });
  if (!f.end) return;
  settle(f);
  if (f.end === 'fooled') f.m.dead = true;
  if (f.end === 'hit' && !f.m.dead) {
    f.m.hp -= part('head', f.b.head).punch;
    if (f.m.hp > 0) f.end = 'hurt';
    else f.m.dead = true;
  }
  if (f.end === 'hurt') return run.ev.push({ on: 'hurt', f, target: f.m });
  run.ev.push({ on: f.end === 'hit' ? 'target-hit' : 'miss', f, target: f.m });
}

// Time to go home? When nothing is left to fire or to fire at, once the last missile is down.
function wrapUp(run, dt) {
  if (run.flights.length || run.launches.length || inbound(run)) return;
  if (run.home === null && (!ready(run).length || run.sites.every(m => m.dead || m.dummy))) turnHome(run);
  if (run.home === null || (run.home += dt) < HOME) return;
  run.done = true;
  run.ev.push({ on: 'end' });
}

// What the debrief and the campaign get.
export function result(run) {
  const must = run.sites.filter(m => m.must),
    left = ready(run);
  return {
    id: run.mission.id,
    won: must.every(m => m.dead) && run.hull > 0,
    hit: run.sites.filter(m => m.dead && !m.dummy).map(m => m.id),
    missed: run.sites.filter(m => !m.dead && !m.dummy).map(m => m.id),
    hull: Math.max(0, run.hull),
    fired: run.shots.length,
    routes: run.routes.map(({ way, points, dest }) => ({ way, points, dest })),
    stopped: run.stopped,
    struck: run.struck,
    left: { long: left.filter(h => h.long).length, short: left.filter(h => !h.long).length },
  };
}
