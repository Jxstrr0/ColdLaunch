// What each bang, splash and trail is made of. The smoke itself is smoke.js, and anything that shines is glow.js.
import * as T from 'three';
import { scene, mesh, cyl, rv, dark, red } from './kit.js';
import { muzzle, coast } from './coast.js';
import { heightAt } from './sea.js';
import { land } from '../sim/land.js';
import * as smoke from './smoke.js';
import * as glow from './glow.js';
import * as flame from './flame.js';
import { look } from '../quality.js';
export { ready, load } from './smoke.js';
const { emit, lamp } = smoke,
  { flash, spark } = glow,
  O = new T.Object3D(),
  C = new T.Color(),
  V = new T.Vector3(),
  R = Math.random,
  up = (a, b) => a + R() * (b - a);
// The ground under a spot, or the water where there is none. wet: is it water?
const under = (x, z) => (coast ? land(coast, x, z) : -20),
  wet = (x, z) => under(x, z) < 0,
  floorOf = (x, z) => Math.max(0.2, under(x, z));
export { wet, floorOf };

/** A plain puff of smoke, for anything that only needs one. */
export const puff = (x, y, z, r, life, c = '#f3efe4', to = '#cfc8b8', v, grow = 2.2) => emit({ x, y, z, r, life, c, to, v, grow });

// Flying bits: scorched plate, bent struts and clods of earth. Dark against the fire, a few of them glowing at the edges.
// They tumble and bounce, and the big ones trail smoke. No two are the same shape, because each is stretched its own way.
const NB = 200,
  bits = new T.InstancedMesh(
    (() => {
      // A crumpled lump, flat enough to pass for plate when it is squashed.
      const g = new T.BoxGeometry(1, 1, 1, 2, 1, 2),
        p = g.attributes.position,
        dent = (x, y, z) => 0.17 * Math.sin(x * 9.1 + y * 5.3 + z * 7.7);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        p.setXYZ(i, x * (z > 0 ? 1 : 0.6) + dent(x, y, z), y * (x > 0 ? 0.55 : 1) + dent(z, x, y) + x * x * 0.7, z + x * 0.3 + dent(y, z, x));
      }
      return g;
    })(),
    new T.MeshStandardMaterial({ roughness: 0.85, side: T.DoubleSide, flatShading: true }),
    NB,
  ),
  B = [...Array(NB)].map(() => ({ l: 0, c: new T.Color(), k: [1, 1, 1] })),
  SOOT = new T.Color('#15130f'),
  // plate, strut, lump: how long, thick and wide
  SHAPES = [[1, 0.1, 0.75], [1.7, 0.13, 0.16], [0.8, 0.55, 0.65]];
bits.frustumCulled = false;
bits.castShadow = true;
scene.add(bits);
for (let i = 0; i < NB; i++) bits.setColorAt(i, C.set('#fff'));
let bi = 0;
/** One piece. s: size in metres. hot: seconds or so that it glows. shape: 0 plate, 1 strut, 2 lump. */
export function chunk(x, y, z, s, c, v, hot = 0, shape = (R() * 2) | 0) {
  const p = B[bi];
  Object.assign(p, { x, y, z, s, l: up(3.6, 5), vx: v[0], vy: v[1], vz: v[2], r: R() * 6, q: R() * 6, w: rv(18), hot, tx: undefined, left: 0 });
  for (let i = 0; i < 3; i++) p.k[i] = SHAPES[shape][i] * up(0.7, 1.35);
  p.c.set(c);
  bi = (bi + 1) % NB;
}
/** The same, out of a fire, so it is scorched nearly black. */
const scrap = (x, y, z, s, c, v, hot, shape) => chunk(x, y, z, s, C.set(c).lerp(SOOT, up(0.6, 0.92)), v, hot, shape);

const FIRE = { film: 'burst', c: '#4a423b', to: '#6d665d', cover: 0.95, spin: 0.25 };
/**
 * Something blows up. k: 1 is a missile, 2 a building. cols: the colours of what flies off.
 * A flash, a rolling fireball, sparks, plates, then a dark cloud that climbs and leans down the wind.
 */
