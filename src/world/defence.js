// What comes at the ship, the ship's own guns turning and firing, and their tracer.
import * as T from 'three';
import { scene, mesh, box, cyl, std, rv, dark, pale } from './kit.js';
import { ship, mounts, refits } from './ship.js';
import { sway } from '../sim/defence.js';
import * as cover from './cover.js';
import { woundAt } from './damage.js';
import { blast, splash, spout, chunk, sparks, exhaust, tracer } from './fx.js';
import { emit, lamp } from './smoke.js';
import { line, spot } from './glow.js';
import { makeFlame } from './flame.js';
const V = new T.Vector3(),
  Q = new T.Quaternion(),
  blue = std('#2f5d8c'),
  orange = std('#d8702a');

// A few of each, made once and reused. Nose is +x.
function model(kind) {
  const g = new T.Group(),
    drone = kind === 'drone',
    paint = drone ? orange : pale;
  g.rotation.order = 'YZX';
  cyl(g, paint, 0.5, 0.5, 5.4, 0, 0, 0, 10).rotation.z = -Math.PI / 2;
  mesh(new T.ConeGeometry(0.5, 1.5, 10).rotateZ(-Math.PI / 2), drone ? paint : dark, g, 3.4, 0, 0);
  if (!drone) cyl(g, blue, 0.53, 0.53, 0.7, 1.4, 0, 0, 10).rotation.z = -Math.PI / 2;
  for (let i = 0; i < (drone ? 2 : 4); i++) {
    const f = new T.Group();
    f.rotation.x = drone ? Math.PI / 2 + i * Math.PI : Math.PI / 4 + (i * Math.PI) / 2;
    g.add(f);
    box(f, paint, 1.3, 1.2, 0.09, -2, 1, 0);
    box(f, drone ? dark : blue, 1.1, drone ? 3 : 1.5, 0.09, 0.2, drone ? 1.8 : 1.1, 0);
  }
  const flame = makeFlame(drone ? 0.35 : 0.7);
  flame.group.position.x = -2.8;
  g.add(flame.group);
  g.visible = false;
  scene.add(g);
  return { g, flame, q: null };
}
const POOL = {}; // kind -> models
const dress = q => {
  const list = (POOL[q.kind] ||= []);
  let m = list.find(m => m.q === q) || list.find(m => !m.q);
  if (!m) list.push((m = model(q.kind)));
  if (m.q !== q) m.tx = undefined; // a new trail
  m.q = q;
  return m;
};

let fired = 0,
  guns = [],
  kit = null,
  fitted = -1,
  wet = null;

