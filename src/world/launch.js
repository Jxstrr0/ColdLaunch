// The cold launch, as you see it: breath from the open hatch, the gas charge throwing the missile up through its own cloud,
// jets at the nose tipping it over, then the booster catching and roaring off. When each thing happens is up to show.js.
import { rv } from './kit.js';
import { emit, lamp } from './smoke.js';
import { flash, spark } from './glow.js';
import { chunk, exhaust } from './fx.js';
import { gasBurst, column, ignition } from './plume.js';

const up = (a, b) => a + Math.random() * (b - a),
  GAS = { c: '#eceae4', to: '#c4c0b7' };

/** The hatch is swinging open: thin vapour spills over the edge. at: the hatch's mouth. */
export function breath(s, dt, at) {
  if ((s.breath = (s.breath || 0) - dt) > 0) return;
  s.breath = 0.07;
  emit({ ...GAS, x: at.x + rv(1), y: at.y, z: at.z + rv(1), v: [rv(4), up(1, 3), rv(4)], r: 0.45, grow: 2.6, life: up(1, 1.7), cover: 0.4, drag: 2.4 });
}
/** The gas charge goes. dir: the way out of the hatch. k: how big a missile, where 1 is one of the small ones. */
export function eject(at, dir, k = 1) {
  const [dx, dy, dz] = dir;
  gasBurst(at, dir, k);
  // bits of the seal it burst through
  for (let i = 0; i < 7; i++) chunk(at.x + rv(1), at.y + 1, at.z + rv(1), up(0.25, 0.6) * k, i % 2 ? '#d9dccd' : '#b8321f', [dx * 20 + rv(20), dy * up(12, 26), dz * 20 + rv(20)]);
}
/** On its way up, dragging the cloud with it. x, y, z: its tail. vy: how fast it climbs. at: its hatch. */
export function rise(s, x, y, z, vy, at, k = 1) {
  column(s, x, y, z, vy, k);
  // the tube goes on smoking behind it
  if (Math.random() < 0.35) emit({ ...GAS, x: at.x + rv(1), y: at.y + 0.3, z: at.z + rv(1), v: [rv(3), up(3, 9), rv(3)], r: 0.8 * k, grow: 2.4, life: up(1.6, 2.6), cover: 0.6, drag: 2 });
}
/** Little jets at the nose: way is the direction they blow. */
export function nudge(x, y, z, way, k = 1) {
  flash(x, y, z, 1.4 * k, 0.1, '#ffc27a', 1.6);
  for (let i = 0; i < 6; i++) {
    const s = up(10, 34);
    emit({ ...GAS, x, y, z, v: [way[0] * s + rv(4), way[1] * s + rv(4), way[2] * s + rv(4)], r: 0.32 * k, grow: 3.4, life: up(0.8, 1.4), cover: 0.75, drag: 4 });
  }
}
/** The booster lights. back: the way its fire points. */
export function ignite(x, y, z, back, k = 1) {
  const [bx, by, bz] = back;
  ignition(x, y, z, back, k);
  // the plate the gas pushed on drops away
  chunk(x + bx, y + by, z + bz, 1.1 * k, '#3a403f', [bx * 9 + rv(4), -2, bz * 9 + rv(4)]);
}
/** Flat out, for the first second or so. */
export function boost(s, x, y, z, back, k = 1) {
  s.go ||= {};
  exhaust(s.go, x + back[0], y + back[1], z + back[2], 2, [back[0] * 18, back[1] * 18, back[2] * 18], k);
}
/** Off an open rail with its engine already burning: the fire goes out behind it, hits the deck and rolls back up. */
export function rail(x, y, z, dir) {
  const [dx, , dz] = dir;
  flash(x, y, z, 7, 0.16, '#ffc27a', 4);
  lamp(x - dx * 3, y + 1, z - dz * 3, 7, 30, 0.45);
  emit({ film: 'burst', c: '#8d857b', to: '#b5afa5', x: x - dx * 4, y: y - 0.5, z: z - dz * 4, v: [-dx * 30, 2, -dz * 30], r: 2, grow: 1.2, life: 0.55, heat: 1, cover: 0.8, drag: 4, turn: rv(3) });
  for (let i = 0; i < 20; i++) {
    const s = up(6, 48),
      wide = rv(18);
    emit({ x: x - dx * 3, y: y - 0.6, z: z - dz * 3, v: [-dx * s - dz * wide, up(0, 7), -dz * s + dx * wide], r: up(0.8, 1.6), grow: 3, life: up(2.4, 5), c: '#efeae0', to: '#bfb9ae', cover: 0.9, drag: 2.7, rise: 1.2, wait: Math.random() * 0.12 });
  }
  for (let i = 0; i < 8; i++) spark(x, y, z, [-dx * 50 + rv(30), up(0, 20), -dz * 50 + rv(30)], up(0.2, 0.6), 0.09);
}
