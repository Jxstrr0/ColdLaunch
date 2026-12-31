// Smoke, sparks, flying bits, tracers, and the missiles the shore sends up.
import * as T from 'three';
import { scene, mesh, cyl, std, rv, dark, red } from './kit.js';
import { muzzle, coast } from './coast.js';
import { land } from '../sim/land.js';
const O = new T.Object3D(),
  C = new T.Color(),
  V = new T.Vector3();
// Smoke, sparks and flying bits share two pools.
const NP = 420,
  puffs = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 2),
    new T.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: 0.6, depthWrite: false }),
    NP,
  ),
  P = [...Array(NP)].map(() => ({ l: 0 }));
puffs.frustumCulled = false;
scene.add(puffs);
let pi = 0;
const NB = 90,
  bits = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), std('#fff'), NB),
  B = [...Array(NB)].map(() => ({ l: 0 }));
bits.frustumCulled = false;
scene.add(bits);
let bi = 0;
for (let i = 0; i < NP; i++) puffs.setColorAt(i, C.set('#fff'));
for (let i = 0; i < NB; i++) bits.setColorAt(i, C.set('#fff'));
export function puff(x, y, z, r, life, c0 = '#f3efe4', c1 = '#cfc8b8', v = [0, 0, 0], grow = 2.2) {
  Object.assign(P[pi], {
    x,
    y,
    z,
    r,
    l: life,
    L: life,
    a: new T.Color(c0),
    b: new T.Color(c1),
    vx: v[0],
    vy: v[1],
    vz: v[2],
    grow,
  });
  pi = (pi + 1) % NP;
}
export function chunk(x, y, z, s, c, v) {
  Object.assign(B[bi], {
    x,
    y,
    z,
    s,
    l: 5,
    vx: v[0],
    vy: v[1],
    vz: v[2],
    r: Math.random() * 6,
    w: (Math.random() - 0.5) * 9,
  });
  bits.setColorAt(bi, C.set(c));
  bits.instanceColor.needsUpdate = true;
  bi = (bi + 1) % NB;
}
export function blast(x, y, z, k = 1, cols = ['#8a887a', '#66704f', '#b8321f']) {
  for (let i = 0; i < 26 * k; i++)
    puff(
      x + rv(6 * k),
      y + rv(4 * k),
      z + rv(6 * k),
      (1.6 + Math.random() * 2.4) * k,
      0.7 + Math.random() * 0.7,
      '#ffd070',
      '#d9481c',
      [rv(34 * k), Math.random() * 22 * k, rv(34 * k)],
      2.4,
    );
  for (let i = 0; i < 26 * k; i++)
    puff(
      x + rv(8 * k),
      y + rv(4 * k),
      z + rv(8 * k),
      (1.2 + Math.random() * 2) * k,
      1.4 + Math.random() * 1.6,
      '#5a524a',
      '#a39b8d',
      [rv(24 * k), 8 + Math.random() * 26 * k, rv(24 * k)],
      1.7,
    );
  for (let i = 0; i < 26 * k; i++)
    chunk(x, y, z, (0.5 + Math.random() * 2) * Math.min(k, 1.4), cols[i % cols.length], [
      rv(60 * k),
      12 + Math.random() * 38 * k,
      rv(60 * k),
    ]);
}
export const splash = (x, z, k = 1) => {
  for (let i = 0; i < 12; i++)
    puff(
      x + rv(4),
      1,
      z + rv(4),
      1.2 * k,
      1 + Math.random() * 0.6,
      '#ffffff',
      '#d5e6e4',
      [rv(8), 14 + Math.random() * 14 * k, rv(8)],
      1.6,
    );
};
// Their missiles and the tracers
const sams = [...Array(8)].map(() => {
    const g = new T.Group();
    cyl(g, dark, 0.5, 0.5, 6, 0, 0, 0, 8).rotation.z = -Math.PI / 2;
    mesh(new T.ConeGeometry(0.5, 1.6, 8).rotateZ(-Math.PI / 2), red, g, 3.8, 0, 0);
    const f = new T.Mesh(new T.SphereGeometry(1.5, 8, 6), new T.MeshBasicMaterial({ color: '#ffb050' }));
    f.position.x = -3.4;
    g.add(f);
    g.visible = false;
    scene.add(g);
    return g;
  }),
  NT = 40,
  tr = new T.InstancedMesh(
    new T.BoxGeometry(5, 0.35, 0.35),
    new T.MeshBasicMaterial({ color: '#ffdf7a' }),
    NT,
  ),
  Tq = [];
