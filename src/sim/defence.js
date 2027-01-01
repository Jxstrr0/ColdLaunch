// Defending the ship: what comes at it, and the autocannon that stops it. No drawing here.
//
// A mission lists what may come:
//   threats: [{ on: 'leg', n: 2, from: 'radar', kind: 'skimmer', delay: 3 }]
// on is any event in sim/mission.js, and n or target narrow it down. from is the site that fires it, and if that site is
// already gone, it never comes. With no from it comes out of the open sea, off the bow. Each line happens once. Add count and
// gap (seconds) for several in a row. 'flying' is a good one late on: they answer as soon as you launch, so you defend the
// ship while your missiles are on their way.
//
// run.gun is the autocannon. The screen writes manned, want { yaw, pitch } and trigger. Nobody on it? The crew shoots,
// and stops about three in four, so you can stay on the attack. A good hand on the gun does better.
// Angles are the world's: yaw 0 looks along +x and grows towards +z, pitch grows upwards.
import { GUNS, SIGHTS } from '../data/guns.js';
import { THREATS } from '../data/threats.js';
import { spot, floorAt } from './land.js';
import { startCover, stepCover } from './cover.js';
import { startDamage, radarOut } from './damage.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const HORIZON = 5200; // metres

export function startDefence(run) {
  const kind = GUNS[run.kit.gun || 'twin'];
  run.threats = [];
  run.shells = [];
  run.coming = (run.mission.threats || []).flatMap(w => Array.from({ length: w.count || 1 }, (_, i) => ({ ...w, delay: (w.delay || 0) + i * (w.gap || 3), wait: null })));
  run.heard = new WeakSet();
  run.stopped = 0;
  run.struck = 0;
  run.gun = {
    kind,
    sight: SIGHTS[run.fit.includes('director') ? 'director' : 'ring'],
    mounts: (run.kit.mounts || []).map(m => ({ arc: kind.arc, ...m, yaw: 0 })), // yaw: how far it is turned from its face. out: hit, and being repaired
    mount: 0,
    manned: false,
    trigger: false,
    want: { yaw: run.ship.heading, pitch: 0.05 },
    yaw: run.ship.heading, // where the barrels point now
    pitch: 0.05,
    heat: 0,
    hot: false, // too hot: no firing until it cools
    rounds: kind.rounds,
    next: 0,
    fired: 0,
    warm: run.fit.includes('jackets') ? 0.66 : 1, // how fast it heats up
    near: run.fit.includes('fuses') ? 1.25 : 1, // how close counts as a hit
    skill: run.fit.includes('drill') ? 0.03 : 0.034, // how far off the crew can be, in radians: smaller is better
    crew: { t: 0 },
  };
  startCover(run);
  startDamage(run);
  rest(run);
  for (const m of run.gun.mounts) m.yaw = turned(run, m);
}
// How far a mount has to turn from its face to point where the gun is wanted. It stops short of aiming through the ship.
const turned = ({ gun: G, ship }, m) => clamp(wrap(G.want.yaw - ship.heading - m.face), -m.arc, m.arc);
// Nothing coming: level, and out over the water on the side the coast is (it lies towards +x). Not along her own deck.
function rest(run) {
  const G = run.gun,
    s = -Math.sin(run.ship.heading);
  if (!G.side || Math.abs(s) > 0.2) G.side = s < 0 ? -1 : 1;
  G.want.yaw = run.ship.heading + G.side * 1.2;
  G.want.pitch = 0.05;
}
export const inbound = run => run.threats.some(q => q.k.hurt);
// The one to worry about: the one you picked on the scope, or else whatever is closest.
export const nearest = run => (run.threats.includes(run.gun.pick) ? run.gun.pick : run.threats.reduce((a, q) => (!a || q.d < a.d ? q : a), null));

