// The sea: for now a flat plane with drifting whitecaps.
import * as T from 'three';
import { scene, rnd } from './kit.js';
import { land } from '../sim/land.js';
const O = new T.Object3D();
const sea = new T.Mesh(
  new T.PlaneGeometry(12000, 12000),
  new T.MeshStandardMaterial({ color: '#41595d', roughness: 0.38, metalness: 0.1 }),
);
sea.rotation.x = -Math.PI / 2;
sea.receiveShadow = true;
scene.add(sea);
const NC = 190,
  caps = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#cfe2dd', transparent: true, opacity: 0.8 }),
    NC,
  ),
  capAt = [...Array(NC)].map(() => [rnd() * 700, rnd() * 360, 3 + rnd() * 9, 0.25 + rnd() * 0.5]);
caps.frustumCulled = false;
scene.add(caps);
// How high the water is here. The ship, wakes and splashes ride on this.
export const heightAt = (x, z, clock) => 0;

export function tick(dt, clock, cam, coast) {
  const bx = cam.position.x,
    bz = cam.position.z;
  for (let i = 0; i < NC; i++) {
    const [a, b, w, d] = capAt[i],
      x = Math.floor((bx + 560 - a) / 700) * 700 + a,
      z = Math.floor((bz + 180 - b) / 360) * 360 + b;
    O.position.set(x, 0.18, z);
    O.rotation.set(0, 0.3, 0);
    O.scale.set(w, 1, coast && land(coast, x, z) > -1 ? 0 : d * (0.6 + 0.4 * Math.sin(clock * 2 + i)));
    O.updateMatrix();
    caps.setMatrixAt(i, O.matrix);
  }
  caps.instanceMatrix.needsUpdate = true;
  sea.position.set(bx, 0, bz);
}
