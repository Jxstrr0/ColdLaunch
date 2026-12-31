// A missile you can see. It grows with its parts. Nose is +x.
import * as T from 'three';
import { scene, mesh, box, cyl, std, dark, red, pale } from './kit.js';
const white = std('#e4e3d6', { flatShading: false, roughness: 0.45 }),
  steel = std('#8a9691'),
  iron = std('#4b5453'),
  amber = std('#ffc93c', { roughness: 0.1 }),
  black = std('#23292a', { roughness: 0.1 }),
  yellow = std('#d8a02c'),
  olive = std('#5e6b4a');

// Makes one missile: { group, tail, shape(build), burn(k), point(flight, roll), remove() }.
export function makeMissile(build) {
  const group = new T.Group(),
    body = new T.Group(),
    m = { group, tail: 0, shape };
  let flame, flame2;
  group.rotation.order = 'YZX';
  scene.add(group);
  group.add(body);
  function shape(b) {
    body.traverse(q => q.geometry?.dispose());
    body.clear();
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
      b.eye === 'sharp' ? amber : black,
      body,
      L / 2 + 1 + R * (b.head === 'heavy' ? 1.2 : 1.8),
      0,
      0,
    );
    const k = b.fins === 'big' ? 1.65 : 1;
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
    if (b.gadget === 'hug') {
      const h = mesh(new T.SphereGeometry(0.5, 10, 8), pale, body, 1.6, -0.85, 0);
      h.scale.set(1.6, 0.7, 1);
    }
    const add = (c, r, h) => {
      const q = new T.Mesh(
        new T.ConeGeometry(r, h, 10).rotateZ(Math.PI / 2),
        new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, blending: 2, depthWrite: false }),
      );
      q.position.x = -L / 2 - 0.6 - h / 2;
      body.add(q);
      return q;
    };
    flame = add('#ff8a30', 0.75, 6);
    flame2 = add('#fff0c0', 0.4, 3);
    m.tail = -L / 2 - 1;
  };
  // How hard the motor burns: 0 is out.
  m.burn = k => {
    flame.visible = flame2.visible = k > 0;
    const j = k * (0.85 + Math.random() * 0.3);
    flame.scale.set(j, 0.8 + k * 0.25, 0.8 + k * 0.25);
    flame2.scale.set(j, 1, 1);
  };
  m.point = (f, roll) => {
    group.position.set(f.x, f.y, f.z);
    group.rotation.set(roll, -f.yaw, f.pitch);
  };
  m.remove = () => {
    body.traverse(q => q.geometry?.dispose());
    scene.remove(group);
  };
  shape(build);
  m.burn(0);
  return m;
}
