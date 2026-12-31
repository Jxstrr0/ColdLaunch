// The ship's air defence missiles: the launchers that turn towards a threat, the lids, and the missiles in flight.
import * as T from 'three';
import { scene, mesh, box, cyl, dark, red, lite } from './kit.js';
import { ship } from './ship.js';
import { exhaust } from './fx.js';
import { spot } from './glow.js';
import { eject, rise, ignite, rail } from './launch.js';
import { makeFlame } from './flame.js';
const V = new T.Vector3(),
  Q = new T.Quaternion(),
  X = new T.Vector3(1, 0, 0),
  pool = [];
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
  const flame = makeFlame(0.6);
  flame.group.position.x = -2.4;
  g.add(flame.group);
  g.visible = false;
  scene.add(g);
  return { g, body, flame, c: null };
}
const aimed = new Map(); // launcher node -> the missile it last sent
export function tick(dt, run) {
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
    if (p.c !== c) p.tx = p.up = p.lit = undefined; // a new trail
    p.c = c;
    p.g.visible = true;
    p.g.position.set(c.x, c.y, c.z);
    p.g.quaternion.setFromUnitVectors(X, V.set(...c.dir));
    p.body.scale.setScalar(c.k.cold ? 1.6 : 1);
    p.g.updateMatrixWorld();
    const hot = c.lit ? 1.6 : 0;
    p.flame.set(hot);
    p.flame.glare(hot);
    if (hot) spot(c.x, c.y, c.z, 1, '#ffd9a0', 1.4, 3, 5);
    const back = c.dir.map(d => -d),
      tail = back.map((d, i) => [c.x, c.y, c.z][i] + d * 4);
    if (!c.lit) {
      if (dt > 0) rise(p, ...tail, c.v, c.mouth, 0.7);
      continue;
    }
    if (c.k.cold && !p.lit) (p.lit = true), ignite(...tail, back, 0.7);
    exhaust(p, ...tail, 1.5, back.map(d => d * 12), 0.8);
  }
}
export function happened(e) {
  if (e.on !== 'cover') return;
  const { c } = e;
  if (c.from.node) aimed.set(c.from.node, c);
  c.mouth = { x: c.x, y: c.y, z: c.z };
  if (c.k.cold) eject(c.mouth, c.dir, 0.8);
  else rail(c.x, c.y, c.z, c.dir);
}
