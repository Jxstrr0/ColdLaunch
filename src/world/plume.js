// What each engine's smoke is like, and the unbroken trail it leaves. trail.js draws them. Then the clouds of a cold launch:
// the gas that throws a missile out of its cell, what it drags up behind it, and the blast when its engine catches.
import * as trail from './trail.js';
import { emit, lamp, byNight } from './smoke.js';
import { flash } from './glow.js';
import { ship, kit } from './ship.js';
import { heightAt } from './sea.js';
import { rv } from './kit.js';

// r, wide: half its width where it comes out, and once it has spread, in metres. soon: seconds it takes to spread. life: seconds it hangs there.
// thick: how solid it looks. c, to: colour, and what that fades to. hot: how brightly it glows as it leaves the nozzle.
// gap: metres between the beads it is strung on. curl: how far the wind's eddies bend it. torn: how ragged it is from the start. rise: how fast it climbs.
export const LIKE = {
  // Solid fuel, flat out: thick, pale and slow to go.
  boost: { r: 0.55, wide: 3.5, soon: 0.75, life: 15, thick: 3.2, c: '#efede8', to: '#bfbdb7', hot: 0.3, gap: 2.1, curl: 1 },
  // Once on its way. The East's is greyer, and its long burner is sooty. The West's is thin and clean.
  rocket: { r: 0.3, wide: 1.9, soon: 1, life: 7, thick: 0.75, c: '#dddad4', to: '#b3b0aa', hot: 0.1, gap: 2.4, curl: 1.1, torn: 0.15 },
  sooty: { r: 0.32, wide: 2.1, soon: 1.4, life: 8, thick: 0.7, c: '#98938b', to: '#9d9993', hot: 0.1, gap: 2.4, curl: 1.1, torn: 0.15 },
  clean: { r: 0.28, wide: 1.5, soon: 1.2, life: 5, thick: 0.5, c: '#eef0ee', to: '#cfd3d2', hot: 0.1, gap: 2.4, curl: 1, torn: 0.2 },
  // Engines that breathe air leave a haze and little else.
  jet: { r: 0.34, wide: 1.3, soon: 1, life: 2.6, thick: 0.16, c: '#a7a39b', to: '#b4b1aa', gap: 3, curl: 0.8, torn: 0.3 },
  ram: { r: 0.5, wide: 1.5, soon: 0.7, life: 2.2, thick: 0.2, c: '#9a958e', to: '#b0aca6', hot: 0.05, gap: 4, curl: 0.5, torn: 0.25 },
  cool: { r: 0.3, wide: 1.2, soon: 0.9, life: 1.6, thick: 0.06, c: '#dfe4e4', to: '#dfe4e4', gap: 3, curl: 0.6, torn: 0.4 },
  // Air defence: small, quick and very white.
  sam: { r: 0.35, wide: 2, soon: 0.9, life: 9, thick: 1.5, c: '#f3f1ec', to: '#c6c4be', hot: 0.3, gap: 2.4, curl: 1.1 },
  // The gas a missile drags up out of its cell.
  gas: { r: 1, wide: 3.6, soon: 0.9, life: 7, thick: 2.6, c: '#efede7', to: '#c8c4bb', gap: 1.2, curl: 1.2, drag: 2.6, torn: 0.1 },
  wisp: { r: 0.4, wide: 1.5, soon: 0.9, life: 3, thick: 0.25, c: '#efede7', to: '#c8c4bb', gap: 1.2, curl: 1.2, torn: 0.4 },
};
const mixed = new Map(),
  hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  blend = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
/** Part way from one kind to another: one engine dying down as the next takes over. In ten steps, so each is only worked out once. */
function between(a, b, k) {
  const n = Math.round(Math.min(1, Math.max(0, k)) * 10);
  if (!n) return LIKE[a];
  if (n === 10) return LIKE[b];
  const key = a + b + n;
  if (!mixed.has(key)) {
    const A = LIKE[a], B = LIKE[b], out = {};
    for (const q of new Set([...Object.keys(A), ...Object.keys(B)])) out[q] = typeof (A[q] ?? B[q]) === 'string' ? blend(A[q], B[q], n / 10) : (A[q] ?? (q === 'curl' ? 1 : 0)) * (1 - n / 10) + (B[q] ?? (q === 'curl' ? 1 : 0)) * (n / 10);
    if (!A.drag || !B.drag) delete out.drag;
    mixed.set(key, out);
  }
  return mixed.get(key);
}
/**
 * The unbroken trail behind a burning engine. Call it every frame that it burns.
 * s: one object for each engine, which keeps the trail. kind: a name from the list above. x, y, z: the nozzle.
 * back: which way it blows, times its speed. size: 1 is a small missile. from, k: still k of the way from another kind to this one.
 */
export const plume = (s, kind, x, y, z, back, size = 1, from, k = 1) => trail.lay(s, x, y, z, back, from ? between(from, kind, k) : LIKE[kind], size);

// Which motor part leaves which. See data/weapons.js.
const MOTOR = { std: 'rocket', long: 'sooty', ram: 'ram', rocket: 'clean', jet: 'jet', cool: 'cool' };
/** A missile on its way. motor: the part it carries. t: seconds since it left. kick: the extra shove is burning. */
export const cruise = (s, motor, t, kick, x, y, z, back, size = 1) =>
  kick ? plume(s, 'boost', x, y, z, back, size) : plume(s, MOTOR[motor] || 'rocket', x, y, z, back, size, 'boost', (t - 0.7) / 1.1);

