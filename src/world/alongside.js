// The small boat tied up to a bigger ship you are serving on: a mission asks with moored: 'boat'. She is the same boat you
// can serve on, borrowed from ship.js, so it costs nothing more to load if she has been seen already.
import * as T from 'three';
import { scene, cyl, std } from './kit.js';
import { ride } from './sea.js';
import { ship, kit, from, lendBoat } from './ship.js';
const LONG = 72,
  WIDE = 12,
  AT = -6, // how far ahead of the big ship's middle she lies
  GAP = 1.3, // room for the fenders
  // mooring lines: where each leaves the Thornhaven's deck edge (ahead, up, to starboard), and where it is made fast on the boat
  LINES = [[38, 9.3, 7.8, 31], [14, 8.9, 8.7, 27], [-22, 8.6, 8.7, -28], [-46, 8.6, 9.5, -33]];
const berth = new T.Group(),
  rope = std('#b9ab86', { roughness: 1 }),
  tyre = std('#1b1d1d', { roughness: 1 });
berth.rotation.order = 'YZX';
berth.visible = false;
scene.add(berth);
const lines = LINES.map(() => cyl(berth, rope, 0.07, 0.07, 1, 0, 0, 0, 5));
for (const x of [-22, -9, 4, 16]) cyl(berth, tyre, 0.62, 0.62, 2.6, x, 2.6, -WIDE / 2 - 0.55, 10);
let wanted = false,
  boat = null;

/** Tie her up, or cast her off. */
export function moor(yes) {
  wanted = !!yes;
  if (boat?.parent === berth) berth.remove(boat);
  boat = null;
}

const A = new T.Vector3(),
  B = new T.Vector3(),
  UP = new T.Vector3(0, 1, 0);
export function tick(clock, heading, docked) {
  if (wanted && !boat && (boat = lendBoat())) berth.add(boat); // not while the big ship is still loading and you stand on the small one
  berth.visible = !docked && boat?.parent === berth; // and gone if you have moved aboard her since
  if (!berth.visible) return;
  const off = kit.wide / 2 + GAP + WIDE / 2; // to starboard, the side the deck view opens on
  from(AT, 0, off, berth.position);
  const r = ride(berth.position.x, berth.position.z, heading, clock, LONG, WIDE);
  berth.position.y = r.y * 0.8;
  berth.rotation.set(r.roll * 0.6, -heading, r.pitch * 0.75);
  berth.updateMatrixWorld();
  LINES.forEach(([x, y, z, bx], i) => {
    A.set(x, y, z);
    berth.worldToLocal(ship.localToWorld(A));
    B.set(bx, 5.4, -3.6).sub(A);
    const q = lines[i];
    q.scale.y = B.length();
    q.position.copy(A).addScaledVector(B, 0.5);
    q.quaternion.setFromUnitVectors(UP, B.normalize());
  });
}
