// A missile you can see. It grows with its parts. Nose is +x.
import * as T from 'three';
import { scene, mesh, box, cyl, std, dark, red, pale } from './kit.js';
import { distant, dress, loadMissile } from './missile-model.js';
import { makeFlame } from './flame.js';
import { cast } from './shed.js';
import { PARTS, kit, sideOf } from '../data/weapons.js';
const white = std('#e4e3d6', { flatShading: false, roughness: 0.45 }),
  steel = std('#8a9691'),
  iron = std('#4b5453'),
  amber = std('#ffc93c', { roughness: 0.1 }),
  black = std('#23292a', { roughness: 0.1 }),
  yellow = std('#d8a02c'),
  ember = std('#d8452b', { roughness: 0.1 }),
  glass = std('#7fd0c4', { roughness: 0.05 }),
  hull = std('#8f9a96', { flatShading: false, roughness: 0.5 }),
  olive = std('#5e6b4a');

// The Eastern build nearest to this one: each part's place in its list says what it is for. Only for the plain shapes.
const plain = b => {
  const K = kit(sideOf(b));
  return K === PARTS ? b : Object.fromEntries(Object.keys(b).map(s => [s, PARTS[s]?.[K[s].findIndex(p => p.id === b[s])]?.id]));
};

// How many metres fit in the height of the picture, at the missile's distance, before it is drawn as one rough shape. It is a few
// dots thick by then.
const FAR = 210;
/** Seconds into its flight that the booster is spent and drops off. Until then the long wings and the intake stay shut. */
export const DROP = 0.9;
const ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2), // swings out a little too far, then settles
  soft = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)),
  hold = (v, k) => Math.max(-k, Math.min(k, v));

// The motors that breathe air, and the kind of fire they make.
const BREATHES = { ram: 'ram', jet: 'jet', cool: 'cool' };