export function blast(x, y, z, k = 1, cols = ['#8a887a', '#66704f', '#b8321f']) {
  const g = floorOf(x, z),
    low = y - g < 9 * k,
    sea = wet(x, z),
    n = v => Math.max(1, Math.round(v)),
    lots = look.film ? 1 : 0.6; // a phone gets fewer puffs, as each one laid over another costs it time
  flash(x, y, z, 34 * k, 0.16, '#ffd9a0', 5);
  flash(x, y, z, 15 * k, 0.5, '#ff9a4a', 2.5);
  lamp(x, y + 3 * k, z, 9, 60 * k, 1.1);
  const way = R() * 6.28,
    floor = low ? g : -999,
    whole = low && smoke.has.blaze;
  if (whole) {
    lamp(x, y + 10 * k, z, 6.5, 75 * k, 2.3); // it burns for longer than the small ones, and lights the ground all the while
    // The whole of it in one piece, filmed from a real one worked out in 3D, with a few smaller balls rolling about its foot for depth.
    emit({ film: 'blaze', up: true, c: '#37302a', to: '#565049', cover: 0.97, x, y: g - 0.5, z, r: 15.5 * k * up(0.93, 1.07), lean: rv(0.16), grow: 0.14, life: 3.8 + 0.5 * k, heat: 1.1, rise: 0.5 * k, drag: 1, floor: g });
    for (let i = 0; i < n(3.4 * lots * Math.min(1.5, k)); i++) {
      const a = way + i * 2.1 + rv(0.8),
        d = up(3, 6) * k;
      emit({ ...FIRE, x: x + Math.cos(a) * d, y: g + up(1.5, 3) * k, z: z + Math.sin(a) * d, v: [Math.cos(a) * 13 * k, up(1, 6) * k, Math.sin(a) * 13 * k], r: up(2.2, 3.4) * k, grow: up(0.7, 1), life: up(2, 2.6), heat: up(1.1, 1.25), cover: 0.7, rise: up(3, 6) * k, drag: 2.2, wait: R() * 0.12, turn: rv(3), floor });
    }
  } else {
    // The fireball: a big one, another that boils up out of it to one side, and smaller ones of every size that catch after.
    emit({ ...FIRE, x, y: y + 2.5 * k, z, r: 8.5 * k, grow: 0.75, life: 1.7 + 0.35 * k, heat: 1.2, rise: 3.5 * k, turn: rv(0.7), floor });
    emit({ ...FIRE, x: x + Math.cos(way) * 3 * k, y: y + 6 * k, z: z + Math.sin(way) * 3 * k, v: [Math.cos(way) * 7 * k, 9 * k, Math.sin(way) * 7 * k], r: 6.6 * k, grow: 0.95, life: 1.8 + 0.3 * k, heat: 1.15, rise: 5 * k, drag: 1.5, wait: 0.07, turn: rv(1), floor });
    for (let i = 0; i < n(5.5 * lots * Math.min(1.3, k)); i++) {
      const a = way + 1 + i * 2.4 + rv(0.9),
        q = R(),
        d = (2.5 + q * 7) * k;
      emit({ ...FIRE, x: x + Math.cos(a) * d, y: y + up(-1, 5) * k, z: z + Math.sin(a) * d, v: [Math.cos(a) * (7 + q * 9) * k, up(2, 14) * k, Math.sin(a) * (7 + q * 9) * k], r: (5.6 - q * 3.2) * k * up(0.85, 1.15), grow: up(0.6, 1), life: up(1, 2.2), heat: up(0.9, 1.1), rise: up(2, 5) * k, drag: 2.2, wait: q * 0.16 + R() * 0.14, turn: rv(3), floor });
    }
  }
  // The cloud it leaves: a stem that is drawn up, and a head that rolls out on top of it. Behind a whole one it only
  // takes over as that thins, so it is as wide from the start.
  for (let i = 0; i < n(6 * lots * k); i++) {
    const h = i / (6 * lots * k),
      out = whole ? 15 : h > 0.6 ? 9 : 5;
    emit({ x: x + rv(out * k), y: y + (whole ? 9 + h * 15 : 2 + h * 12) * k, z: z + rv(out * k), v: [rv(out * 1.3 * k), (6 + h * (whole ? 4 : 13)) * k, rv(out * 1.3 * k)], r: up(3, 4.2) * (1 + h * 0.45) * (whole ? 1.5 : 1) * k, grow: 1.5, life: up(3.8, 6.4), c: '#25211e', to: '#6a655e', cover: whole ? 0.6 : 0.8, rise: 2.6 * k, drag: 1, wait: (whole ? 2.2 : 0.6) + h * 0.5 + R() * 0.4, floor });
  }
  if (low && sea) splash(x, z, 0.8 + k * 0.5, true);
  else if (low) {
    // Earth thrown up in spouts, higher on one side than the other.
    for (let i = 0; i < n(5 * lots * k); i++) {
      const a = R() * 6.28,
        d = up(2, 8) * k;
      emit({ film: 'spray', up: true, lean: rv(0.5), x: x + Math.cos(a) * d, y: g - 0.5, z: z + Math.sin(a) * d, v: [Math.cos(a) * 5, 0, Math.sin(a) * 5], r: up(3, 5.2) * k * (1 + 0.35 * Math.cos(a - way)), grow: 0.3, life: up(1.3, 2.2), c: '#4b4132', to: '#85795f', cover: 0.9, drag: 1, from: up(1, 4), wait: 0.02 + R() * 0.1, floor: g });
    }
    // The shock running out along the ground, lifting a thin skirt of dust, and the thick dust rolling after it.
    for (let i = 0; i < n(13 * lots * k); i++) {
      const a = (i / n(13 * lots * k)) * 6.28 + rv(0.3),
        s = up(66, 84) * Math.sqrt(k);
      emit({ x: x + Math.cos(a) * 5 * k, y: g + 0.8 * k, z: z + Math.sin(a) * 5 * k, v: [Math.cos(a) * s, 0, Math.sin(a) * s], r: up(0.9, 1.5) * k, grow: 2.4, life: up(0.9, 1.5), c: '#b5a88c', to: '#c4bba6', cover: 0.4, drag: 2.5, floor: g });
    }
    for (let i = 0; i < n(8 * lots * k); i++) {
      const a = (i / n(8 * lots * k)) * 6.28 + rv(0.6),
        s = up(16, 42) * Math.sqrt(k);
      emit({ x: x + Math.cos(a) * 3 * k, y: g + 1.5 * k, z: z + Math.sin(a) * 3 * k, v: [Math.cos(a) * s, up(1, 9), Math.sin(a) * s], r: up(1.7, 3.3) * k, grow: 2.3, life: up(2, 4), c: '#a3957a', to: '#b9b09c', cover: 0.62, drag: 2.4, floor: g });
    }
  }
  for (let i = 0; i < 26 * Math.min(1.7, k); i++) {
    const a = R() * 6.28,
      e = up(-0.1, 1.4),
      s = up(22, 78) * Math.sqrt(k);
    spark(x, y, z, [Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s], up(0.5, 1.7), up(0.08, 0.2) * Math.sqrt(k), R() < 0.3 ? '#ffcf80' : '#ff8a2c', 2.6);
  }
  // What was standing there: mostly small, thrown up and out in a cone, fastest at the top.
  for (let i = 0; i < 26 * lots * Math.min(1.7, k); i++) {
    const a = R() * 6.28,
      e = up(0.25, 1.45),
      s = up(16, 62) * Math.sqrt(k);
    scrap(x + rv(4 * k), y + R() * 2 * k, z + rv(4 * k), (0.25 + 1.1 * R() ** 3) * Math.min(k, 1.5), cols[i % cols.length], [Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s], R() < 0.3 ? up(0.4, 1.4) : 0);
  }
  // and the ground it stood on, in clods
  if (low && !sea)
    for (let i = 0; i < 22 * lots * Math.min(1.6, k); i++) {
      const a = R() * 6.28,
        s = up(5, 24) * Math.sqrt(k);
      chunk(x + Math.cos(a) * 3 * k, g + 0.5, z + Math.sin(a) * 3 * k, (0.2 + 0.7 * R() ** 2) * Math.min(k, 1.5), i % 3 ? '#4a3f30' : '#6a5d47', [Math.cos(a) * s, up(14, 40) * Math.sqrt(k), Math.sin(a) * s], 0, 2);
    }
  // A few big burning pieces go high, each drawing its own arc of smoke.
  for (let i = 0; i < n(3 * k); i++) {
    const a = way + i * 2.1 + rv(0.8),
      s = up(24, 50) * Math.sqrt(k);
    scrap(x, y + 2 * k, z, up(1.1, 1.7) * Math.min(k, 1.4), cols[0], [Math.cos(a) * s, up(18, 38) * Math.sqrt(k), Math.sin(a) * s], up(2, 3));
  }
}
/**
 * A ship is hit in the side. yaw: the way the missile was going. Fire comes back out of the hole it made, a wall of water
 * goes up along the hull, and more of it bursts up through the deck a moment later. What burns after that is world/ships.js.
 */
