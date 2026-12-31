// The rules: parts, land, flight and defences. No drawing here. Every number is invented for play.
export const PARTS = {
  motor: [{ id: 'std', name: 'Standard', kg: 20, burn: 19, cost: 0, say: 'Short legs, and you carry plenty' }, { id: 'long', name: 'Long burn', kg: 34, burn: 32, cost: 0, say: 'Flies half again as far, but you carry few' }],
  head: [{ id: 'light', name: 'Light', kg: 15, cost: 0, say: 'Fine for dishes and guns' }, { id: 'heavy', name: 'Heavy', kg: 34, cost: 2, say: 'Breaks concrete, if it lands on the roof' }],
  fins: [{ id: 'small', name: 'Small', kg: 6, turn: .95, drag: 1, cost: 0, say: 'Slick, but slow to turn' }, { id: 'big', name: 'Big', kg: 12, turn: 1.7, drag: 1.14, cost: 1, say: 'Turns hard enough to dodge' }],
  eye: [{ id: 'old', name: 'Old camera', kg: 0, cost: 0, say: 'Grainy, drifts, only roughly knows the target' }, { id: 'sharp', name: 'Sharp camera', kg: 3, cost: 3, say: 'Clear picture, holds true, shows how low is low enough' }],
  gadget: [{ id: 'none', name: 'Empty', kg: 0, cost: 0, say: 'Saves weight' }, { id: 'hug', name: 'Ground hugger', kg: 9, cost: 2, say: 'Let go down low and it follows the land' }, { id: 'decoy', name: 'Decoys', kg: 12, cost: 2, uses: 2, say: 'Two bursts that fool their missiles' }, { id: 'kick', name: 'Kick', kg: 16, cost: 3, uses: 1, say: 'One big shove, for outrunning guns' }],
};
// You don't steer the ship: the captain sails a set route in towards the coast. You choose how long to wait before firing.
// Waiting brings the target into reach, but the coast shells you until it is gone.
export const STANDS = [{ name: 'Last leg', back: 0, hit: .36, say: 'Close, heavy shelling' }, { name: 'Halfway', back: 700, hit: .13, say: 'Some shelling' }, { name: 'First leg', back: 1500, hit: 0, say: 'Far out, safe' }];
export const LIMIT = 80, part = (slot, id) => PARTS[slot].find(p => p.id === id);
export const weight = b => Object.keys(PARTS).reduce((a, s) => a + part(s, b[s]).kg, 0);
export const TARGETS = [
  { id: 'radar', name: 'Radar post', L: 1900, seed: 1, radar: { r: 1700 }, brief: 'It sees anything high and sends missiles up. Skim the water and it is nearly blind.' },
  { id: 'bunker', name: 'Bunker', L: 2050, seed: 2.7, guns: 1, armour: true, brief: 'Thick walls, thinner roof. Its guns cannot aim straight up.' },
  { id: 'nest', name: 'Past the ridge', L: 2600, seed: 4.4, ridge: { x: 1780, h: 88, w: 210 }, radar: { r: 2100 }, most: 3, guns: .95, brief: 'A radar and guns, with a ridge in front. A long way out, too.' },
];
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const river = (m, x) => 75 * Math.sin(x / 430 + m.seed);
export const spot = m => [m.L, 7, river(m, m.L)];
export function land(m, x, z) {
  const d = Math.abs(z - river(m, x)), n = Math.sin(x * .011 + m.seed * 3) * Math.cos(z * .013) + .5 * Math.sin(x * .027 + z * .021);
  const shore = smooth(520, 1000, x + 130 * Math.sin(z * .009 + m.seed) + d * .25);   // open sea first, then an inlet
  let h = -9 + shore * (4 + smooth(34, 74, d) * 11 + smooth(120, 520, d) * (150 + 55 * n) + smooth(60, 200, d) * 6 * n);
  if (m.ridge) h += m.ridge.h * Math.exp(-(((x - m.ridge.x) / m.ridge.w * 1.9) ** 2)) * (1 + .12 * n);
  const t = Math.hypot(x - m.L, z - river(m, m.L)), k = 1 - smooth(70, 170, t); return h + (6 - h) * k;
}
export const floorAt = (m, x, z) => Math.max(0, land(m, x, z));
// The height at which the radar can see you here. Hills in the way push it up.
export function seenAbove(m, x, z) {
  if (!m.radar) return Infinity; const [tx, , tz] = spot(m), d = Math.hypot(tx - x, tz - z); if (d > m.radar.r || x > tx + 60) return Infinity;
  let y = floorAt(m, x, z) + 16 + d * .034; const ry = 20;
  for (let i = 1; i < 16; i++) { const t = i / 16, h = floorAt(m, tx + (x - tx) * t, tz + (z - tz) * t); y = Math.max(y, ry + (h - ry) / t); } return y;
}
export function reach(b) { const d = part('fins', b.fins).drag, burn = part('motor', b.motor).burn; let v = 60, x = 0, t = 0; const m = 32 + weight(b); while (v > 46 && t < 90) { v += ((t < burn ? 960 / m : 0) - .00108 * d * v * v) * .1; x += v * .1; t += .1; } return x; }
export function launch(m, build, stand = 0, air) {
  const f = { m, b: { ...build }, x: 14 - STANDS[stand].back, y: 30, z: river(m, -STANDS[stand].back), stand, shell: 5, hits: 0, v: 42, yaw: 0, pitch: .15, t: 0, fuel: part('motor', build.motor).burn, hold: 32, held: false, dive: false, lock: 0, ph: Math.random() * 6, hp: 1, inc: [], fired: 0, wait: 0, uses: part('gadget', build.gadget).uses || 0, kick: 0, bait: null, end: null, seen: false, guns: false, path: [], ev: [], peak: 0 };
  if (air) Object.assign(f, { x: 330, y: 150, v: 92, pitch: 0, hold: 150, z: river(m, 330) + 10, fuel: f.fuel - 5, lock: .5 }); return f;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function use(f) {
  if (!f.uses || f.end) return; f.uses--;
  if (f.b.gadget === 'kick') { f.kick = 2.4; f.ev.push('kick'); }
  if (f.b.gadget === 'decoy') { f.lock = 0; f.bait = { x: f.x, y: f.y, z: f.z, t: 3 }; f.inc.forEach(i => i.fooled = { x: f.x, y: f.y - 12, z: f.z }); f.ev.push('decoy'); }
}
// Where the missile thinks the target is. The old camera is well off until it gets close.
export function guess(f) { const [x, y, z] = spot(f.m); if (f.b.eye === 'sharp') return [x, y, z]; const d = Math.hypot(x - f.x, z - f.z), e = Math.max(0, Math.min(1, (d - 180) / 900)) * 95; return [x + e * Math.sin(f.t * .5 + f.ph), y + e * .12 * (1 + Math.sin(f.t * .8 + f.ph)), z + e * Math.cos(f.t * .37 + f.ph * 2)]; }
export function lineTo(f) { const [tx, ty, tz] = spot(f.m), h = Math.hypot(tx - f.x, tz - f.z); return { d: Math.hypot(h, f.y - ty), flat: h, down: Math.atan2(f.y - ty, h), bear: Math.atan2(tz - f.z, tx - f.x) }; }
// One small step. sx, sy are the finger: -1..1, right and up.
export function step(f, dt, sx, sy, held) {
  if (f.end) return; const m = f.m, fin = part('fins', f.b.fins), G = floorAt(m, f.x, f.z), T = lineTo(f); f.t += dt;
  const [gx, gy, gz] = guess(f), old = f.b.eye !== 'sharp', drift = old ? .07 * Math.sin(f.t * .9 + f.ph) : 0; let wp, wy = Math.atan2(gz - f.z, gx - f.x) + drift;
  if (f.dive) { wp = -Math.atan2(f.y - gy, Math.hypot(gx - f.x, gz - f.z)); wy -= drift; }
  else if (held) { wp = Math.sign(sy) * Math.pow(Math.abs(sy), 1.25) * 1.2; wp = Math.max(wp, -.06 - Math.max(0, f.y - G - 6) * .007); /* eases off near the ground */ wy = f.x > m.L ? f.yaw : wy + sx * 1.0; f.hold = f.y + Math.sin(f.pitch) * 8; }
  else {
    let h = f.hold; if (f.b.gadget === 'hug' && f.y - G < 75) { let g = 0; for (let k = 0; k < 6; k++) g = Math.max(g, floorAt(m, f.x + Math.cos(f.yaw) * k * 34, f.z + Math.sin(f.yaw) * k * 34) - k * 2); h = f.hold = g + 13; }
    wp = clamp((h - f.y) * .035, -.5, .75) + drift * .45;
  }
  if ((f.shell -= dt) < 0) { f.shell = 4; const h = STANDS[f.stand].hit; if (h) { const hit = Math.random() < h; if (hit) f.hits++; f.ev.push(hit ? 'shiphit' : 'splash'); } }
  const mx = fin.turn * clamp(f.v / 95, .35, 1.25) * dt, dp = clamp(wp - f.pitch, -mx, mx), dy = clamp(wrap(wy - f.yaw), -mx, mx); f.pitch = clamp(f.pitch + dp, -1.5, 1.35); f.yaw += dy;
  const mass = 32 + weight(f.b) - (1 - Math.max(0, f.fuel) / part('motor', f.b.motor).burn) * 8, air = Math.exp(-f.y / 1100); let F = 0;
  if (f.fuel > 0) { F = 960; f.fuel -= dt; if (f.fuel <= 0) f.ev.push('out'); } if (f.kick > 0) { F += 4700; f.kick -= dt; }
  f.v += (F / mass - .00108 * fin.drag * f.v * f.v * air - 9 * Math.sin(f.pitch)) * dt - (Math.abs(dp) + Math.abs(dy)) * f.v * .1;
  if (f.v < 30) { f.v = 30; f.pitch = Math.max(-1.5, f.pitch - 1.6 * dt); f.stall = (f.stall || 0) + dt; }
  const c = Math.cos(f.pitch); f.x += f.v * c * Math.cos(f.yaw) * dt; f.y += f.v * Math.sin(f.pitch) * dt; f.z += f.v * c * Math.sin(f.yaw) * dt; f.peak = Math.max(f.peak, f.y);
  // radar: a moment to notice you, then missiles
  const S = seenAbove(m, f.x, f.z); f.floor = S; f.seen = f.y > S; f.lock = clamp(f.lock + (f.seen ? dt / 1.7 : -dt / 1.1), 0, 1); f.wait -= dt;
  if (m.radar && f.lock >= 1 && f.wait <= 0 && f.fired < (m.most || 6) && T.d > 260) { const [x, y, z] = spot(m); f.inc.push({ x: x - 24, y: y + 4, z: z + 30, dx: -.55, dy: .83, dz: 0, t: 0 }); f.fired++; f.wait = 3.4; f.ev.push('sam'); }
  for (const i of f.inc) {
    const g = i.fooled || (f.lock < .25 ? null : f); i.t += dt; const sp = Math.min(185, 60 + i.t * 90);
    if (g) { const lead = i.fooled ? 0 : Math.min(2, Math.hypot(f.x - i.x, f.y - i.y, f.z - i.z) / (sp + f.v)), ax = g.x + (i.fooled ? 0 : f.v * c * Math.cos(f.yaw) * lead) - i.x, ay = g.y + (i.fooled ? 0 : f.v * Math.sin(f.pitch) * lead) - i.y, az = g.z + (i.fooled ? 0 : f.v * c * Math.sin(f.yaw) * lead) - i.z, n = Math.hypot(ax, ay, az) || 1, k = Math.min(1, 1.9 * dt); i.dx += (ax / n - i.dx) * k; i.dy += (ay / n - i.dy) * k; i.dz += (az / n - i.dz) * k; const q = Math.hypot(i.dx, i.dy, i.dz); i.dx /= q; i.dy /= q; i.dz /= q; }
    i.x += i.dx * sp * dt; i.y += i.dy * sp * dt; i.z += i.dz * sp * dt;
    if (Math.hypot(i.x - f.x, i.y - f.y, i.z - f.z) < 9) { i.dead = true; return fin_(f, 'shot'); }
    if (i.t > 11 || i.y < floorAt(m, i.x, i.z) || (i.fooled && Math.hypot(i.x - i.fooled.x, i.y - i.fooled.y, i.z - i.fooled.z) < 10)) { i.dead = true; f.ev.push('pop'); f.popAt = [i.x, i.y, i.z]; }
  } f.inc = f.inc.filter(i => !i.dead); if (f.bait && (f.bait.t -= dt) < 0) f.bait = null;
  // guns: hate them slow and flat, cannot aim straight up, cannot shoot through a hill
  f.guns = false; if (m.guns && T.d < 440 && f.x < m.L + 30) { let clear = true; for (let i = 1; i < 6; i++) { const t = i / 6; if (floorAt(m, m.L + (f.x - m.L) * t, spot(m)[2] + (f.z - spot(m)[2]) * t) > 14 + (f.y - 14) * t) clear = false; } if (clear) { f.guns = true; f.hp -= dt * m.guns * .5 * (105 / f.v) ** 2 * (T.down > .85 ? .12 : T.down > .6 ? .5 : 1); if (f.hp <= 0) return fin_(f, 'guns'); } }
  if (!f.path.length || f.t - f.path.at(-1).t > .15) f.path.push({ t: f.t, x: f.x, y: f.y, z: f.z, s: S });
  if (T.d < 13 || (T.flat < 15 && f.y < 15)) { const steep = -f.pitch; f.angle = steep * 57.3; if (m.armour && f.b.head !== 'heavy') return fin_(f, 'light'); if (m.armour && steep < .75) return fin_(f, 'flat'); return fin_(f, 'hit'); }
  if (f.y <= G + 1) return fin_(f, f.stall ? 'slow' : 'ground'); if (f.x > m.L + 420 || f.t > 75 || Math.abs(f.z) > 900) return fin_(f, 'missed');
}
function fin_(f, why) { f.end = why; f.path.push({ t: f.t, x: f.x, y: f.y, z: f.z, s: f.floor }); f.ev.push('end'); }