export function tick(dt, run) {
  const G = run.gun;
  if (kit !== run.kit || fitted !== refits) (kit = run.kit), (fitted = refits), (guns = mounts(kit.mounts).filter(g => g.turn)); // another ship, other guns
  G.mounts.forEach((m, i) => {
    const o = guns[i];
    if (!o?.turn) return;
    for (const part of o.turn.children) if (part.isMesh) part.visible = !(i === G.mount && G.sighting);
    if (m.out) return void (o.tip.rotation.z += (-0.09 - o.tip.rotation.z) * Math.min(1, dt * 2)); // hit: it stops where it was and droops
    const on = i === G.mount,
      w = on ? sway(run) : null,
      ease = on ? 1 : Math.min(1, dt * 2); // the idle one drifts back to looking straight ahead or astern
    let yaw = -m.face,
      pitch = 0;
    if (on) {
      // the ship leans, the barrels don't: turn the aim into the ship's own terms
      const p = G.pitch + w.pitch,
        a = G.yaw + w.yaw;
      V.set(Math.cos(p) * Math.cos(a), Math.sin(p), Math.cos(p) * Math.sin(a)).applyQuaternion(Q.copy(ship.quaternion).invert());
      yaw = Math.atan2(-V.z, V.x);
      pitch = Math.asin(V.y);
    }
    const was = o.turn.rotation.y;
    o.turn.rotation.y = was + Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) * ease;
    o.tip.rotation.z += (pitch - o.tip.rotation.z) * ease;
    if (on) G.lift = o.tip.getWorldPosition(V).y - m.y;
  });
  cover.tick(dt, run);
  // muzzle flash, a tongue of fire and a wisp of smoke
  if (G.fired < fired) fired = G.fired; // a new mission
  if (G.fired > fired) {
    fired = G.fired;
    guns[G.mount]?.muzzle?.localToWorld(V.set(0, 0, fired % 2 ? 0.45 : -0.45));
    const c = Math.cos(G.pitch),
      x = Math.cos(G.yaw) * c,
      y = Math.sin(G.pitch),
      z = Math.sin(G.yaw) * c,
      near = G.sighting, // your eye is right behind it
      l = (near ? 0.8 : 1.4) * (1 + Math.random());
    if (dt > 0) {
      line(V.x, V.y, V.z, V.x + x * l, V.y + y * l, V.z + z * l, near ? 0.2 : 0.5, '#ffb45a', near ? 1.3 : 2.4, 1, 4);
      spot(V.x, V.y, V.z, near ? 0.55 : 2.4, '#ff9a40', near ? 0.9 : 1.6, 2, 6);
      lamp(V.x, V.y, V.z, near ? 1.5 : 3.5, 12, 0.06);
      if (fired % 2 === 0) emit({ x: V.x + x, y: V.y + y, z: V.z + z, v: [x * 16, y * 16 + 1, z * 16], r: 0.4, grow: 3.2, life: 0.8 + Math.random() * 0.6, c: '#d8d2c4', to: '#a8a498', cover: 0.4, drag: 3 });
    }
  }
  for (const s of run.shells) tracer(s.x, s.y, s.z, s.vx, s.vy, s.vz, '#ffb040', 0.02);
  if (run.wet !== wet) for (const s of (wet = run.wet) || []) if (Math.random() < 0.7) spout(s.x, s.z);

  for (const list of Object.values(POOL)) for (const m of list) if (!run.threats.includes(m.q)) (m.q = null), (m.g.visible = false);
  for (const q of run.threats) {
    const m = dress(q);
    m.g.visible = true;
    m.g.position.set(q.x, q.y, q.z);
    m.g.rotation.set(0, -q.yaw, q.pitch);
    m.g.updateMatrixWorld();
    const hot = q.k.hurt ? 1.2 : 0.6;
    m.flame.set(hot);
    m.flame.glare(hot);
    // its glare never shrinks below a few pixels, so you can always find it
    spot(q.x, q.y, q.z, 1.6, '#ffb45c', q.k.hurt ? 1.6 : 0.9, q.k.hurt ? 5 : 3.5, 5);
    if (!q.k.hurt || dt < 0.002) continue;
    const c = Math.cos(q.pitch);
    exhaust(m, q.x - 5 * c * Math.cos(q.yaw), q.y - 5 * Math.sin(q.pitch), q.z - 5 * c * Math.sin(q.yaw), 1);
  }
}
// Bangs for the things sim/defence.js reports.
export function happened(e) {
  const { q } = e;
  cover.happened(e);
  if (e.on === 'gun-hit') sparks(q.x, q.y, q.z, [q.vx * 0.5, 0, q.vz * 0.5], 8);
  if (e.on === 'stopped' || e.on === 'drone-down') {
    blast(q.x, q.y, q.z, q.k.hurt ? 0.9 : 0.5, ['#d9dccd', q.k.hurt ? '#2f5d8c' : '#d8702a', '#2b3130']);
    // what is left keeps going a little way
    for (let i = 0; i < 6; i++) chunk(q.x, q.y, q.z, 0.8 + Math.random(), '#2b3130', [q.vx * 0.5 + rv(30), 8 + rv(20), q.vz * 0.5 + rv(30)], 1.5);
    if (q.y < 25) splash(q.x + q.vx * 0.2, q.z + q.vz * 0.2, 1.3);
  }
  if (e.on === 'struck') {
    const at = woundAt(q.at);
    blast(at.x, at.y, at.z, 1.2, ['#7f8f90', '#7c3f2e', '#2b3130']);
    splash(q.x, q.z, 1.6);
  }
}
