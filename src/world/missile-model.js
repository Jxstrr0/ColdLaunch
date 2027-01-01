// The Blender missiles: assets/models/kolun.glb, verstak.glb and zhernov.glb, made by tools/blender/missiles.py, and the
// Western drover.glb, tollgate.glb and kingbolt.glb, made by missiles_west.py.
// Each file holds every part you can pick, as a node named "slot.id". dress() takes the ones a build uses.
import * as T from 'three';
import { loader } from './models.js';
import { BASIC, basic, kit, sideOf } from '../data/weapons.js';

const FILES = { rubanok: 'kolun', topolka: 'verstak', kochan: 'zhernov', drover: 'drover', tollgate: 'tollgate', kingbolt: 'kingbolt' },
  models = {},
  asked = {};

// Load one missile's model, once. Resolves to true when it's in, or false if it couldn't load.
export const loadMissile = (frame = BASIC.frame) =>
  (asked[frame] ??= !FILES[frame] ? Promise.resolve(false) : loader // no model made yet, so the plain one stays
    .loadAsync(new URL(`../../assets/models/${FILES[frame]}.glb`, import.meta.url).href)
    .then(({ scene }) => {
      const root = scene.children[0];
      root.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        o.material.side = T.FrontSide;
        o.material.map.anisotropy = 4;
      });
      models[frame] = Object.fromEntries(root.children.map(o => [o.userData.name, o]));
      return true;
    })
    .catch(e => (console.warn(`The ${FILES[frame]} model did not load, so the plain one stays.`, e), false)));

// The parts a build uses, or null until its model has loaded: { parts, tail, fins }. Shapes and paint are shared, so
// never dispose of them. fins are the pieces that fold: { o, axis, angle }.
export function dress(build) {
  const side = sideOf(build),
    b = { ...basic(side), ...build },
    model = models[b.frame];
  if (!model) return null;
  const motor = (model['motor.' + b.motor] || model['motor.' + kit(side).motor[0].id]).userData,
    parts = [],
    fins = [];
  for (const name of ['base', ...Object.keys(b).map(slot => slot + '.' + b[slot])]) {
    if (!model[name]) continue; // nothing to see, such as an empty gadget slot
    const o = model[name].clone();
    o.traverse(q => {
      if (q.userData.rear) q.position.x += motor.aft;
      for (const axis of ['x', 'z'])
        if (q.userData['fold_' + axis]) fins.push({ o: q, axis, angle: q.userData['fold_' + axis] });
    });
    parts.push(o);
  }
  return { parts, tail: motor.tail, fins };
}
