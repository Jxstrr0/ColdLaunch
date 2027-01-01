// What flies a missile when your thumb doesn't. Nothing here moves a missile: steer() only says where to point, and step() in
// flight.js does the flying, so every missile obeys the same physics as one flown by hand. Play rules only.
//
//   stage 1  by hand     hands off, it holds its height and drifts towards the target
//   stage 2  corrected   flies itself towards a point that is off to one side; your nudges move that point
//   stage 3  planned     follows the route you drew, then opens its eye near the destination and picks something
//   stage 4  pack        several share what they see: one climbs to look, the others stay low
//
// A plan is { way, points: [{ x, z, way }], dest: { x, z }, wake }. Stage 2 only uses way. Missiles fired with the same plan
// object fly as one pack.
import { part } from '../data/weapons.js';
import { spot, river, floorAt, jammed } from './land.js';
import { away, guess, lineTo, finish, loud } from './flight.js';

// The ways in. high is metres up, steep is how far down the target must be (radians) before it dives, near is metres.
export const WAYS = {
  low: { name: 'Skim', say: 'Low all the way. Hard to see, easy for guns', near: 330 },
  mid: { name: 'Level', say: 'Quick and simple. Seen from far off', high: 110, steep: 0.3 },
  top: { name: 'Over the top', say: 'Climbs, then drops on the roof', high: 330, steep: 0.95 },
};
const MOUTH = 350; // metres along x: just off the coast
const HANDS_OFF = { x: 0, y: 0, held: false };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  bearing = (f, x, z) => Math.atan2(z - f.z, x - f.x),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Where a site is said to be. off is how many metres wrong the report is, and a site that moves has moved on since.
export function report(m, dice = Math.random) {
  const a = dice() * 6.283,
    r = (m.off || 0) * (0.5 + dice() * 0.5);
  return { x: m.L + Math.cos(a) * r, z: spot(m)[2] + Math.sin(a) * r };
}
// On a drawn route and hasn't picked anything out yet, so all it knows is the place you gave it.
export const searching = f => f.stage > 2 && !f.mark;
export const PACE = 140; // roughly how fast a long shot goes, metres a second
// A plan for a shot at m. Say where it is fired from and a long shot gets a sensible first draft: ahead of a ship under way,
// and in through the mouth of the inlet for anything ashore, because behind the hills it would see nothing until too late.
// Say what else is known to be there and it keeps its eye shut until it is past anything that lies on the way.
export function planFor(m, way = 'low', from, others = []) {
  const plan = { way, points: [], dest: { ...(m.report || { x: m.L, z: spot(m)[2] }) }, wake: 1300 },
    d = plan.dest;
  if (!from) return plan;
  if (m.kind === 'ship') {
    const ahead = (gap(from, d) / PACE) * (m.way || 0);
    d.x += Math.cos(m.heading) * ahead;
    d.z += Math.sin(m.heading) * ahead;
  } else if (from.x < MOUTH - 2000) plan.points.push({ x: MOUTH, z: river(m, MOUTH) });
  const last = plan.points.at(-1) || from,
    L = gap(last, d);
  for (const o of others) {
    if (o === m) continue;
    const p = o.report || { x: o.L, z: spot(o)[2] },
      short = ((p.x - d.x) * (last.x - d.x) + (p.z - d.z) * (last.z - d.z)) / L, // how far before the destination it lies
      aside = Math.abs((p.x - d.x) * (last.z - d.z) - (p.z - d.z) * (last.x - d.x)) / L;
    if (short > 300 && aside < 500) plan.wake = clamp(Math.floor((short - 100) / 100) * 100, 500, plan.wake);
  }
  return plan;
}