export function strike(x, y, z, yaw, k = 1.5) {
  const cx = Math.cos(yaw),
    cz = Math.sin(yaw);
  blast(x, y, z, k, ['#8d999b', '#5c6668', '#2b3130']);
  for (let i = 0; i < 4; i++) emit({ ...FIRE, x: x - cx * 3, y: y + 1, z: z - cz * 3, v: [-cx * up(18, 44) + rv(12), up(2, 14), -cz * up(18, 44) + rv(12)], r: up(3, 4.6) * k, grow: 0.9, life: up(1.1, 1.8), heat: 1.15, rise: 5, drag: 2.2, wait: 0.03 + R() * 0.08, turn: rv(2), floor: 0.5 });
  for (const a of [-1.6, -0.7, 0.7, 1.6]) splash(x - cx * 5 - cz * a * 9, z - cz * 5 + cx * a * 9, k * up(0.7, 1), true);
  // up through the deck, on the far side of the hole
  for (let i = 0; i < 6; i++) emit({ ...FIRE, x: x + cx * up(3, 9), y: y + 4 + i, z: z + cz * up(3, 9), v: [rv(8), up(16, 34), rv(8)], r: up(2.4, 4) * k, grow: 1, life: up(1.2, 1.9), heat: 1.15, rise: 9, drag: 1.9, wait: 0.12 + i * 0.05, turn: rv(1.6) });
}
/**
 * Your own ship is hit while you stand on her deck, looking the other way: fire lights everything from that side, then
 * smoke, spray and torn plate blow across in front of you. at: where she was hit. cam: your eye.
 */
