// The barrels you look along. Behind the gun your eye is a metre from them, far closer than the ship's own model is made for,
// so while you aim, a finer pair stands in. Made by tools/blender/gunsight.py. Without them the ship's own stay.
import * as T from 'three';
import { loader } from './models.js';

const MADE = { autogun: 3.8, deckgun: 10.4 }, // how far each one's muzzle is from where the barrels tip, in metres
  pairs = {};
function fetchPair(name) {
  pairs[name] = { group: null };
  loader
    .loadAsync(new URL(`../../assets/models/${name}.glb`, import.meta.url).href)
    .then(({ scene: model }) => {
      const group = new T.Group();
      model.traverse(o => o.isMesh && ((o.castShadow = false), (o.receiveShadow = true)));
      group.add(model);
      pairs[name].group = group;
    })
    .catch(e => console.warn('The fine gun barrels did not load.', e));
}
let on = null; // whose barrels they stand in for
/** o: a mount from mounts() in ship.js, or null to take them away. */
export function sightAlong(o) {
  const tip = o?.tip || null;
  if (on && on !== tip) {
    for (const q of on.children) if (q.isMesh) q.visible = true;
    for (const p of Object.values(pairs)) p.group?.removeFromParent();
    on = null;
  }
  if (!tip || on === tip || !o.muzzle) return;
  const long = o.muzzle.position.x,
    name = long > 7 ? 'deckgun' : 'autogun';
  if (!pairs[name]) fetchPair(name);
  const { group } = pairs[name];
  if (!group) return;
  group.scale.setScalar(long / MADE[name]);
  tip.add(group);
  for (const q of tip.children) if (q.isMesh) q.visible = false;
  on = tip;
}