// Where a mount's barrels turn, in the world. The screen sets gun.lift, how far the sea has raised the ship.
export function gunAt(run, i = run.gun.mount) {
  const { x, z, heading: a } = run.ship,
    m = run.gun.mounts[i];
  return { x: x + m.x * Math.cos(a), y: m.y + (run.gun.lift || 0), z: z + m.x * Math.sin(a) };
}
// How the sea is throwing the barrels about, in radians.
const SWELL = { calm: 0.3, moderate: 0.6, rough: 1, heavy: 1.5 };
export function sway(run) {
  const k = (SWELL[run.mission.sea] ?? 1) * (1 - run.gun.sight.steady) * 0.012;
  return { yaw: k * Math.sin(run.t * 0.83), pitch: k * (Math.sin(run.t * 1.3) + 0.5 * Math.sin(run.t * 2.1)) };
}
// Where to aim so a shell and q arrive together.
export function leadOn(run, q) {
  const g = gunAt(run),
    K = run.gun.kind;
  let t = 0;
  for (let i = 0; i < 4; i++) t = Math.hypot(q.x + q.vx * t - g.x, q.y + q.vy * t - g.y, q.z + q.vz * t - g.z) / K.speed;
  const dx = q.x + q.vx * t - g.x,
    dy = q.y + q.vy * t - g.y + 0.5 * K.drop * t * t,
    dz = q.z + q.vz * t - g.z;
  return { yaw: Math.atan2(dz, dx), pitch: Math.atan2(dy, Math.hypot(dx, dz)), t };
}
const bearing = (run, q) => {
  const g = gunAt(run);
  return { yaw: Math.atan2(q.z - g.z, q.x - g.x), pitch: Math.atan2(q.y - g.y, Math.hypot(q.x - g.x, q.z - g.z)) };
};

// Returns those that got through this time. Each knows where it hit: at, in the ship's own terms.
export function stepDefence(run, dt) {
  listen(run, dt);
  for (const q of run.threats) come(run, q, dt);
  stepCover(run, dt);
  if (run.gun.mounts.length) lay(run, dt);
  shells(run, dt);
  const struck = run.threats.filter(q => q.end === 'struck');
  run.threats = run.threats.filter(q => !q.end);
  return struck;
}