export function shock(at, cam) {
  const e = cam.matrixWorld.elements,
    s = (at.x - e[12]) * e[0] + (at.z - e[14]) * e[2] < 0 ? -1 : 1, // which side of you it is
    // ahead, to that side, and up, in metres
    put = (a, b, c) => [e[12] - e[8] * a + e[0] * b * s, e[13] - e[9] * a + e[1] * b * s + c, e[14] - e[10] * a + e[2] * b * s],
    go = (b, c) => [-e[0] * b * s, c, -e[2] * b * s];
  let [x, y, z] = put(9, 13, 2);
  flash(x, y, z, 26, 0.22, '#ffb469', 2.2);
  lamp(x, y, z, 7, 42, 0.9);
  for (let i = 0; i < 9; i++) {
    [x, y, z] = put(up(17, 30), up(12, 24), up(-5, 5));
    const hot = i < 3;
    emit({ ...(hot ? FIRE : { c: '#2b2623', to: '#7b756c' }), x, y, z, v: go(up(9, 22), up(1, 7)), r: up(1.9, 3.3), grow: 1.5, life: up(1.1, 2.1), heat: hot ? 1.1 : 0, cover: 0.62, drag: 1.1, wait: hot ? 0 : R() * 0.35 });
  }
  for (let i = 0; i < 5; i++) {
    [x, y, z] = put(up(14, 24), up(8, 20), up(-7, -2));
    emit({ x, y, z, v: go(up(8, 22), up(6, 13)), r: up(1.4, 2.6), grow: 2, life: up(1, 1.8), c: '#e6ecec', to: '#cfd9da', cover: 0.45, drag: 1.4, wait: 0.15 + R() * 0.3 });
  }
  for (let i = 0; i < 16; i++) {
    [x, y, z] = put(up(8, 20), up(6, 14), up(-2, 5));
    if (i < 5) scrap(x, y, z, up(0.25, 0.7), i % 2 ? '#7f8f90' : '#7c3f2e', go(up(14, 40), up(4, 18)), up(0.6, 1.5));
    else spark(x, y, z, go(up(20, 55), up(-4, 16)), up(0.4, 1), 0.07);
  }
}
/**
 * A missile stopped in the air. v: how it was going. The fire is carried on the way it was flying, and burning wreckage
 * falls out of it into the sea.
 */
