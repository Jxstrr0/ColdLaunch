// What damage looks like on your own ship: scars where she was hit, fires that burn down, smoke while she is in a bad way,
// a lean, and the rafts going away if she is lost. What it does to the mission is in sim/damage.js.
import * as T from 'three';
import { scene } from './kit.js';
import { ship, hurt, kit } from './ship.js';
import { marks, MOST } from './scars.js';
import { lower } from './ships.js';
import { pyre, flareUp } from './fx.js';
import { radarOut } from '../sim/damage.js';

const FIRES = 3, // the most that burn at once. The newest do
  ray = new T.Raycaster(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  spots = new WeakMap(); // a hit -> where on her it is, in her own terms
let seen = null, // the run.damage on show
  rafts = null,
  gone = 0; // seconds since she was lost

// Find where on the real model it landed: shells come down at a slant, missiles come in level from the side.
function spotOf(h) {
  let p = spots.get(h);
  if (p) return p;
  const side = Math.sign(h.z) || 1;
  ship.updateMatrixWorld();
  for (const y of h.big ? [Math.min(9, Math.max(2.5, h.y)), 4, 2.5] : [4]) {
    A.set(h.x, h.big ? y : 44, side * 40 + (h.big ? 0 : h.z));
    B.set(h.x, y, h.big ? 0 : h.z);
    ship.localToWorld(A), ship.localToWorld(B);
    ray.set(A, B.sub(A).normalize());
    const q = ray.intersectObject(ship, true)[0];
    if (q) {
      p = ship.worldToLocal(q.point.clone());
      break;
    }
  }
  spots.set(h, (p ||= new T.Vector3(h.x, 4, h.z)));
  return p;
}
/** Where in the world this hit is now. */
export const woundAt = h => ship.localToWorld(spotOf(h).clone());

export function tick(dt, run, clock) {
  const D = run.damage;
  if (D !== seen) {
    // another mission, or the same one again
    seen = D;
    gone = 0;
    if (rafts?.boats) scene.remove(...rafts.boats);
    rafts = null;
  }
  const big = (kit.long || 72) / 72,
    show = D.hits.slice(-MOST),
    lost = D.lost !== null && !D.home;
  const was = gone;
  if (lost) gone += dt;
  const sink = 1 - Math.exp(-gone / 14); // she settles, and stays there
  if (D.home) gone = Math.min(gone, 5); // pumped out alongside, but still low in the water
  hurt.lean = D.home ? D.lean * 0.4 : D.lean;
  hurt.down = sink * 2.4 * big ** 0.6;
  hurt.nose = sink * 0.028;
  hurt.blind = lost || radarOut(run);
  ship.updateMatrixWorld();
  marks.uShip.value.copy(ship.matrixWorld).invert();
  marks.uScars.value = show.length;
  show.forEach((h, i) => {
    const p = spotOf(h);
    h.age = (h.age || 0) + dt;
    marks.uScar.value[i].set(p.x, p.y, p.z, (h.big ? 2.1 : 1.05) * big ** 0.35);
    marks.uHeat.value[i] = Math.exp(-h.age / (h.big ? 9 : 4)) * (0.85 + Math.sin(clock * 9 + i) * 0.15);
  });
  if (D.home && rafts?.boats) scene.remove(...rafts.boats), (rafts = null);
  if (dt < 0.002 || D.home) return;
  // fires: the newest few hits, each burning down. A ship that is lost burns on.
  const bad = lost || run.hull / run.kit.hull < 0.34,
    worst = bad && (show.findLast(h => h.big) || show[show.length - 1]);
  for (const h of show.slice(-FIRES)) burn(h, lost ? 1 : 1 - h.age / (h.big ? 34 : 13), h === worst, dt, big);
  if (worst && show.indexOf(worst) < show.length - FIRES) burn(worst, lost ? 1 : 0, true, dt, big);
  // The fire finds her fuel, and later on, with the rafts well clear, what is left in the hatches.
  if (lost) for (const [i, t] of [1.6, 7.5].entries())
    if (was < t && gone >= t) {
      const at = woundAt(show.at(-1 - i) || show.at(-1));
      flareUp(at.x, at.y + 1, at.z, (0.6 + i * 0.3) * Math.sqrt(big));
    }
  if (lost && gone > 2.5) {
    rafts ||= { m: { heading: 0, hull: { wide: kit.wide || 12 } }, down: 1, boats: null };
    rafts.m.heading = run.ship.heading;
    lower(rafts, dt, clock, run.ship.x, run.ship.z);
  }
}
// fierce: 1 is a fresh fire, 0 or less is out. smoking: keeps on giving smoke after that.
function burn(h, fierce, smoking, dt, big) {
  if (fierce <= 0 && !smoking) return;
  const at = woundAt(h);
  pyre((h.fire ||= {}), dt, at.x, at.y + 0.3, at.z, (h.big ? 0.26 : 0.15) * Math.sqrt(big) * (fierce < 1 ? 1 : smoking ? 2.6 : 1.7), Math.max(0.05, fierce));
}