// Has something happened that sends one our way?
function listen(run, dt) {
  for (const e of run.ev) {
    if (run.heard.has(e)) continue;
    run.heard.add(e);
    for (const w of run.coming)
      if (w.wait === null && w.on === e.on && (w.n === undefined || w.n === e.n) && (!w.target || w.target === e.target?.id))
        w.wait = w.delay || 0;
  }
  for (const w of run.coming) if (w.wait !== null && (w.wait -= dt) <= 0) (w.gone = true), send(run, w);
  run.coming = run.coming.filter(w => !w.gone);
}
function send(run, w) {
  const site = run.sites.find(m => m.id === w.from);
  if ((w.from && (!site || site.dead)) || run.damage.lost !== null) return;
  const k = THREATS[w.kind],
    s = run.ship;
  let x, y, z;
  if (site) {
    const p = spot(site);
    [x, y, z] = [p[0] - 24, p[1] + 6, p[2] + 30];
    // from a very long way off, pick it up as it comes over the horizon
    const f = HORIZON / Math.hypot(x - s.x, z - s.z);
    if (f < 1) (x = s.x + (x - s.x) * f), (z = s.z + (z - s.z) * f), (y = floorAt(run.sites, x, z) + 40);
  } else {
    // from open sea, off the bow on the side away from the coast
    const a = s.heading + (Math.sin(s.heading) > 0 ? 0.6 : -0.6),
      d = k.hurt ? 3000 : 1100;
    [x, y, z] = [s.x + d * Math.cos(a), k.low || 200, s.z + d * Math.sin(a)];
  }
  const yaw = Math.atan2(s.z - z, s.x - x),
    q = { k, kind: w.kind, site, x, y, z, yaw, pitch: site ? 0.7 : 0, vx: 0, vy: 0, vz: 0, t: 0, hp: k.hp, d: Infinity, ph: Math.random() * 6, diving: false, end: null };
  q.d = Math.hypot(s.x - x, s.z - z);
  // A drone flies past, so it aims beside the ship and keeps going.
  if (k.pass) q.off = yaw + Math.asin(Math.min(0.9, k.pass / q.d));
  run.threats.push(q);
  run.ev.push({ on: k.hurt ? 'incoming' : k.on || 'drone', q, target: site });
}
function come(run, q, dt) {
  const s = run.ship,
    k = q.k,
    M = run.sites;
  q.t += dt;
  const dx = s.x - q.x,
    dz = s.z - q.z,
    flat = Math.hypot(dx, dz);
  let yaw = q.off ?? Math.atan2(dz, dx),
    pitch;
  if (k.top) {
    if (flat < k.top * 2.3) q.diving = true;
    pitch = q.diving ? -Math.atan2(q.y - 3, flat) : clamp((k.top - q.y) * 0.01, -0.3, 1);
  } else {
    // stay clear of the land ahead, then drop to the water; the last stretch goes for the hull
    let g = 0;
    for (let i = 0; i < 6; i++) g = Math.max(g, floorAt(M, q.x + Math.cos(q.yaw) * i * 40, q.z + Math.sin(q.yaw) * i * 40));
    const want = g > 0.5 ? g + 14 : flat < 150 && !k.pass ? 4 : k.low;
    pitch = clamp((want - q.y) * 0.03, -0.35, 0.9);
  }
  // it swings about once it is close, and settles just before it arrives
  const near = clamp((1000 - flat) / 300, 0, 1) * clamp((flat - 130) / 200, 0, 1);
  yaw += near * (k.weave / 26) * 0.5 * Math.sin(q.t * 2.1 + q.ph);
  q.yaw += clamp(wrap(yaw - q.yaw), -1.6 * dt, 1.6 * dt);
  q.pitch += clamp(pitch - q.pitch, -1.5 * dt, 1.5 * dt);
  const v = Math.min(k.speed, 40 + q.t * 45),
    c = Math.cos(q.pitch);
  q.vx = v * c * Math.cos(q.yaw);
  q.vy = v * Math.sin(q.pitch);
  q.vz = v * c * Math.sin(q.yaw);
  q.x += q.vx * dt;
  q.y = Math.max(floorAt(M, q.x, q.z) + 2, q.y + q.vy * dt);
  q.z += q.vz * dt;
  q.d = Math.hypot(s.x - q.x, 4 - q.y, s.z - q.z);
  if (k.pass) {
    if (q.t > 40 || (q.t > 8 && q.d > 1400)) q.end = 'gone';
    return;
  }
  // along the hull, and across it (a bigger ship says how long and wide she is, in metres)
  const a = s.heading,
    along = -dx * Math.cos(a) - dz * Math.sin(a),
    across = dx * Math.sin(a) - dz * Math.cos(a);
  if (Math.abs(along) < (run.kit.long || 76) / 2 && Math.abs(across) < (run.kit.wide || 14) / 2 && q.y < 14) {
    q.end = 'struck';
    q.at = { x: along, y: q.y, z: (Math.sign(across) || 1) * (run.kit.wide || 12) * 0.5 };
    run.struck++;
    run.ev.push({ on: 'struck', q, n: k.hurt });
  } else if (q.t > 45) q.end = 'gone';
}