export function burst(x, y, z, v, k = 1, cols) {
  const on = (s, spread) => [v[0] * s + rv(spread), v[1] * s + rv(spread), v[2] * s + rv(spread)];
  flash(x, y, z, 30 * k, 0.14, '#ffe0ae', 5);
  flash(x, y, z, 12 * k, 0.45, '#ff9a4a', 2.5);
  lamp(x, y, z, 9, 75 * k, 0.9);
  emit({ ...FIRE, x, y, z, v: on(0.2, 4), r: 6.5 * k, grow: 0.8, life: 1.7, heat: 1.2, rise: 2, drag: 1.6, turn: rv(3) });
  for (let i = 0; i < 4; i++) emit({ ...FIRE, x: x + rv(5 * k), y: y + rv(4 * k), z: z + rv(5 * k), v: on(0.12 + i * 0.12, 16), r: up(2.6, 4.2) * k, grow: 0.9, life: up(1, 1.7), heat: 1.05, rise: 2, drag: 1.8, wait: i * 0.03, turn: rv(3) });
  for (let i = 0; i < 5; i++) emit({ x: x + rv(6 * k), y: y + rv(5 * k), z: z + rv(6 * k), v: on(0.1 + i * 0.09, 9), r: up(2.6, 3.8) * k, grow: 1.8, life: up(3.4, 5.5), c: '#2a2623', to: '#77726a', cover: 0.75, rise: 1.5, drag: 1.3, wait: 0.35 + R() * 0.4 });
  // a shell of splinters, all the same speed, which is what makes it read as a warhead
  for (let i = 0; i < 34; i++) {
    const a = R() * 6.28,
      e = rv(3.1),
      s = up(52, 70) * Math.sqrt(k);
    spark(x, y, z, [Math.cos(a) * Math.cos(e) * s + v[0] * 0.25, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s + v[2] * 0.25], up(0.35, 0.8), 0.13, i % 3 ? '#ffb055' : '#ffe0a0', 2.4);
  }
  for (let i = 0; i < 12; i++) scrap(x, y, z, up(0.4, 1.3) * k, cols[i % cols.length], [v[0] * up(0.2, 0.6) + rv(44), up(0, 26), v[2] * up(0.2, 0.6) + rv(44)], i < 4 ? up(2, 3) : R() * 1.2);
}
/** A small sharp burst in the air, as a gun's shell makes: a wink of fire and a dark ball of smoke. */
export function flak(x, y, z, k = 1) {
  flash(x, y, z, 5 * k, 0.12, '#ffce80', 4);
  emit({ ...FIRE, x, y, z, r: 1.7 * k, grow: 0.5, life: 0.7, heat: 0.9, cover: 0.8 });
  emit({ x, y, z, r: 1.5 * k, grow: 1.6, life: up(1.6, 2.8), c: '#2c2927', to: '#77736d', cover: 0.75, from: 10, wait: 0.1 });
}
/** One burning flare, thrown out to draw a missile away. */
export function flare(x, y, z, v) {
  spark(x, y, z, v, up(1.6, 2.6), 0.5, '#ffd9a0', 6);
  emit({ x, y, z, v, r: 0.5, grow: 3, life: up(1.4, 2.4), c: '#efeae0', to: '#c9c4b9', cover: 0.5, drag: 1.4 });
  lamp(x, y, z, 1.5, 20, 1);
}
/** Hot bits off something a shell has hit. */
export function sparks(x, y, z, v = [0, 0, 0], n = 10) {
  flash(x, y, z, 3.2, 0.1, '#ffe2a8', 4);
  for (let i = 0; i < n; i++) spark(x, y, z, [v[0] + rv(56), v[1] + rv(48) + 6, v[2] + rv(56)], up(0.25, 0.7), 0.1);
}

// Foam left where something hit the water. The sea draws it: x, z, how old, how big.
export const rings = [];
/** Something hits the water. k: 1 is a shell, 2 a missile. dirty: with smoke and fire in it, so less white. */
export function splash(x, z, k = 1, dirty = false) {
  const y = heightAt(x, z) - 0.4,
    col = { film: 'spray', up: true, c: '#e9efee', to: '#dbe4e4', drag: 1, floor: y };
  rings.push({ x, z, t: 0, k });
  if (rings.length > 6) rings.shift();
  if (!dirty) emit({ ...col, x, y, z, r: 5.6 * k, grow: 0.12, life: 1.5 + 0.35 * k, cover: 0.95 });
  for (let i = 0; i < 2 + k; i++) {
    const a = R() * 6.28;
    emit({ ...col, x: x + Math.cos(a) * 1.9 * k, y, z: z + Math.sin(a) * 1.9 * k, v: [Math.cos(a) * 2, 0, Math.sin(a) * 2], r: up(2.4, 4) * k, grow: 0.25, life: up(1, 1.5) + 0.2 * k, cover: 0.85, wait: R() * 0.12 });
  }
  // Mist that hangs after the water has fallen back.
  for (let i = 0; i < 4 + 2 * k; i++) {
    const a = R() * 6.28;
    emit({ x: x + rv(2 * k), y: y + up(0.5, 3.5) * k, z: z + rv(2 * k), v: [Math.cos(a) * 7 * k, up(1, 5) * k, Math.sin(a) * 7 * k], r: up(1.1, 1.8) * k, grow: 1.8, life: up(1.5, 2.8), c: '#e6ecec', to: '#cfd9da', cover: 0.4, drag: 2.2, wait: 0.15, floor: y });
  }
}
/** A little spout: a gun shell falling in the sea. */
export function spout(x, z) {
  const y = heightAt(x, z) - 0.2;
  emit({ film: 'spray', up: true, c: '#e9efee', x, y, z, r: up(1.6, 2.6), grow: 0.1, life: up(0.7, 1), cover: 0.9, floor: y });
}