// Called once, as a missile leaves the ship.
export function brief(f, plan) {
  f.plan = plan || planFor(f.m, f.m.armour ? 'top' : 'low'); // concrete only gives way from above
  f.leg = 0;
  f.sent = f.m; // what you fired it at. It may pick something else when it gets there
  if (f.stage === 2) {
    // An autopilot is always a bit off to one side. Seeing that and correcting it is your job.
    const side = Math.random() < 0.5 ? -1 : 1,
      miss = (45 + Math.random() * 65) * (part('eye', f.b.eye).clear ? 0.75 : 1);
    f.off = [(Math.random() - 0.5) * 40, side * miss];
    f.lift = 0;
  }
  if (f.stage === 4) {
    const P = (f.plan.pack ||= { all: [], look: null, pick: null, known: null, seen: new Map() });
    f.pack = P;
    P.all.push(f);
    f.lane = [0, -1, 1, -2, 2, -3, 3][P.all.length - 1] * 70 || 0;
  }
}

// ---- Shared pieces ----
// The highest ground just in front of it, so it doesn't fly into a hill.
function ahead(f) {
  let g = 0;
  const s = 32 * Math.max(1, f.v / 95);
  for (let i = 0; i < 8; i++) g = Math.max(g, floorAt(f.m, f.x + Math.cos(f.yaw) * i * s, f.z + Math.sin(f.yaw) * i * s));
  return g;
}
function height(f, way) {
  const low = ahead(f) + (f.is.gadget === 'hug' ? 13 : 36);
  return Math.max(part('motor', f.b.motor).floor || 0, way === 'low' ? low : Math.max(low + 18, WAYS[way].high)) + (f.lift || 0);
}
// Fast fins let it weave when something is close behind.
const weave = f =>
  part('fins', f.b.fins).turn > 1.5 && f.inc.some(i => !i.fooled && Math.hypot(i.x - f.x, i.y - f.y, i.z - f.z) < 260)
    ? 0.9 * Math.sign(Math.sin(f.t * 2.2))
    : 0;
function goTo(f, x, z, y, way) {
  const d = Math.hypot(x - f.x, z - f.z),
    down = Math.atan2(f.y - y, d),
    W = WAYS[way];
  if (way === 'low' ? d < W.near * Math.max(1, f.v / 140) : d < 1600 && down > W.steep * (f.v > 220 ? 0.8 : 1)) f.dive = true;
  return { bear: bearing(f, x, z) + (f.dive ? 0 : weave(f)), high: height(f, way), aim: f.dive ? [x, y, z] : null, ease: f.ease };
}
const goAt = (f, m) => {
  const [x, , z] = spot(m);
  return goTo(f, x, z, 7, f.plan.way);
};
// Can this missile's eye see that site? Hills hide things from an eye as well as from a radar.
export function sees(f, m, range = part('eye', f.b.eye).see, wide = part('eye', f.b.eye).wide || 0.75) {
  const [x, , z] = spot(m);
  if (part('eye', f.b.eye).hears) return loud(m) && Math.hypot(x - f.x, z - f.z) < range * (m.jams ? 2 : 1); // through anything, from any side
  if (Math.hypot(x - f.x, z - f.z) > range || Math.abs(wrap(bearing(f, x, z) - f.yaw)) > wide) return false;
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    if (floorAt(f.m, f.x + (x - f.x) * t, f.z + (z - f.z) * t) > f.y + (12 - f.y) * t + 2) return false;
  }
  return true;
}
// Which of the things it can see does this eye believe in? Cameras take whatever is nearest the place you gave them, a heat
// eye takes the warmest, an ear the loudest (a fake shouts louder than the real thing), and a picture matcher is never fooled. One that asks the ship what things are (the Western Talker)
// goes by what the ship calls them, right or wrong: m.tag.says.
export function choose(f, seen, dest) {
  const eye = f.is.eye,
    told = m => part('brain', f.b.brain).asks && m.tag?.says,
    far = m => gap({ x: m.L, z: spot(m)[2] }, dest),
    warm = m => m.hot ?? (m.dummy ? 0.6 : 1),
    score = m => (eye === 'heat' ? warm(m) * 1000 - far(m) * 0.15 : eye === 'ear' && m.dummy ? 1000 - far(m) : -far(m)) + (told(m) === 'hostile' ? 1e5 : 0);
  return seen.filter(m => (told(m) ? told(m) !== 'friendly' : eye !== 'match' || !m.dummy)).reduce((a, m) => (!a || score(m) > score(a) ? m : a), null);
}
function lock(f, m, run) {
  f.mark = f.m = m; // from here on this is what it was fired at
  f.near = undefined; // and how close it has come starts again
  run.ev.push({ on: 'locked', f, target: m });
}
const live = run => run.sites.filter(m => !m.dead);