// Turn the mount, and fire it.
function lay(run, dt) {
  const G = run.gun,
    K = G.kind;
  if (!G.manned) crew(run, dt);
  // use the mount that can turn that way, and don't dither between the two
  const can = m => !m.out && Math.abs(wrap(G.want.yaw - run.ship.heading - m.face)) <= m.arc;
  if (!can(G.mounts[G.mount])) {
    let i = G.mounts.findIndex(can);
    if (i < 0 && G.mounts[G.mount].out) i = G.mounts.findIndex(m => !m.out);
    if (i >= 0) G.mount = i;
  }
  const M = G.mounts[G.mount];
  G.mute = !!M.out; // both guns are broken
  G.short = !G.mute && !can(M); // the only gun that could point there is broken
  if (G.short && !G.manned) G.trigger = false;
  // Both crews follow the aim, so the other gun is ready when it takes over. Each turns within its own arc, the long way
  // round if it must.
  for (const m of G.mounts) if (!m.out) m.yaw += clamp(turned(run, m) - m.yaw, -K.turn * dt, K.turn * dt);
  if (!can(M)) G.want.yaw = run.ship.heading + M.face + turned(run, M);
  G.want.pitch = clamp(G.want.pitch, K.down, K.up);
  G.yaw = wrap(run.ship.heading + M.face + M.yaw);
  G.pitch += clamp(G.want.pitch - G.pitch, -K.turn * dt, K.turn * dt);
  G.heat = Math.max(0, G.heat - K.cool * dt * (G.trigger && !G.hot && !G.mute ? 0.15 : 1));
  if (G.hot && G.heat < 0.3) G.hot = false;
  G.next -= dt;
  if (!G.trigger || G.hot || G.mute || G.rounds <= 0) return void (G.next = Math.max(0, G.next));
  while (G.next <= 0 && G.rounds > 0 && !G.hot) {
    G.next += 1 / K.rate;
    shoot(run);
  }
}
function shoot(run) {
  const G = run.gun,
    K = G.kind,
    g = gunAt(run),
    w = sway(run),
    // two throws of the dice each way, so most shells go near the middle
    r = () => (Math.random() + Math.random() - 1) * K.spread * 1.6,
    yaw = G.yaw + w.yaw + r(),
    pitch = G.pitch + w.pitch + r(),
    c = Math.cos(pitch);
  G.rounds--;
  G.fired++;
  if ((G.heat += K.heat * G.warm) >= 1) (G.hot = true), run.ev.push({ on: 'gun-hot' });
  if (!G.rounds) run.ev.push({ on: 'gun-empty' });
  const d = [c * Math.cos(yaw), Math.sin(pitch), c * Math.sin(yaw)];
  run.shells.push({ x: g.x + d[0] * 4, y: g.y + d[1] * 4, z: g.z + d[2] * 4, vx: d[0] * K.speed, vy: d[1] * K.speed, vz: d[2] * K.speed, t: 0 });
}
// The gun crew on their own: they wait until it is close, are usually a little off, and fire in bursts.
function crew(run, dt) {
  const G = run.gun,
    q = nearest(run),
    c = G.crew;
  c.t += dt;
  G.trigger = false;
  if (!q) return rest(run);
  if (!q.k.hurt && q.t < 14) return; // practice is yours first
  const L = leadOn(run, q),
    off = (q.luck ??= Math.random() * G.skill * (G.sight.lead ? 0.7 : 1)), // each time, they are out by this much, in radians
    blind = radarOut(run) ? 1.3 : 1, // by eye alone they are further out
    a = q.ph + 0.25 * Math.sin(c.t * 1.7);
  G.want.yaw = L.yaw + off * blind * Math.cos(a);
  G.want.pitch = L.pitch + off * blind * 0.7 * Math.sin(a);
  G.trigger = q.d < 800 && q.d > 170 && c.t % 1.7 < 1; // too fast for them right at the end
}
// Roughly point the gun at what is coming, for when nobody's thumb is on it. Close, but not on. Nothing? Back to rest.
export function swing(run, now = false) {
  const q = nearest(run);
  if (!q) return rest(run);
  const b = bearing(run, q),
    G = run.gun;
  if (Math.hypot(wrap(b.yaw - G.want.yaw), b.pitch - G.want.pitch) < (now ? 0.06 : 0.16)) return;
  G.want.yaw = b.yaw + 0.05 * Math.sin(q.ph * 3);
  G.want.pitch = b.pitch + 0.03;
}

// Something of ours has stopped q.
export function down(run, q) {
  q.end = 'stopped';
  if (q.k.hurt) run.stopped++;
  run.ev.push({ on: q.k.hurt ? 'stopped' : (q.k.on || 'drone') + '-down', q });
}
function shells(run, dt) {
  const K = run.gun.kind;
  for (const s of run.shells) {
    s.t += dt;
    s.vy -= K.drop * dt;
    for (const q of run.threats) {
      if (q.end) continue;
      // nearest pass during this step, in q's frame
      const rx = s.x - q.x,
        ry = s.y - q.y,
        rz = s.z - q.z,
        vx = s.vx - q.vx,
        vy = s.vy - q.vy,
        vz = s.vz - q.vz,
        t = clamp(-(rx * vx + ry * vy + rz * vz) / (vx * vx + vy * vy + vz * vz), 0, dt);
      if (Math.hypot(rx + vx * t, ry + vy * t, rz + vz * t) > q.k.size * run.gun.near) continue;
      s.t = 99;
      q.hp--;
      run.ev.push({ on: 'gun-hit', q });
      if (q.hp > 0) break;
      down(run, q);
      break;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    if (s.y < 0 && s.t < 90) (s.t = 98), (s.wet = true);
  }
  // keep the ones that hit water for one step, so the screen can splash them
  run.wet = run.shells.filter(s => s.wet);
  run.shells = run.shells.filter(s => s.t < K.life);
}