/**
 * Smoke laid behind something moving, by distance, so it is unbroken however fast it goes or long the frame was.
 * s: keeps where it had got to, one object for each trail. x, y, z: where the smoke starts now. gap: metres between puffs.
 * make: (x, y, z, i) => what to emit there.
 */
export function trail(s, x, y, z, gap, make) {
  if (s.tx !== undefined) {
    const dx = x - s.tx,
      dy = y - s.ty,
      dz = z - s.tz,
      d = Math.hypot(dx, dy, dz);
    if (d < 80) {
      let q = gap - (s.left || 0);
      for (; q <= d; q += gap) make(s.tx + (dx * q) / d, s.ty + (dy * q) / d, s.tz + (dz * q) / d);
      s.left = d - (q - gap);
    }
  }
  s.tx = x;
  s.ty = y;
  s.tz = z;
}
/** The smoke an engine leaves. hard: 0 is a clean one, 1 a rocket cruising, 2 a booster flat out. back: which way it blows, times its speed. size: 1 is a small missile. */
export function exhaust(s, x, y, z, hard, back = [0, 0, 0], size = 1) {
  const far = V.set(x, y, z).distanceTo(eye) > 500 ? 2 : 1; // from far off, fewer and bigger ones look the same
  trail(s, x, y, z, (hard > 1.4 ? 1.9 : 2.7) * far * size, (x, y, z) =>
    emit({
      x: x + rv(0.5),
      y: y + rv(0.5),
      z: z + rv(0.5),
      v: [back[0] + rv(4), back[1] + rv(4), back[2] + rv(4)],
      r: (hard > 1.4 ? up(1, 2) : (0.4 + 0.35 * hard) * up(0.8, 1.4)) * Math.sqrt(far) * size,
      grow: hard > 1.4 ? 2.6 : 3.2,
      life: hard > 1.4 ? up(3.6, 6) : up(2, 3.2),
      c: hard > 1.4 ? '#efeae0' : '#e8e5de',
      to: '#bdb8ae',
      cover: hard > 1.4 ? 0.9 : 0.12 + 0.34 * hard,
      drag: 2,
      from: 11 + R() * 9,
      floor: 0.2,
      keep: true,
    }),
  );
}
/** Spray torn off the water by something quick and low. */
export function skim(s, x, z, yaw, v, high) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    k = Math.max(0, 1 - high / 22);
  trail(s, x - cy * 7, 0, z - sy * 7, 5, (x, _, z) => {
    for (const q of [-1, 1])
      emit({ x: x - sy * q * 2.4, y: heightAt(x, z) + 0.3, z: z + cy * q * 2.4, v: [cy * v * 0.16 - sy * q * 8, up(2, 6) * k + 1, sy * v * 0.16 + cy * q * 8], r: 0.7 + k * 0.5, grow: 2.2, life: up(0.7, 1.2), c: '#e9f0f0', to: '#cfdcdc', cover: 0.2 + 0.4 * k, drag: 3, floor: 0 });
  });
}
/** A fire that keeps burning. Call it every frame. size: 1 is a building. fierce: 1 at first, falling to 0 as it burns down. */
export function pyre(s, dt, x, y, z, size, fierce) {
  if (dt < 0.002) return;
  const near = V.set(x, y, z).distanceTo(eye) < 700,
    fire = fierce > 0.12;
  // the light it throws up the ship or the wall behind it, wavering as fire does
  s.glow = (s.glow ?? 1) + (up(0.6, 1.4) - (s.glow ?? 1)) * Math.min(1, dt * 14);
  // and set a little towards you, or the walls round it would hide it
  V.subVectors(eye, V).setY(0).setLength(9 * size);
  if (fire) lamp(x + V.x, y + 7 * size, z + V.z, 2.3 * s.glow * Math.sqrt(fierce), 44 * size);
  for (s.lick = (s.lick || 0) - dt; fire && near && s.lick < 0; s.lick += 0.11)
    emit({ ...FIRE, x: x + rv(8 * size), y: y + up(0.5, 2) * size, z: z + rv(8 * size), v: [0, 5, 0], r: up(2, 3.8) * size * (0.45 + 0.55 * fierce), grow: 0.8, life: up(0.9, 1.4), heat: 1.3, rise: 9 * size, turn: rv(0.6), from: up(1, 4), cover: 0.55 });
  if (fire && near && R() < dt * 5 * fierce) spark(x + rv(8 * size), y + 3, z + rv(8 * size), [rv(6) - 4, up(12, 24), rv(6) - 3], up(0.8, 1.8), 0.09, '#ff8a30', 4);
  // The column: black at the foot, greyer and wider as it climbs away down the wind.
  for (s.plume = (s.plume || 0) - dt; s.plume < 0; s.plume += near ? 0.2 : 0.34)
    emit({ x: x + rv(5 * size), y: y + 4 * size, z: z + rv(5 * size), v: [rv(3), 9 * size, rv(3)], r: up(2.2, 3.2) * size, grow: 3.4, life: up(6.5, 9), c: '#1b1816', to: '#5c5751', cover: 0.35 + 0.5 * fierce, rise: 7.5 * Math.sqrt(size), drag: 0.8, spin: 0.3, keep: true });
}