// ---- Stage 2 ----
function corrected(f, run, dt, inp) {
  if (inp?.held && !f.cut) {
    const T = lineTo(f),
      c = Math.cos(T.bear),
      s = Math.sin(T.bear),
      g = 62 * dt,
      along = f.dive ? inp.y : 0;
    f.off[0] += (c * along - s * inp.x) * g;
    f.off[1] += (s * along + c * inp.x) * g;
    if (!f.dive) f.lift = clamp(f.lift + inp.y * 70 * dt, -60, 160);
  }
  if (/heat|match|ear/.test(f.is.eye) && !f.mark) {
    const m = choose(f, live(run).filter(m => sees(f, m)), { x: f.m.L, z: spot(f.m)[2] });
    if (m) lock(f, m, run);
  }
  if (f.mark) return goAt(f, f.mark);
  const [x, y, z] = spot(f.m);
  return goTo(f, x + f.off[0], z + f.off[1], y + 3, f.plan.way);
}

// ---- Stage 3 ----
function planned(f, run, dt) {
  const P = f.plan,
    lane = (x, z) => [x - Math.sin(bearing(f, x, z)) * (f.lane || 0), z + Math.cos(bearing(f, x, z)) * (f.lane || 0)];
  if (f.mark && f.mark.dead && !f.dive) f.mark = null; // someone else got it: look for another
  if (f.mark) return goAt(f, f.mark);
  // Inside their jamming it wanders off its heading, further the longer it is in there, and most eyes see nothing. So come in
  // from where the jamming is thin, or carry a clean link. Something it has already picked out, it keeps.
  const noise = f.is.gadget !== 'link' && f.is.eye !== 'ear' && jammed(f.m, f.x, f.z);
  if (noise && !f.dive) {
    f.side ||= Math.random() < 0.5 ? -1 : 1;
    f.lost = Math.min(0.9, (f.lost || 0) + 0.06 * dt);
    f.strayed ||= f.lost > 0.1;
    if (/heat|match/.test(f.is.eye) && gap(f, P.dest) < P.wake) {
      const m = choose(f, live(run).filter(m => sees(f, m)), P.dest);
      if (m) return lock(f, m, run), goAt(f, m);
    }
    const [x, z] = P.points[f.leg] ? [P.points[f.leg].x, P.points[f.leg].z] : [P.dest.x, P.dest.z];
    if (P.points[f.leg] && gap(f, { x, z }) < 60 + f.v * 0.8) f.leg++;
    if (gap(f, P.dest) < 300) f.past = true;
    if (f.past && gap(f, P.dest) > 600) finish(f, 'empty');
    return { bear: f.past ? f.yaw : bearing(f, x, z) + f.side * f.lost, high: height(f, P.way), ease: f.ease };
  }
  f.lost = 0; // out of the jamming, it finds its way again
  const p = P.points[f.leg];
  if (p) {
    const [x, z] = lane(p.x, p.z),
      way = p.way || P.way;
    if (gap(f, { x, z }) < 60 + f.v * 0.8) f.leg++;
    return { bear: bearing(f, x, z) + weave(f), high: height(f, way), ease: f.ease };
  }
  const d = gap(f, P.dest);
  f.awake ||= d < P.wake;
  if (f.awake) {
    const m = choose(f, live(run).filter(m => sees(f, m)), P.dest);
    if (m) return lock(f, m, run), goAt(f, m);
  }
  if (d < 90) f.past = true;
  if (f.past && d > 600) finish(f, 'empty'); // flew over the place and found nothing
  const [x, z] = d > 700 ? lane(P.dest.x, P.dest.z) : [P.dest.x, P.dest.z];
  return { bear: f.past ? f.yaw : bearing(f, x, z) + weave(f), high: height(f, P.way), ease: f.ease };
}

