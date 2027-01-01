// How a missile flies and what the shore does about it. No drawing here. Every number is invented for play.
import { PARTS, basic, is, part, power, sideOf, stageOf, LINK } from '../data/weapons.js';
import { spot, floorAt, watcher, gunners, jammed } from './land.js';
import { touches } from './ships.js';
// How far a build flies, flat and level, before it is too slow to hold itself up.
const reaches = {}; // worked out once per build, because the ship asks all the time
export function reach(b) {
  const key = Object.keys(PARTS).map(s => b[s]).join();
  return (reaches[key] ??= farthest(b));
}
function farthest(b) {
  const d = part('fins', b.fins).drag,
    { mass: m, push, burn } = power(b);
  let v = 60,
    x = 0,
    t = 0;
  while (v > 46 && t < 1200) {
    v += ((t < burn ? push / m : 0) - 0.00108 * d * v * v) * 0.1;
    x += v * 0.1;
    t += 0.1;
  }
  return x;
}
// A missile just clear of the ship at x, z, already turned towards its target m.
export function launch(m, build, { x, z, yaw = Math.atan2(spot(m)[2] - z, m.L - x) }) {
  return {
    m,
    b: { ...basic(sideOf(build)), ...build },
    is: { eye: is('eye', build.eye), gadget: is('gadget', build.gadget) }, // what its rules are, whichever side made it
    x,
    y: 30,
    z,
    from: { x, z },
    stage: stageOf(build),
    v: 42,
    yaw,
    pitch: 0.15,
    t: 0,
    fuel: power(build).burn,
    hold: 32,
    held: false,
    dive: false,
    lock: 0,
    ph: Math.random() * 6,
    hp: 1,
    inc: [],
    fired: 0,
    wait: 0,
    uses: part('gadget', build.gadget).uses || 0,
    kick: 0,
    bait: null,
    end: null,
    seen: false,
    mute: 0, // seconds left that no radar can hold it
    guns: null,
    path: [],
    ev: [],
    peak: 0,
  };
}
const JINK = 0.3; // how much of their gunfire still finds a missile that throws itself about
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function use(f) {
  if (!f.uses || f.end) return;
  f.uses--;
  if (f.is.gadget === 'kick') {
    f.kick = 2.4;
    f.ev.push('kick');
  }
  if (f.is.gadget === 'noise') {
    f.mute = 7;
    f.lock = 0;
    f.inc.forEach(i => (i.fooled = { x: f.x, y: f.y - 12, z: f.z }));
    f.ev.push('noise');
  }
  if (f.is.gadget === 'decoy') {
    f.lock = 0;
    f.bait = { x: f.x, y: f.y, z: f.z, t: 3 };
    f.inc.forEach(i => (i.fooled = { x: f.x, y: f.y - 12, z: f.z }));
    f.ev.push('decoy');
  }
}
// Does this site give itself away by transmitting? A fake radar ashore does too: that is what it is for.
export const loud = m => m.loud ?? !!(m.radar || m.jams || (m.dummy && m.kind === 'radar'));
// Does it know just where its target is? A clear camera does, and an ear does if the target transmits.
export const knows = f => part('eye', f.b.eye).clear || (!!part('eye', f.b.eye).hears && loud(f.m));
// Where the missile thinks the target is. The old camera is well off until it gets close.
export function guess(f) {
  const [x, y, z] = spot(f.m);
  if (knows(f)) return [x, y, z];
  const d = Math.hypot(x - f.x, z - f.z),
    e = Math.max(0, Math.min(1, (d - 180) / 900)) * (part('eye', f.b.eye).err ?? 95);
  return [
    x + e * Math.sin(f.t * 0.5 + f.ph),
    y + e * 0.12 * (1 + Math.sin(f.t * 0.8 + f.ph)),
    z + e * Math.cos(f.t * 0.37 + f.ph * 2),
  ];
}
// Can your picture and your hands reach this missile? Jamming and distance both cut the link.
export const linked = f =>
  Math.hypot(f.x - f.from.x, f.z - f.from.z) < LINK && (f.is.gadget === 'link' || !jammed(f.m, f.x, f.z));