/** A fire reaches something that burns: a tower of flame, rolling over into black smoke. No bang in it, and nothing thrown about. k: 1 is a small ship's. */
export function flareUp(x, y, z, k = 1) {
  lamp(x, y + 8 * k, z, 8, 75 * k, 2.6);
  flash(x, y + 3 * k, z, 20 * k, 0.5, '#ff9a4a', 1.6);
  for (let i = 0; i < 13; i++) {
    const h = i / 13;
    emit({ ...FIRE, x: x + rv(5 * k), y: y + h * 5 * k, z: z + rv(5 * k), v: [rv(9 * k), up(15, 21) * k * (0.5 + h), rv(9 * k)], r: up(2.6, 4) * k * (0.8 + h * 0.6), grow: 1, life: up(1.5, 2.3), heat: 1.25, rise: 9 * k, drag: 1.2, wait: h * 0.75, turn: rv(1.4) });
  }
  for (let i = 0; i < 9; i++) emit({ x: x + rv(6 * k), y: y + up(5, 15) * k, z: z + rv(6 * k), v: [rv(7 * k), up(10, 17) * k, rv(7 * k)], r: up(3, 4.6) * k, grow: 1.8, life: up(5, 8), c: '#1d1a18', to: '#5c5751', cover: 0.85, rise: 5 * k, drag: 0.8, wait: up(0.8, 2), keep: true });
  for (let i = 0; i < 26; i++) spark(x + rv(6 * k), y + 3, z + rv(6 * k), [rv(20), up(14, 40), rv(20)], up(0.8, 2.2), 0.1, '#ff8a30', 3.5);
}

// The missiles the shore sends up, and the tracer.
const sams = [...Array(8)].map(() => {
    const g = new T.Group(),
      fire = flame.makeFlame(0.75);
    cyl(g, dark, 0.5, 0.5, 6, 0, 0, 0, 8).rotation.z = -Math.PI / 2;
    mesh(new T.ConeGeometry(0.5, 1.6, 8).rotateZ(-Math.PI / 2), red, g, 3.8, 0, 0);
    fire.group.position.x = -3;
    g.add(fire.group);
    g.visible = false;
    scene.add(g);
    return { g, fire, q: null };
  }),
  NT = 48,
  Tq = [];
// One burst of tracer from a site's guns at a missile.
export function shootAt(f, site) {
  if (!muzzle(site, V)) return;
  const { x, y, z } = V,
    d = Math.hypot(f.x - x, f.y - y, f.z - z),
    t = d / 420,
    c = Math.cos(f.pitch) * f.v * t,
    mx = f.x + Math.cos(f.yaw) * c + rv(16) - x,
    my = f.y + Math.sin(f.pitch) * f.v * t + rv(16) - y,
    mz = f.z + Math.sin(f.yaw) * c + rv(16) - z,
    k = 6 / d; // out of the barrel, not the middle of the gun
  // one in three goes off beside you
  Tq.push({ x, y: y + 1, z, vx: mx / t, vy: my / t, vz: mz / t, l: 1.5, pop: R() < 0.33 ? t * up(0.9, 1.12) : 9 });
  if (Tq.length > NT) Tq.shift();
  flash(x + mx * k, y + 1 + my * k, z + mz * k, 3.4, 0.07, '#ffc873', 4);
  lamp(x + mx * k, y + 2, z + mz * k, 2.5, 12, 0.08);
  if (R() < 0.3) emit({ x: x + mx * k, y: y + 1, z: z + mz * k, r: 0.8, life: 1.6, c: '#cfc9bd', to: '#a8a498', cover: 0.45, grow: 2.5 });
}
/** A tracer round: a hot streak that never gets too thin to see. */
export const tracer = (x, y, z, vx, vy, vz, c = '#ffb640', long = 0.028) => {
  glow.line(x, y, z, x - vx * long, y - vy * long, z - vz * long, 0.3, c, 1.3, 2.4, 5);
};

