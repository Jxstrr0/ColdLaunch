// What comes at the ship, the ship's own guns turning and firing, and their tracer.
import * as T from 'three';
import { scene, mesh, box, cyl, std, rv, glow, dark, pale } from './kit.js';
import { ship, mounts, refits } from './ship.js';
import { sway } from '../sim/defence.js';
import * as cover from './cover.js';
import { woundAt } from './damage.js';
import { puff, blast, splash, chunk } from './fx.js';
const O = new T.Object3D(),
  V = new T.Vector3(),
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
  const flame = new T.Mesh(new T.SphereGeometry(1, 8, 6), glow('#ffb45c'));
  flame.position.x = -3.4;
  g.add(flame);
  g.visible = false;
  scene.add(g);
  return { g, flame, q: null, smoke: 0 };
}
const POOL = {}; // kind -> models
const dress = q => {
  const list = (POOL[q.kind] ||= []);
  let m = list.find(m => m.q === q) || list.find(m => !m.q);
  if (!m) list.push((m = model(q.kind)));
  m.q = q;
  return m;
};

const NS = 48,
  tracer = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffe08a', fog: false }), NS);
tracer.frustumCulled = false;
scene.add(tracer);
const flash = new T.Mesh(new T.IcosahedronGeometry(1, 0), glow('#ffd27a'));
flash.visible = false;
scene.add(flash);
let fired = 0,
  lit = 0,
  guns = [],
  kit = null,
  fitted = -1,
  wet = null;

export function tick(dt, run, cam) {
  const G = run.gun;
  if (kit !== run.kit || fitted !== refits) (kit = run.kit), (fitted = refits), (guns = mounts(kit.mounts).filter(g => g.turn)); // another ship, other guns
  G.mounts.forEach((m, i) => {
    const o = guns[i];
    if (!o?.turn) return;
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
    for (const part of o.turn.children) if (part.isMesh) part.visible = !(on && G.sighting);
    const was = o.turn.rotation.y;
    o.turn.rotation.y = was + Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) * ease;
    o.tip.rotation.z += (pitch - o.tip.rotation.z) * ease;
    if (on) G.lift = o.tip.getWorldPosition(V).y - m.y;
  });
  cover.tick(dt, run, cam);
  // muzzle flash and a wisp of smoke
  lit -= dt;
  if (G.fired < fired) fired = G.fired; // a new mission
  if (G.fired > fired) {
    fired = G.fired;
    lit = 0.035;
    guns[G.mount]?.muzzle?.localToWorld(V.set(0, 0, fired % 2 ? 0.45 : -0.45));
    flash.position.copy(V);
    flash.scale.setScalar(0.16 + Math.random() * 0.2);
    flash.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    if (fired % 3 === 0) puff(V.x, V.y, V.z, 0.6, 0.9, '#d8d2c4', '#a8a498', [Math.cos(G.yaw) * 14, 3, Math.sin(G.yaw) * 14], 2);
  }
  flash.visible = lit > 0;
  for (let i = 0; i < NS; i++) {
    const s = run.shells[i];
    if (s) {
      // stretch with distance, so a tracer is still a visible streak a kilometre out
      O.position.set(s.x, s.y, s.z);
      const k = Math.max(0.6, cam.position.distanceTo(O.position) / 260);
      O.rotation.set(0, -Math.atan2(s.vz, s.vx), Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), 'YZX');
      O.scale.set(6 + k * 3, 0.24 * k + 0.08, 0.24 * k + 0.08);
    } else O.scale.setScalar(0);
    O.updateMatrix();
    tracer.setMatrixAt(i, O.matrix);
  }
  tracer.instanceMatrix.needsUpdate = true;
  if (run.wet !== wet) for (const s of (wet = run.wet) || []) if (Math.random() < 0.6) puff(s.x, 1, s.z, 1.3, 0.8, '#ffffff', '#d5e6e4', [rv(3), 11, rv(3)], 1.5);

  for (const list of Object.values(POOL)) for (const m of list) if (!run.threats.includes(m.q)) (m.q = null), (m.g.visible = false);
  for (const q of run.threats) {
    const m = dress(q);
    m.g.visible = true;
    m.g.position.set(q.x, q.y, q.z);
    m.g.rotation.set(0, -q.yaw, q.pitch);
    // the engine never shrinks below a few pixels, so you can always find it
    m.flame.scale.setScalar((0.9 + Math.random() * 0.3) * Math.max(q.k.hurt ? 1.1 : 0.7, cam.position.distanceTo(m.g.position) / (q.k.hurt ? 330 : 480)));
    if (!q.k.hurt || (m.smoke -= dt) > 0 || dt < 0.004) continue;
    m.smoke = 0.045;
    const c = Math.cos(q.pitch);
    puff(q.x - 5 * c * Math.cos(q.yaw), q.y - 5 * Math.sin(q.pitch), q.z - 5 * c * Math.sin(q.yaw), 1, 2, '#ffffff', '#c5bdaf');
  }
}
// Bangs for the things sim/defence.js reports.
export function happened(e) {
  const { q } = e;
  cover.happened(e);
  if (e.on === 'gun-hit') for (let i = 0; i < 4; i++) puff(q.x + rv(2), q.y + rv(2), q.z + rv(2), 0.8, 0.35, '#fff3c0', '#ff9a3c', [q.vx * 0.5 + rv(20), rv(20), q.vz * 0.5 + rv(20)], 1.5);
  if (e.on === 'stopped' || e.on === 'drone-down') {
    blast(q.x, q.y, q.z, q.k.hurt ? 0.9 : 0.5, ['#d9dccd', q.k.hurt ? '#2f5d8c' : '#d8702a', '#2b3130']);
    // what is left keeps going a little way
    for (let i = 0; i < 6; i++) chunk(q.x, q.y, q.z, 0.8 + Math.random(), '#2b3130', [q.vx * 0.5 + rv(30), 8 + rv(20), q.vz * 0.5 + rv(30)]);
    if (q.y < 25) splash(q.x + q.vx * 0.2, q.z + q.vz * 0.2, 1.3);
  }
  if (e.on === 'struck') {
    const at = woundAt(q.at);
    blast(at.x, at.y, at.z, 1.2, ['#7f8f90', '#7c3f2e', '#2b3130']);
    splash(q.x, q.z, 1.6);
  }
}