// Makes one missile. In its own metres, nose along +x:
//   group       move and turn this
//   nose, foot  its two ends
//   tail        the back end of whatever burns now. It moves forward when the booster drops, so read it every frame
//   down        the mouth of its hatch, while it stands below it. From low down nobody can see in, and then it isn't drawn
//   engine      what burns now: 'booster', 'rocket', 'jet', 'cool' or 'ram'
//   nozzles     where: [{ x, y, z, r }]. A new list when the booster drops. kicks: the same for the Kick extra's bottles
// What it does: shape(build), fold(k), fly(flight, dt, roll), shed(piece), burn(k), glare(), point(flight, roll), remove(),
// and spread(open, apart) for the workshop.
// It wears the Blender model. The plain shapes below stand in until that has loaded, or for good if it can't.
export function makeMissile(build) {
  const group = new T.Object3D(),
    body = new T.Group(),
    near = new T.Group(), // its parts, when you are close enough to see them
    m = { group, down: null, tail: 0, nose: 0, foot: 0, engine: 'rocket', nozzles: [], kicks: [], shape },
    // Throw away the plain shapes and the flames. The Blender ones are shared, so they stay.
    strip = () => {
      body.traverse(q => (q.isInstancedMesh ? q.dispose() : q.userData.shared || q.geometry?.dispose()));
      near.clear();
      body.clear();
      far = null;
      flame?.free();
      shove?.free();
      shove = null;
    };
  let far = null, // itself in one rough shape, once it has been a long way off
    flame,
    shove, // the Kick extra's own fire
    worn,
    fins = [],
    model = null,
    gone = new Set(), // pieces it has dropped
    packed = false, // it came out of a hatch, so its nose was covered
    kicked = false,
    out = { fins: 1, wings: 1, intake: 1 }, // how far each has opened
    helm = { up: 0, side: 0, roll: 0 }, // how hard it is steering
    was = null, // where it pointed a frame ago
    lit = 0;
  group.rotation.order = 'YZX';
  scene.add(group);
  group.add(body);
  // The renderer asks this of every three.js "level of detail" it meets, for each camera, just before it draws.
  group.isLOD = group.autoUpdate = true;
  group.update = cam => {
    if (!model) return;
    const e = group.matrixWorld.elements,
      c = cam.matrixWorld.elements,
      away = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]),
      busy = out.fins < 1 || out.wings < 1 || out.intake < 1 || (model.boost && !gone.has('booster')) || (packed && model.loose.cover && !gone.has('cover')), // still unfolding
      tall = (2 * away) / cam.projectionMatrix.elements[5] / Math.hypot(e[0], e[1], e[2]), // of the picture, in metres, out where it is
      rough = !busy && tall > FAR;
    if (rough && !far) blur();
    near.visible = !rough && !(m.down && c[13] - m.down.y < 0.15 * Math.hypot(c[12] - m.down.x, c[14] - m.down.z));
    if (far) far.visible = rough;
    flame.rough(tall > FAR / 2);
    shove?.rough(tall > FAR / 2);
  };
  function shape(b) {
    strip();
    worn = b;
    model = dress(b);
    fins = model?.fins || [];
    if (model) {
      for (const o of model.parts) o.traverse(q => (q.userData.shared = true)), near.add(o);
      body.add(near);
      for (const k of gone) model.loose[k]?.removeFromParent();
      const k = b.frame === 'kochan' ? 1.35 : 0.8;
      fire(0, k);
      m.nose = model.nose;
      m.kicks = model.kicks;
      if (m.kicks.length) (shove = makeFlame()), shove.fit(m.kicks, 'booster'), body.add(shove.group);
      engine();
      return pose();
    }
    loadMissile(b.frame).then(ok => ok && worn === b && (shape(b), m.burn(lit)));
    b = plain(b);
    if (b.frame === 'topolka' || b.frame === 'kochan') return bigger(b);
    const long = b.motor === 'long',
      R = b.head === 'heavy' ? 1 : 0.78,
      L = long ? 9.5 : 7,
      tubeX = (g, m, a, c, h, x, y = 0, z = 0) => {
        const q = cyl(g, m, a, c, h, x, y, z, 16);
        q.rotation.z = -Math.PI / 2;
        return q;
      };
    tubeX(body, white, 0.78, 0.78, L, 0);
    tubeX(body, red, 0.8, 0.8, 0.5, L / 2 - 1.2);
    tubeX(body, dark, 0.5, 0.66, 0.7, -L / 2 - 0.3);
    if (long) tubeX(body, steel, 0.82, 0.82, 2.6, -L / 2 + 1.7);
    tubeX(body, b.head === 'heavy' ? dark : white, R, 0.8, 1, L / 2 + 0.5);
    const nose = mesh(
      new T.SphereGeometry(R, 16, 10),
      b.head === 'heavy' ? iron : white,
      body,
      L / 2 + 1,
      0,
      0,
    );
    nose.scale.x = b.head === 'heavy' ? 1.3 : 2;
    const eye = mesh(
      new T.SphereGeometry(0.3, 10, 8),
      b.eye === 'sharp' ? amber : b.eye === 'heat' ? ember : b.eye === 'match' ? glass : black,
      body,
      L / 2 + 1 + R * (b.head === 'heavy' ? 1.2 : 1.8),
      0,
      0,
    );
    const k = b.fins === 'big' || b.fins === 'vane' ? 1.65 : 1;
    for (let i = 0; i < 4; i++)
      for (const [x, s] of [
        [-L / 2 + 0.9, 1],
        [0.8, 0.8],
      ]) {
        const f = new T.Group();
        f.rotation.x = Math.PI / 4 + (i * Math.PI) / 2;
        body.add(f);
        box(f, i % 2 ? white : red, 1.5 * s * k, 1.7 * s * k, 0.1, x, 0.7 + 0.8 * s * k, 0);
      }
    if (b.gadget === 'kick')
      for (const z of [-1, 1]) tubeX(body, yellow, 0.34, 0.34, 3.4, -L / 2 + 2, -0.5, z * 1.05);
    if (b.gadget === 'decoy') box(body, olive, 1.8, 0.7, 1.1, -0.8, -1, 0);
    if (b.gadget === 'link') cyl(body, dark, 0.05, 0.08, 1.3, 0.2, 1.3, 0, 6);
    if (b.gadget === 'hug') {
      const h = mesh(new T.SphereGeometry(0.5, 10, 8), pale, body, 1.6, -0.85, 0);
      h.scale.set(1.6, 0.7, 1);
    }
    fire(L, 1);
  }
  // What burns now: the booster while it has one, then its own motor.
  function engine() {
    const { kind, tail, nozzles } = (!gone.has('booster') && model.boost) || model.engine;
    m.engine = model.boost && !gone.has('booster') ? 'booster' : kind === 'rocket' || worn.motor === 'cool' ? BREATHES[worn.motor] || kind : kind;
    m.tail = m.foot = tail;
    m.nozzles = nozzles;
    flame.fit(nozzles, m.engine);
  }
  function fire(L, k) {
    flame = makeFlame(k, BREATHES[worn.motor]);
    flame.group.position.x = -L / 2 - 0.6;
    body.add(flame.group);
    m.tail = m.foot = -L / 2 - 1;
    m.nose = L / 2 + 2;
    m.nozzles = [{ x: m.tail, y: 0, z: 0, r: 0.5 * k }];
  }
  // The two later missiles. Topolka is long and slim with folding wings. Kochan is as big as a small aircraft, with an air
  // intake in its nose and swept wings. Only the shape hints at anything: the parts are game parts.
  function bigger(b) {
    const kochan = b.frame === 'kochan',
      ram = b.motor === 'ram',
      L = kochan ? 13 : 10.5,
      R = kochan ? 1.25 : 0.72,
      skin = kochan ? hull : white,
      tube = (mat, r0, r1, h, x, y = 0, z = 0) => {
        const q = cyl(body, mat, r0, r1, h, x, y, z, 18);
        q.rotation.z = -Math.PI / 2;
        return q;
      };
    tube(skin, R, R, L, 0);
    for (const x of [L * 0.18, -L * 0.22]) tube(dark, R * 1.01, R * 1.01, 0.12, x); // where the sections join
    tube(red, R * 1.02, R * 1.02, 0.45, L / 2 - 1.6);
    tube(dark, R * 0.66, R * 0.9, 0.9, -L / 2 - 0.4);
    if (b.motor === 'long') tube(steel, R * 1.05, R * 1.05, 3, -L / 2 + 2);
    // Nose: a cone standing in an intake for Kochan, a plain rounded one for Topolka. Heavy warheads show as a dark collar.
    if (b.head === 'heavy' || b.head === 'deep') tube(iron, R * 1.03, R * 1.03, b.head === 'deep' ? 2.4 : 1.2, L / 2 - 3);
    if (kochan) {
      tube(iron, R * 0.86, R, 1.1, L / 2 + 0.5);
      tube(dark, R * 0.8, R * 0.8, 0.1, L / 2 + 1.06);
      const c = mesh(new T.ConeGeometry(R * 0.62, ram ? 3.4 : 2.4, 16), steel, body, L / 2 + (ram ? 2.4 : 1.9), 0, 0);
      c.rotation.z = -Math.PI / 2;
    } else {
      const n = mesh(new T.SphereGeometry(R, 16, 10), white, body, L / 2, 0, 0);
      n.scale.x = 2.1;
    }
    const nose = L / 2 + (kochan ? (ram ? 4 : 3.05) : R * 2);
    mesh(new T.SphereGeometry(kochan ? 0.24 : 0.28, 10, 8), b.eye === 'old' ? black : b.eye === 'heat' ? ember : b.eye === 'match' ? glass : amber, body, nose, 0, 0);
    // Wings, swept back, and a cross of tail fins.
    const wing = (x, span, chord, sweep, turn, mat) => {
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.lineTo(-sweep, span);
      s.lineTo(-sweep - chord * 0.45, span);
      s.lineTo(-chord, 0);
      const g = new T.Group(),
        w = mesh(new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), mat, g, x, R * 0.9, -0.05);
      g.rotation.x = turn;
      body.add(g);
      return w;
    };
    for (const a of [-1, 1]) wing(kochan ? 1.6 : 0.9, kochan ? 2.7 : 2.9, kochan ? 4.4 : 1.1, kochan ? 3 : 0.5, (a * Math.PI) / 2, skin);
    const big = b.fins === 'big' ? 1.45 : 1;
    for (let i = 0; i < 4; i++) wing(-L / 2 + 1.9, (kochan ? 1.7 : 1.15) * big, (kochan ? 2 : 1.4) * big, 0.8, Math.PI / 4 + (i * Math.PI) / 2, i % 2 ? skin : red);
    if (b.fins === 'vane') for (let i = 0; i < 4; i++) wing(-L / 2 - 0.5, 0.2, 0.9, 0, (i * Math.PI) / 2, iron);
    if (b.gadget === 'kick') for (const z of [-1, 1]) tube(yellow, 0.36, 0.36, 3.6, -L / 2 + 2.6, -R * 0.75, z * R * 0.95);
    if (b.gadget === 'decoy') box(body, olive, 2, 0.7, 1.1, -1.6, -R - 0.15, 0);
    if (b.gadget === 'hug') mesh(new T.SphereGeometry(0.5, 10, 8), pale, body, 2.4, -R, 0).scale.set(1.8, 0.7, 1);
    if (b.gadget === 'link') cyl(body, dark, 0.05, 0.09, 1.4, 0.4, R + 0.6, 0, 6);
    if (b.brain === 'pack') box(body, amber, 1.2, 0.12, 0.35, 2.6, R, 0); // the small light the others look for
    fire(L, kochan ? 1.7 : 1.1);
  }
  // Make the rough shape of it, flying straight.
  function blur() {
    const was = helm;
    helm = { up: 0, side: 0, roll: 0 };
    pose();
    near.updateWorldMatrix(true, true);
    far = distant(model.key + [...gone].sort(), near);
    far.userData.shared = true;
    body.add(far);
    far.updateWorldMatrix(false, false);
    helm = was;
    pose();
  }
  // Put everything that moves where it should be.
  function pose() {
    for (const { o, axis, angle, when, tuck = 0.45, turns } of fins) {
      const k = 1 - out[when];
      o.rotation[axis] = angle * k;
      if (axis === 'x') o.scale.y = 1 - tuck * Math.max(0, k); // tucks the tips in, so big fins fit too
      if (turns) o.rotation.y = hold(helm.up * turns.up + helm.side * turns.side + helm.roll, 0.42) * out.fins;
    }
    for (const g of model?.gangs || []) g.place();
    if (model?.loose.cover) model.loose.cover.visible = packed;
  }
  /** Packed for its hatch: 1 is folded up, 0 has its fins out. The wings stay in until the booster has gone. */
  m.fold = k => {
    packed = true;
    out.fins = 1 - k;
    out.wings = out.intake = model?.boost && !gone.has('booster') ? 0 : 1 - k;
    pose();
  };
  /** On show in the workshop: open 0 is folded, 1 has everything out. apart: metres to slide the booster back, off the motor. */
  m.spread = (open, apart = 0) => {
    out.fins = ease(open * 1.8);
    out.wings = ease((open - 0.2) * 1.8);
    out.intake = ease((open - 0.45) * 1.8);
    pose();
    const o = model?.loose.booster;
    if (o) o.position.x = (o.userData.home ??= o.position.x) - apart;
    return model ? model.engine.tail : m.tail; // where its own motor ends
  };
  /** In the air: f.t seconds into its flight. Drops what is spent, opens the wings and the intake, and works the fins. */
  m.fly = (f, dt, roll = 0) => {
    const since = f.t - DROP,
      c = Math.cos(f.pitch) * f.v,
      speed = [Math.cos(f.yaw) * c, Math.sin(f.pitch) * f.v, Math.sin(f.yaw) * c],
      late = !(dt > 0) || since > 0.4; // joined it halfway, in a replay, so what has gone has gone
    m.shed('cover', late, speed);
    if (since > 0) m.shed('booster', late, speed);
    if (f.kick > 0) kicked = true;
    else if (kicked || f.spent) m.shed('kick', !kicked, speed);
    out.fins = 1;
    if (!model?.boost) out.wings = out.intake = 1;
    else (out.wings = ease((since - 0.1) / 0.45)), (out.intake = ease((since - 0.4) / 0.35));
    if (was && dt > 0) {
      const turn = Math.atan2(Math.sin(f.yaw - was.yaw), Math.cos(f.yaw - was.yaw)) / dt;
      helm.up = soft(helm.up, hold((was.pitch - f.pitch) / dt, 1) * 0.55, 14, dt);
      helm.side = soft(helm.side, hold(turn, 1) * 0.5, 14, dt);
      helm.roll = soft(helm.roll, hold((roll - was.roll) / dt, 2) * 0.14, 14, dt);
    }
    was = { yaw: f.yaw, pitch: f.pitch, roll };
    pose();
  };
  /** Let go of a piece: 'booster', 'cover' or 'kick'. It tumbles away behind, or is simply gone if quiet. speed: how fast the missile goes, [x, y, z]. */
  m.shed = (name, quiet = false, speed = [0, 0, 0]) => {
    const o = model?.loose[name];
    if (!o || gone.has(name)) return;
    gone.add(name);
    if (!quiet && group.visible && o.visible) cast(name, o, group, speed, name === 'booster' ? model.boost : null);
    o.removeFromParent();
    far?.removeFromParent();
    far = null;
    if (name === 'booster') engine();
  };
  // How hard the motor burns: 0 is out.
  m.burn = k => {
    lit = k;
    // a booster goes flat out until it drops, and the bottles of the Kick do the rest
    flame.set(k > 0 && m.engine === 'booster' ? Math.max(k, 1.7) : shove && k > 2 ? 1 : k);
    shove?.set(k > 2 && !gone.has('kick') ? 1.8 : 0);
  };
  // Its light on everything around, once it has been put in place. Call it every frame.
  m.glare = () => (group.updateMatrixWorld(), flame.glare(lit, group.visible));
  m.point = (f, roll) => {
    group.position.set(f.x, f.y, f.z);
    group.rotation.set(roll, -f.yaw, f.pitch);
  };
  m.remove = () => {
    worn = null;
    strip();
    scene.remove(group);
  };
  shape(build);
  m.burn(0);
  return m;
}
