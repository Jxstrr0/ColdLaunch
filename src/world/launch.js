// The cold launch, as you see it: breath from the open hatch, the gas charge throwing the missile up through its own cloud,
// jets at the nose tipping it over, then the booster catching and roaring off. When each thing happens is up to show.js.
import { rv } from './kit.js';
import { emit, lamp } from './smoke.js';
import { flash, spark } from './glow.js';
import { chunk, exhaust } from './fx.js';
import { gasBurst, column, ignition } from './plume.js';

const up = (a, b) => a + Math.random() * (b - a),
  GAS = { c: '#eceae4', to: '#c4c0b7' };

/**
 * How a missile goes: thrown out by gas, slowing as it climbs, hanging for a beat with its engine dark, tipped over by little jets,
 * then away. p: its middle. v: its speed. Times are seconds since the pop.
 * It is stepped, not worked out from a formula, so each part carries on at just the speed the last one left it with.
 */
export const THROW = { speed: 28, pull: 15, tip: 1, tipped: 1.62 };
/** How far open a hatch is, t seconds after it began to move: a hard snap that bounces, then shut again at the end. */
export const lidAt = (t, shut) => {
  if (t <= 0) return 0;
  if (t < 0.28) return (t / 0.28) ** 2;
  if (t < shut) return 1 + 0.075 * Math.exp((0.28 - t) * 7) * Math.sin((t - 0.28) * 22);
  const k = (t - shut) / 1.1;
  return k < 1 ? 1 - k * k : k > 1.5 ? 0 : 0.045 * Math.exp((1 - k) * 9) * Math.abs(Math.sin((k - 1) * 15)); // slams, and lifts a little
};
/** How far round it has tipped, 0 to 1: kicked into the turn, carried round, and stopped a touch too late. */
export const tipAt = t => {
  const k = (t - THROW.tip) / (THROW.tipped - THROW.tip);
  if (k <= 0) return 0;
  if (k < 1) return k < 0.25 ? (k * k) / 0.375 : k < 0.75 ? (k - 0.125) / 0.75 : 1 - (1 - k) ** 2 / 0.375;
  return 1 + 0.045 * Math.sin(Math.min(1, (k - 1) / 0.7) * Math.PI);
};
/** One step of it. t: seconds since the pop. go: since the engine lit, or less. way: where its nose points. axis: the way out of its hatch.
 *  s: { p, v, wings: from a side tube }. */
export function stepThrow(s, dt, t, go, way, axis) {
  const { p, v } = s,
    hard = THROW.speed * (s.wings ? 1.3 : 1);
  if (!s.left) {
    // The gas gets hold of it almost at once.
    s.left = true;
    for (let i = 0; i < 3; i++) v[i] += axis[i] * hard * 0.5;
  }
  if (t < 0.12) for (let i = 0; i < 3; i++) v[i] += (axis[i] * hard * 0.5 * dt) / 0.12;
  const lift = Math.min(1, Math.max(0, go) / 0.5); // once it is moving, its wings hold it
  v[1] -= THROW.pull * (s.wings ? 0.15 : 1) * (1 - lift) * dt;
  if (s.wings && go < 0) for (let i = 0; i < 3; i++) v[i] *= 1 - 0.4 * dt;
  if (go > 0) {
    const push = 46 * Math.min(1, 0.25 + go / 0.2);
    for (let i = 0; i < 3; i++) v[i] += way[i] * push * dt;
  }
  for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
}
/** The hatch stands open: thin vapour spills over the edge. at: the hatch's mouth. slow: seconds between puffs. */
export function breath(s, dt, at, slow = 0.07) {
  if ((s.breath = (s.breath || 0) - dt) > 0) return;
  s.breath = slow;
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