// How far, how steep and which way from the missile to a site. lineTo is the one it was fired at.
export const lineTo = f => away(f, f.m);
export function away(f, m) {
  const [tx, ty, tz] = spot(m),
    h = Math.hypot(tx - f.x, tz - f.z);
  return {
    d: Math.hypot(h, f.y - ty),
    flat: h,
    down: Math.atan2(f.y - ty, h),
    bear: Math.atan2(tz - f.z, tx - f.x),
  };
}
// One small step. sx, sy are the finger: -1..1, right and up. Missiles that steer themselves pass cmd
// instead: { bear, high } to go somewhere, plus aim: [x, y, z] to dive on a point. See sim/guidance.js.
export function step(f, dt, sx, sy, held, cmd) {
  if (f.end) return;
  const m = f.m,
    fin = part('fins', f.b.fins),
    G = floorAt(m, f.x, f.z),
    T = lineTo(f);
  f.t += dt;
  const [gx, gy, gz] = guess(f),
    old = !knows(f),
    drift = old ? (part('eye', f.b.eye).drift ?? 0.07) * Math.sin(f.t * 0.9 + f.ph) : 0;
  f.cut = !linked(f);
  if (f.cut && !cmd) f.dive = f.dived; // the dive button needs the link too
  f.dived = f.dive;
  let wp,
    wy = Math.atan2(gz - f.z, gx - f.x) + drift;
  if (cmd) {
    wy = cmd.bear;
    wp = cmd.aim
      ? -Math.atan2(f.y - cmd.aim[1], Math.hypot(cmd.aim[0] - f.x, cmd.aim[2] - f.z))
      : clamp((cmd.high - f.y) * 0.035, -0.5, 0.75);
    f.hold = f.y;
  } else if (f.cut) {
    // no link: it just carries on the way it was going
    wy = f.yaw;
    wp = f.dive ? f.pitch : clamp((f.hold - f.y) * 0.035, -0.5, 0.75);
  } else if (f.dive) {
    wp = -Math.atan2(f.y - gy, Math.hypot(gx - f.x, gz - f.z));
    wy -= drift;
  } else if (held) {
    wp = Math.sign(sy) * Math.pow(Math.abs(sy), 1.25) * 1.2;
    wp = Math.max(wp, -0.06 - Math.max(0, f.y - G - 6) * 0.007); // eases off near the ground
    wy = f.x > m.L ? f.yaw : wy + sx * 1.0;
    f.hold = f.y + Math.sin(f.pitch) * 8;
  } else {
    let h = f.hold;
    if (f.is.gadget === 'hug' && f.y - G < 75) {
      let g = 0;
      for (let k = 0; k < 6; k++)
        g = Math.max(g, floorAt(m, f.x + Math.cos(f.yaw) * k * 34, f.z + Math.sin(f.yaw) * k * 34) - k * 2);
      h = f.hold = g + 13;
    }
    wp = clamp((h - f.y) * 0.035, -0.5, 0.75) + drift * 0.45;
  }
  const mx = (f.fuel > 0 ? fin.turn : fin.dead || fin.turn) * clamp(f.v / 95, 0.35, 1.25) * dt,
    dp = clamp(wp - f.pitch, -mx, mx),
    dy = clamp(wrap(wy - f.yaw), -mx, mx);
  f.pitch = clamp(f.pitch + dp, -1.5, 1.35);
  f.yaw += dy;
  const P = power(f.b),
    mass = P.mass - (1 - Math.max(0, f.fuel) / P.burn) * P.fuel,
    air = Math.exp(-f.y / 1100);
  let F = 0;
  if (f.fuel > 0) {
    F = P.push * (cmd?.ease || 1);
    f.fuel -= dt;
    if (f.fuel <= 0) f.ev.push('out');
  }
  if (f.kick > 0) {
    F += (4700 * P.push) / 960;
    f.kick -= dt;
  }
  f.v +=
    (F / mass - 0.00108 * fin.drag * f.v * f.v * air - 9 * Math.sin(f.pitch)) * dt -
    (Math.abs(dp) + Math.abs(dy)) * f.v * 0.1;
  if (f.v < 30) {
    f.v = 30;
    f.pitch = Math.max(-1.5, f.pitch - 1.6 * dt);
    f.stall = (f.stall || 0) + dt;
  }
  const c = Math.cos(f.pitch);
  f.x += f.v * c * Math.cos(f.yaw) * dt;
  f.y += f.v * Math.sin(f.pitch) * dt;
  f.z += f.v * c * Math.sin(f.yaw) * dt;
  f.peak = Math.max(f.peak, f.y);
  // radar: a moment to notice you, then missiles
  const { floor: S, by } = watcher(m, f.x, f.z);
  f.floor = S;
  f.seen = f.y > S && !(f.mute > 0);
  f.mute -= dt;
  const sly = (part('frame', f.b.frame).sly || 1) * (part('motor', f.b.motor).sly || 1); // the later missiles are hard to hold on radar, and dodge by themselves
  f.lock = clamp(f.lock + (f.seen ? dt / (1.7 * sly) : -dt / 1.1), 0, 1);
  f.wait -= dt;
  if (by && f.lock >= 1 && f.wait <= 0 && f.fired < (by.most || 6) && (!by.twin || !busy(by, f)) && (by === m ? T : away(f, by)).d > 260) {
    const [x, y, z] = spot(by);
    const deck = by.kind === 'ship'; // a launcher ashore stands a little way off, a ship's is on board
    f.inc.push({ x: deck ? x : x - 24, y: y + 4 + (deck ? 8 : 0), z: deck ? z : z + 30, dx: -0.55, dy: 0.83, dz: 0, t: 0, by, slip: sly > 1 && Math.random() > 1 / sly });
    f.fired++;
    f.wait = 3.4;
    f.ev.push('sam');
  }
  for (const i of f.inc) {
    const g = i.fooled || (f.lock < 0.25 ? null : f);
    i.t += dt;
    const sp = Math.min(185, 60 + i.t * 90);
    if (g) {
      const lead = i.fooled ? 0 : Math.min(2, Math.hypot(f.x - i.x, f.y - i.y, f.z - i.z) / (sp + f.v)),
        ax = g.x + (i.fooled ? 0 : f.v * c * Math.cos(f.yaw) * lead) - i.x,
        ay = g.y + (i.fooled ? 0 : f.v * Math.sin(f.pitch) * lead) - i.y,
        az = g.z + (i.fooled ? 0 : f.v * c * Math.sin(f.yaw) * lead) - i.z,
        n = Math.hypot(ax, ay, az) || 1,
        k = Math.min(1, 1.9 * dt);
      i.dx += (ax / n - i.dx) * k;
      i.dy += (ay / n - i.dy) * k;
      i.dz += (az / n - i.dz) * k;
      const q = Math.hypot(i.dx, i.dy, i.dz);
      i.dx /= q;
      i.dy /= q;
      i.dz /= q;
    }
    i.x += i.dx * sp * dt;
    i.y += i.dy * sp * dt;
    i.z += i.dz * sp * dt;
    const off = Math.hypot(i.x - f.x, i.y - f.y, i.z - f.z);
    if (i.slip && !i.fooled && off < 90) (i.fooled = { x: f.x, y: f.y, z: f.z }), f.ev.push('slip'); // it turned too late
    if (off < 9) {
      i.dead = true;
      return finish(f, 'shot');
    }
    if (
      i.t > 11 ||
      i.y < floorAt(m, i.x, i.z) ||
      (i.fooled && Math.hypot(i.x - i.fooled.x, i.y - i.fooled.y, i.z - i.fooled.z) < 10)
    ) {
      i.dead = true;
      f.ev.push('pop');
      f.popAt = [i.x, i.y, i.z];
    }
  }
  f.inc = f.inc.filter(i => !i.dead);
  if (f.bait && (f.bait.t -= dt) < 0) f.bait = null;
  // guns: hate them slow and flat, cannot aim straight up, cannot shoot through a hill
  f.guns = null;
  for (const g of gunners(m)) {
    const [gx, , gz] = spot(g),
      A = g === m ? T : away(f, g);
    if (A.d >= 440 || (f.x >= gx + 30 && g.kind !== 'ship')) continue;
    let clear = true;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      if (floorAt(m, gx + (f.x - gx) * t, gz + (f.z - gz) * t) > 14 + (f.y - 14) * t) clear = false;
    }
    if (!clear) continue;
    f.guns = g;
    const jink = f.is.gadget === 'jink' ? JINK : 1;
    f.hp -= ((dt * g.guns * 0.5 * jink) / crowd(g, f) / sly) * (105 / f.v) ** 2 * (A.down > 0.85 ? 0.12 : A.down > 0.6 ? 0.5 : 1);
    if (f.hp <= 0) return finish(f, 'guns');
  }
  if (!f.path.length || f.t - f.path.at(-1).t > 0.15) f.path.push({ t: f.t, x: f.x, y: f.y, z: f.z, s: S });
  const W = part('head', f.b.head),
    armour = +(m.armour || 0), // true counts as 1; 2 is buried deep
    near = armour ? 13 : W.near || 13;
  if (m.kind === 'ship' ? touches(m, f.x, f.y, f.z, near - 13) : T.d < near || (T.flat < near + 2 && f.y < 15)) {
    const steep = -f.pitch;
    f.angle = steep * 57.3;
    if (armour > (W.breaks || 0)) return finish(f, 'light');
    if (armour && steep < 0.75) return finish(f, 'flat');
    return finish(f, 'hit');
  }
  if (f.y <= G + 1) return finish(f, f.stall ? 'slow' : 'ground');
  // A missile on a drawn route may swing as wide as you drew it: it ends when it finds nothing there, or runs dry. Once it
  // has picked something out, flying well past that is a miss.
  const roam = f.stage > 2 && f.cmd;
  if (roam && !f.mark) return f.t > 900 ? finish(f, 'missed') : undefined;
  if (m.kind === 'ship') {
    // a ship can be on any side, so what counts is how far off you have drifted since you were closest
    const off = Math.hypot(f.x - m.L, f.z - m.z);
    f.near = Math.min(f.near ?? off, off);
    if (off > f.near + (roam ? 2500 : 500) || f.t > Math.max(roam ? 200 : 75, 40 + Math.hypot(f.from.x - m.L, f.from.z - m.z) / 40)) finish(f, 'missed');
    return;
  }
  if (f.x > m.L + (roam ? 2500 : 420) || f.t > (roam ? 900 : 75) || Math.abs(f.z - (m.z || 0)) > (roam ? 6000 : Math.max(900, Math.abs(f.from.z - (m.z || 0)) + 300))) return finish(f, 'missed');
}
// Several missiles arriving together split a site's attention. air is every missile up at once, set by the mission.
const crowd = (g, f) => Math.max(1, (f.air || []).filter(q => !q.end && q.m.place === f.m.place && away(q, g).flat < 520).length);
const busy = (by, f) => (f.air || [f]).some(q => !q.end && q.inc.some(i => i.by === by && !i.fooled));
export function finish(f, why) {
  f.end = why;
  f.path.push({ t: f.t, x: f.x, y: f.y, z: f.z, s: f.floor });
  f.ev.push('end');
}