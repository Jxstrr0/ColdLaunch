// Ships as targets: where they lie, how they move, and whether a missile has touched one. No drawing here.
//
// A ship is a site like any other, with kind: 'ship'. It stands on open water at x = L, and z is where it lies along the coast.
//   model    which hull (see data/targets.js)       heading  radians, 0 is towards the coast (+x), like your own ship
//   moves    metres a second, or true for the hull's usual speed
//   course   [[x, z], ...] a round it sails for good. Without one it just keeps to its heading
import { HULLS, modelOf } from '../data/targets.js';

const TURN = 0.035, // radians a second
  THERE = 90; // metres from a corner of its course that counts as reaching it
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Fill in what a mission left out.
export function commission(t) {
  const model = modelOf(t),
    hull = HULLS[model],
    [a, b] = t.course || [];
  return {
    L: a ? a[0] : 300,
    seed: 1,
    heading: b ? Math.atan2(b[1] - a[1], b[0] - a[0]) : Math.PI / 2,
    ...t,
    ...(a ? { L: a[0], z: a[1] } : {}),
    model,
    hull,
    way: t.moves ? (t.moves === true ? hull.speed : t.moves) : 0, // how fast it is going right now
    leg: 1,
  };
}
// Move one on. A ship that is hit loses way and stops.
export function sail(m, dt) {
  if (m.dead) m.way = Math.max(0, m.way - 0.6 * dt);
  if (!m.way) return;
  if (m.course && !m.dead) {
    const [x, z] = m.course[m.leg % m.course.length];
    if (Math.hypot(x - m.L, z - m.z) < THERE) m.leg++;
    const off = wrap(Math.atan2(z - m.z, x - m.L) - m.heading);
    m.heading += Math.max(-TURN * dt, Math.min(TURN * dt, off));
  }
  m.L += Math.cos(m.heading) * m.way * dt;
  m.z += Math.sin(m.heading) * m.way * dt;
}
// Has something at x, y, z touched the hull? near makes the hull that much bigger all round, for warheads that burst close by.
export function touches(m, x, y, z, near = 0) {
  const c = Math.cos(m.heading),
    s = Math.sin(m.heading),
    dx = x - m.L,
    dz = z - m.z,
    along = Math.abs(dx * c + dz * s),
    across = Math.abs(dz * c - dx * s);
  return along < m.hull.long / 2 + near && across < m.hull.wide / 2 + 2 + near && y < m.hull.high + near;
}
