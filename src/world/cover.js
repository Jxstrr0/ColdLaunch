// The ship's air defence missiles: the launchers that turn towards a threat, the lids, and the missiles in flight.
import * as T from 'three';
import { scene, mesh, box, cyl, glow, rv, dark, red, lite } from './kit.js';
import { ship } from './ship.js';
import { puff } from './fx.js';
const V = new T.Vector3(),
  Q = new T.Quaternion(),
  X = new T.Vector3(1, 0, 0),
  pool = [],
  GAP = 7; // metres between puffs
function model() {
  const g = new T.Group(),
    body = new T.Group();
  g.add(body);
  cyl(body, lite, 0.26, 0.26, 4.6, 0, 0, 0, 8).rotation.z = -Math.PI / 2;
  mesh(new T.ConeGeometry(0.26, 1.1, 8).rotateZ(-Math.PI / 2), red, body, 2.85, 0, 0);
  for (let i = 0; i < 4; i++) {
    const f = new T.Group();
    f.rotation.x = Math.PI / 4 + (i * Math.PI) / 2;
    body.add(f);
    box(f, dark, 0.9, 0.7, 0.06, -1.9, 0.55, 0);
    box(f, lite, 0.6, 0.45, 0.06, 0.6, 0.42, 0);
  }
  const flame = new T.Mesh(new T.SphereGeometry(0.8, 8, 6), glow('#ffd9a0'));
  flame.position.x = -2.9;
  g.add(flame);
  g.visible = false;
  scene.add(g);
  return { g, body, flame, c: null, smoke: 0 };
}
const aimed = new Map(); // launcher node -> the missile it last sent
export function tick(dt, run, cam) {
  const C = run.cover;
  // launchers follow what they fire at; lids open for theirs, then close
  for (const m of run.kit.sams || []) {
    const turn = ship.getObjectByName(m.node),
      arms = ship.getObjectByName(m.node + '_arms');
    if (!turn) continue;
    const q = aimed.get(m.node)?.q,
      live = q && !q.end;
    let yaw = -m.face,
      pitch = 0;
    if (live) {
      V.set(q.x - ship.position.x, 0, q.z - ship.position.z).applyQuaternion(Q.copy(ship.quaternion).invert());
      yaw = Math.atan2(-V.z, V.x);
      pitch = 0.45;
    }
    const k = Math.min(1, dt * (live ? 7 : 1.5)),
      was = turn.rotation.y;
    turn.rotation.y = was + Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) * k;
    if (arms) arms.rotation.z += (pitch - arms.rotation.z) * k;
  }
  for (const m of run.kit.longsams || []) {
    const lid = ship.getObjectByName(m.node),
      c = aimed.get(m.node);
    if (lid) lid.rotation.z += ((c && !c.end && c.t < 2.5 ? 1.7 : 0) - lid.rotation.z) * Math.min(1, dt * 6);
  }
  for (const p of pool) if (p.c && !C.flights.includes(p.c)) (p.c = null), (p.g.visible = false);
  for (const c of C.flights) {
    let p = pool.find(p => p.c === c) || pool.find(p => !p.c);
    if (!p) pool.push((p = model()));
    p.c = c;
    p.g.visible = true;
    p.g.position.set(c.x, c.y, c.z);
    p.g.quaternion.setFromUnitVectors(X, V.set(...c.dir));
    p.body.scale.setScalar(c.k.cold ? 1.6 : 1);
    p.flame.visible = c.lit;
    p.flame.scale.setScalar((0.8 + Math.random() * 0.4) * Math.max(1, cam.position.distanceTo(p.g.position) / 420));
    // it is quick, so the smoke is laid by distance: an unbroken trail however long the frame was
    const went = c.v * dt;
    for (let s = GAP - p.smoke; s <= went; s += GAP) {
      const b = 4 + went - s;
      puff(c.x - c.dir[0] * b, c.y - c.dir[1] * b, c.z - c.dir[2] * b, c.lit ? 1.1 : 0.7, c.lit ? 1.1 : 0.8, '#ffffff', '#cfcbc0', [rv(3), rv(3), rv(3)], 2);
    }
    p.smoke = (p.smoke + went) % GAP;
  }
}
export function happened(e) {
  if (e.on !== 'cover') return;
  const { c } = e;
  if (c.from.node) aimed.set(c.from.node, c);
  for (let i = 0; i < 14; i++) puff(c.x + rv(2), c.y, c.z + rv(2), 1, 1.5, '#ffffff', '#c9c6bd', [rv(16) - c.dir[0] * 9, 2 + Math.random() * 7, rv(16) - c.dir[2] * 9], 2);
}