tr.frustumCulled = false;
scene.add(tr);
// One burst of tracer from a site's guns at a missile.
export function shootAt(f, site) {
  if (!muzzle(site, V)) return;
  const d = Math.hypot(f.x - V.x, f.y - V.y, f.z - V.z),
    t = d / 420,
    mx = f.x + Math.cos(f.yaw) * Math.cos(f.pitch) * f.v * t + rv(16) - V.x,
    my = f.y + Math.sin(f.pitch) * f.v * t + rv(16) - V.y,
    mz = f.z + Math.sin(f.yaw) * Math.cos(f.pitch) * f.v * t + rv(16) - V.z;
  Tq.push({ x: V.x, y: V.y + 1, z: V.z, vx: mx / t, vy: my / t, vz: mz / t, l: 1.5 });
  if (Tq.length > NT) Tq.shift();
  puff(V.x - 6, V.y + 1, V.z, 0.9, 0.15, '#fff0b0', '#ffb040');
}
export function tick(dt, flights, cam) {
  const inc = flights.flatMap(f => f.inc);
  sams.forEach((g, i) => {
    const q = inc[i];
    g.visible = !!q;
    if (q) {
      g.position.set(q.x, q.y, q.z);
      g.rotation.set(0, -Math.atan2(q.dz, q.dx), Math.asin(Math.max(-1, Math.min(1, q.dy))), 'YZX');
      if (dt > 0.004) puff(q.x - q.dx * 5, q.y - q.dy * 5, q.z - q.dz * 5, 0.9, 1.6, '#ffffff', '#c5bdaf');
    }
  });
  for (let i = 0; i < NP; i++) {
    const p = P[i];
    if (p.l > 0) {
      p.l -= dt;
      const k = 1 - Math.max(0, p.l) / p.L;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const dr = Math.exp(-1.7 * dt);
      p.vx *= dr;
      p.vy *= dr;
      p.vz *= dr;
      O.position.set(p.x, p.y, p.z);
      O.scale.setScalar(
        p.l > 0
          ? p.r *
              (1 + k * p.grow) *
              (k > 0.6 ? Math.sqrt((1 - k) / 0.4) : 1) *
              Math.max(0, Math.min(1, (cam.position.distanceTo(O.position) - 9) / 30))
          : 0,
      );
      O.rotation.set(i, i * 2, 0);
      puffs.setColorAt(i, C.copy(p.a).lerp(p.b, Math.min(1, k * 1.7)));
    } else O.scale.setScalar(0);
    O.updateMatrix();
    puffs.setMatrixAt(i, O.matrix);
  }
  puffs.instanceMatrix.needsUpdate = puffs.instanceColor.needsUpdate = true;
  for (let i = 0; i < NB; i++) {
    const p = B[i];
    if (p.l > 0) {
      p.l -= dt;
      p.vy -= 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.r += p.w * dt;
      const g = coast ? Math.max(0, land(coast, p.x, p.z)) : 0;
      if (p.y < g + p.s / 2) {
        p.y = g + p.s / 2;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.vz *= 0.6;
        p.w *= 0.5;
      }
      O.position.set(p.x, p.y, p.z);
      O.rotation.set(p.r, p.r * 0.7, 0);
      O.scale.setScalar(p.s * Math.min(1, p.l));
    } else O.scale.setScalar(0);
    O.updateMatrix();
    bits.setMatrixAt(i, O.matrix);
  }
  bits.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < NT; i++) {
    const q = Tq[i];
    O.scale.setScalar(0);
    if (q && q.l > 0) {
      q.l -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      O.scale.setScalar(1);
      O.position.set(q.x, q.y, q.z);
      O.rotation.set(0, -Math.atan2(q.vz, q.vx), Math.atan2(q.vy, Math.hypot(q.vx, q.vz)), 'YZX');
    }
    O.updateMatrix();
    tr.setMatrixAt(i, O.matrix);
  }
  O.rotation.order = 'XYZ';
  tr.instanceMatrix.needsUpdate = true;
}