const up = (a, b) => a + Math.random() * (b - a);
// What lies under a spot: her deck, as high as at, or the sea past her side.
const deck = at => {
  const high = at.y - ship.position.y - 0.4;
  return (x, z) => {
    const c = Math.cos(ship.rotation.y), s = Math.sin(ship.rotation.y),
      dx = x - ship.position.x, dz = z - ship.position.z,
      ahead = dx * c - dz * s, out = Math.abs(dx * s + dz * c),
      { long = 72, wide = 12 } = kit,
      half = (wide / 2) * Math.min(1, Math.max(0, (long / 2 - Math.abs(ahead)) / (long * 0.2)));
    return out < half ? ship.position.y + high : heightAt(x, z);
  };
};
const COLD = { c: '#f1f1ee', to: '#c3c4c0' };
/**
 * The gas charge goes, deep in the cell: white gas jets up round the missile for as long as it takes to slide out, and the rest
 * rolls away across the deck, over the side and down to the water. Cold, so there is only a dull glow down in the cell.
 * at: the cell's mouth. dir: the way out. k: how big a missile, where 1 is one of the small ones.
 */
export function gasBurst(at, dir, k = 1) {
  const [dx, dy, dz] = dir, q = Math.sqrt(k), lie = deck(at), lots = 1 / q;
  lamp(at.x, at.y + 0.5, at.z, 0.7 * byNight(), 6 * k, 0.5, '#d98a55');
  flash(at.x, at.y - 0.3, at.z, 1.5 * k, 0.35, '#c9763f', 1);
  // up round the missile, hardest at first
  for (let i = 0; i < 26 * lots; i++) {
    const wait = Math.random() * 0.42, hard = 1 - wait, a = Math.random() * 6.28,
      s = up(10, 46) * q * hard;
    emit({ ...COLD, x: at.x + Math.cos(a) * 0.7 * k, y: at.y + 0.2, z: at.z + Math.sin(a) * 0.7 * k, v: [dx * s + Math.cos(a) * 5, dy * s, dz * s + Math.sin(a) * 5], r: up(0.9, 1.8) * k, grow: 2.9, life: up(2.6, 5), cover: 0.95, drag: 2.8, wait });
  }
  // and out across the deck: a fast low front, with slower thicker gas behind it
  const n = Math.round(30 * Math.min(k, 1 / k)), flat = Math.max(0.35, dy);
  for (let i = 0; i < n; i++) {
    const front = i % 3 === 0, a = (i / n) * 6.28 * 3 + rv(0.5),
      s = (front ? up(26, 40) : up(9, 24)) * q;
    emit({ ...COLD, x: at.x + Math.cos(a) * 1.1, y: at.y + 0.3, z: at.z + Math.sin(a) * 1.1, v: [Math.cos(a) * s + dx * 12 * (1 - flat), up(0, 2.5), Math.sin(a) * s + dz * 12 * (1 - flat)], r: (front ? up(0.9, 1.4) : up(1.6, 2.7)) * k, grow: front ? 3.2 : 2.3, life: front ? up(2.4, 4) : up(3.6, 6.4), cover: front ? 0.75 : 0.95, drag: front ? 1.9 : 2.3, rise: -2.6, lie, spin: 1.1, wait: front ? 0 : Math.random() * 0.35 });
  }
}
/** What a missile drags up out of its cell, as one unbroken column, thinning to a few wisps as it slows to a stop. s: its trails. x, y, z: its tail. vy: how fast it climbs. */
export const column = (s, x, y, z, vy, k = 1) => plume((s.up ||= {}), 'gas', x, y, z, [rv(2), vy * 0.3, rv(2)], k, 'wisp', (vy - 1.5) / 11);

/** The booster catches: a white wink at the nozzle, gone at once, then a blast of smoke thrown out behind that hides the rest. back: the way its fire points. */
export function ignition(x, y, z, back, k = 1) {
  const [bx, by, bz] = back, q = Math.sqrt(k), at = d => ({ x: x + bx * d, y: y + by * d, z: z + bz * d }),
    floor = Math.max(0.3, heightAt(x, z)), dark = byNight();
  flash(x, y, z, 4.5 * k, 0.1, '#fff4e2', 2.2);
  flash(x + bx * 2, y + by * 2, z + bz * 2, 10 * k, 0.22, '#ffcf9c', 0.8 * dark);
  lamp(x + bx * 4, y + by * 4, z + bz * 4, 7 * dark, 40 * k, 0.5, '#ffc592');
  // the smoke: a long tongue of it straight back, and a ring that is thrown out to the sides
  for (let i = 0; i < 30 / q; i++) {
    const s = up(8, 62) * q, wide = 4 + s * 0.14, p = at(up(2.5, 5) * k);
    emit({ c: '#edebe6', to: '#bcb9b3', ...p, v: [bx * s + rv(wide * 2), by * s + rv(wide * 2), bz * s + rv(wide * 2)], r: up(1.2, 2.5) * k, grow: 3, life: up(3.2, 6) * (i % 3 ? 1 : 1.7), cover: 0.9, drag: 2.5, floor, wait: Math.random() * 0.12 });
  }
  // sideways from the way it points
  const hx = -bz, hz = bx, l = Math.hypot(hx, hz) || 1;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28 + rv(0.5), s = up(15, 24) * q,
      sx = (hx / l) * Math.cos(a) - by * (bx / l) * Math.sin(a), sy = l * Math.sin(a), sz = (hz / l) * Math.cos(a) - by * (bz / l) * Math.sin(a);
    emit({ c: '#eae8e3', to: '#c2bfb9', ...at(1.5 * k), v: [sx * s + bx * 9, sy * s + by * 9, sz * s + bz * 9], r: up(0.9, 1.5) * k, grow: 3.6, life: up(1.2, 2.2), cover: 0.28, drag: 3.6, floor });
  }
}