// ---- Stage 4 ----
// Seconds a lookout must watch something before it is sure what it is.
const SURE = { old: 9, sharp: 6, zoom: 6, heat: 5, ear: 4, match: 3 };
function think(P, run, dt) {
  const up = P.all.filter(f => !f.end);
  if (!up.length) return;
  const togo = f => gap(f, f.plan.dest),
    last = Math.max(...up.map(togo));
  for (const f of up) f.ease = togo(f) < last - 90 ? 0.62 : 1; // the front ones wait, so they arrive together
  if (P.known?.dead) P.known = P.pick = null;
  if (P.known || Math.min(...up.map(togo)) > 3600) return;
  if (!P.look || P.look.end) run.ev.push({ on: 'lookout', f: (P.look = up[0]) });
  for (const m of live(run)) if (P.look.y > 150 && sees(P.look, m, 3400, 1.2)) P.seen.set(m, Math.min(1, (P.seen.get(m) || 0) + dt / SURE[P.look.is.eye]));
  if (P.seen.size && !P.asked) (P.asked = true), run.ev.push({ on: 'ask', f: P.look, pack: P });
  // You may overrule it with tell(). Left alone, it goes for the one it is sure of that lies nearest the place you gave it.
  // Sure is not the same as right: only a picture matcher can always tell a dummy.
  const sure = [...P.seen].filter(([m, k]) => k >= 1 && !m.dead).map(([m]) => m),
    told = P.pick && !P.pick.dead && P.pick;
  // give the others a moment to come clear too, so there is something to choose between
  if (sure.length) P.wait = (P.wait ?? 1.5) - dt;
  const pick = told || (P.wait <= 0 && sure.length && choose(P.look, sure, P.look.plan.dest));
  if (!pick) return;
  P.known = pick;
  run.ev.push({ on: 'agreed', pack: P, target: pick });
  for (const f of up) f.mark = f.m = pick;
}
export const tell = (pack, site) => {
  pack.pick = site;
  pack.known = null;
};

// Once a frame, before the missiles fly.
export function thinkAll(run, dt) {
  for (const P of new Set(run.flights.map(f => f.pack))) if (P) think(P, run, dt);
}
// What step() should be given for this missile. inp is your thumb if you are watching it, otherwise null.
export function steer(f, run, dt, inp) {
  if (f.stage === 1 || f.taken) return inp || HANDS_OFF;
  f.cmd = f.stage === 2 ? corrected(f, run, dt, inp) : planned(f, run, dt);
  if (f.pack && !f.pack.known && f.pack.look === f && !f.dive) f.cmd.high = Math.max(f.cmd.high, 300);
  return { ...HANDS_OFF, cmd: f.cmd };
}
// Take over a stage 2 missile and fly it by hand, or give it back.
export function take(f, on) {
  if (f.stage !== 2 || f.end) return;
  f.taken = on;
  f.dive = false;
  f.hold = f.y;
  if (!on) f.off = guess(f).filter((_, i) => i !== 1).map((v, i) => v - spot(f.m)[i * 2]);
}
// What an ending really was, for the debrief.
export function settle(f) {
  const T = away(f, f.m);
  if (f.end === 'hit' && f.m.dummy) f.end = 'fooled';
  else if (f.end === 'ground' && f.cut && f.stage < 3) f.end = 'jammed';
  else if (f.end === 'ground' && f.cmd && T.flat < 220) f.end = f.m.dummy ? 'fooled' : 'wide';
  else if (f.end === 'missed' && f.stage > 2 && !f.mark) f.end = 'empty';
  if (f.strayed && !f.mark && /empty|wide|ground/.test(f.end)) f.end = 'jammed';
}