/** Clear the air, for a cut to another time or place. */
export function sweep() {
  smoke.clear();
  glow.clear();
  for (const p of B) p.l = 0;
  rings.length = Tq.length = 0;
}

let eye = new T.Vector3();
export function tick(dt, clock, flights, cam, high) {
  eye = cam.position;
  flame.tick(clock);
  const inc = flights.flatMap(f => f.inc);
  sams.forEach((s, i) => {
    const { g, fire } = s,
      q = inc[i];
    g.visible = !!q;
    if (!q) return void (s.q = null);
    if (s.q !== q) {
      // just left its rail
      s.q = q;
      s.tx = undefined;
      if (q.t < 0.3)
        for (let n = 0; n < 9; n++) emit({ x: q.x + rv(4), y: q.y - 2, z: q.z + rv(4), v: [rv(26), up(0, 5), rv(26)], r: up(1.4, 2.4), life: up(2.4, 4), c: '#e8e4da', to: '#b9b4a8', floor: floorOf(q.x, q.z) });
    }
    g.position.set(q.x, q.y, q.z);
    g.rotation.set(0, -Math.atan2(q.dz, q.dx), Math.asin(Math.max(-1, Math.min(1, q.dy))), 'YZX');
    g.updateMatrixWorld();
    fire.set(1.5);
    fire.glare(1.5);
    exhaust(s, q.x - q.dx * 6, q.y - q.dy * 6, q.z - q.dz * 6, 1.5, [-q.dx * 14, -q.dy * 14, -q.dz * 14]);
  });
  bits.visible = B.some(p => p.l > 0);
  for (let i = 0; bits.visible && i < NB; i++) {
    const p = B[i];
    if (p.l > 0) {
      p.l -= dt;
      p.vy -= 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.r += p.w * dt;
      const h = under(p.x, p.z);
      if (h < 0 && p.y < 0 && p.vy < 0) {
        // into the sea
        if (p.s > 0.9) spout(p.x, p.z);
        p.l = 0;
      } else if (p.y < h + p.s * 0.2) {
        p.y = h + p.s * 0.2;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.vz *= 0.6;
        p.w *= 0.5;
      }
      if (p.hot > 0 && p.s > 0.8 && Math.abs(p.vy) > 3)
        trail(p, p.x, p.y, p.z, 1.5 * p.s, (x, y, z) => {
          const burning = p.hot > 1.4; // still alight, and not only smoking
          emit({ x, y, z, r: up(0.5, 0.85) * p.s, grow: 2.2, life: up(0.9, 1.7), c: '#3a3430', to: '#8a857c', cover: 0.3 + 0.2 * Math.min(1.5, p.hot), drag: 2.4 });
          if (burning && R() < 0.5) emit({ ...FIRE, x, y, z, r: up(0.6, 1) * p.s, grow: 0.5, life: up(0.25, 0.45), heat: 1.1, from: 2 });
        });
      p.hot -= dt * 0.8;
      O.position.set(p.x, p.y, p.z);
      O.rotation.set(p.r, p.r * 0.7 + p.q, p.r * 0.4);
      O.scale.set(...p.k).multiplyScalar(Math.max(0, p.s * Math.min(1, p.l)));
      const e = Math.min(1, Math.max(0, p.hot));
      C.copy(p.c);
      C.r += e * 1.1;
      C.g += e * e * 0.26;
      bits.setColorAt(i, C);
    } else O.scale.setScalar(0);
    O.updateMatrix();
    bits.setMatrixAt(i, O.matrix);
  }
  bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;
  for (let i = Tq.length; i--; ) {
    const q = Tq[i];
    q.l -= dt;
    q.pop -= dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    if (q.pop < 0) flak(q.x, q.y, q.z, up(0.8, 1.3));
    if (q.pop < 0 || q.l < 0) Tq.splice(i, 1);
    else tracer(q.x, q.y, q.z, q.vx, q.vy, q.vz);
  }
  for (let i = rings.length; i--; ) if ((rings[i].t += dt) > 14) rings.splice(i, 1);
  smoke.tick(dt, cam);
  glow.tick(dt, cam, high);
  lightUp();
}
// The strongest fire also lights the ship and the shore.
const light = new T.PointLight('#ff9a45', 0, 0, 2);
scene.add(light);
function lightUp() {
  const l = smoke.bright[0];
  light.intensity = l ? l.now * l.reach * l.reach * 0.16 : 0;
  if (!l) return;
  light.position.set(l.x, l.y, l.z);
  light.color.copy(l.c);
}
