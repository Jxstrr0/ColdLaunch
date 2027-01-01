// The Blender missiles: assets/models/kolun.glb, verstak.glb and zhernov.glb, made by tools/blender/missiles.py, and the
// Western drover.glb, tollgate.glb and kingbolt.glb, made by missiles_west.py.
// Each file holds every part you can pick, as a node named "slot.id". dress() takes the ones a build uses.
import * as T from 'three';
import { loader } from './models.js';
import { BASIC, basic, kit, sideOf } from '../data/weapons.js';

const FILES = { rubanok: 'kolun', topolka: 'verstak', kochan: 'zhernov', drover: 'drover', tollgate: 'tollgate', kingbolt: 'kingbolt' },
  models = {},
  asked = {},
  M = new T.Matrix4();

// Load one missile's model, once. Resolves to true when it's in, or false if it couldn't load.
export const loadMissile = (frame = BASIC.frame) =>
  (asked[frame] ??= !FILES[frame] ? Promise.resolve(false) : loader // no model made yet, so the plain one stays
    .loadAsync(new URL(`../../assets/models/${FILES[frame]}.glb`, import.meta.url).href)
    .then(({ scene }) => {
      const root = scene.children[0];
      root.traverse(o => {
        if (!o.isMesh) return;
        const see = !o.material.map; // glass, over a seeker: no picture of its own, and no shadow
        o.castShadow = o.receiveShadow = !see;
        o.material.side = T.FrontSide;
        if (see) Object.assign(o.material, { transparent: true, depthWrite: false, envMapIntensity: 1.6 });
        else o.material.map.anisotropy = 4;
      });
      // Small things cast no shadow: nobody would miss it, and each one is another thing to draw.
      for (const o of root.children)
        o.traverse(q => {
          const { name } = o.userData;
          if (/^(eye|gadget|brain)/.test(name) || (name === 'booster' && q.userData.fold_x)) q.castShadow = false;
        });
      // A set of fins drawn at once needs paint of its own. With one in the file, camera.js mixes it ahead of time with the rest.
      const fin = root.getObjectByProperty('isMesh', true);
      scene.add(new T.InstancedMesh(fin.geometry, fin.material, 1));
      models[frame] = Object.fromEntries(root.children.map(o => [o.userData.name, o]));
      return true;
    })
    .catch(e => (console.warn(`The ${FILES[frame]} model did not load, so the plain one stays.`, e), false)));

// The parts a build uses, or null until its model has loaded. Shapes and paint are shared, so never dispose of them.
//   parts    everything it wears
//   loose    the pieces that come off: booster, cover (over the nose) and kick (the two bottles), where it has them
//   fins     what folds or steers: { o, axis, angle, when, turns }. when says which of its moves opens it, see missile.js
//   engine   what its own motor is: { kind, tail, nozzles }, and boost, the same for the booster. nozzles: [{ x, y, z, r }]
//   gangs    fins of one shape, drawn all at once: call each one's place() after moving them
//   nose     the x of its tip
export function dress(build) {
  const side = sideOf(build),
    b = { ...basic(side), ...build },
    model = models[b.frame];
  if (!model) return null;
  const motor = (model['motor.' + b.motor] || model['motor.' + kit(side).motor[0].id]).userData,
    got = { parts: [], loose: {}, fins: [], nose: -Infinity, engine: fire(motor, 0), boost: null, kicks: [], gangs: [] };
  for (const name of ['base', ...Object.keys(b).map(slot => slot + '.' + b[slot]), 'booster', 'cover']) {
    if (!model[name]) continue; // nothing to see, such as an empty gadget slot
    const o = model[name].clone(),
      note = o.userData;
    o.traverse(q => {
      if (q.userData.rear) q.position.x += motor.aft;
      for (const axis of ['x', 'z'])
        if (q.userData['fold_' + axis]) got.fins.push({ o: q, axis, angle: q.userData['fold_' + axis], when: q.userData.when || 'fins', tuck: q.userData.tuck ?? 0.45, turns: way(q) });
    });
    got.parts.push(o);
    if (name === 'booster') (got.loose.booster = o), (got.boost = fire(note, motor.aft));
    if (name === 'cover') got.loose.cover = o;
    if (note.jets && b.gadget === 'kick' && name === 'gadget.kick') (got.loose.kick = o), (got.kicks = fire(note, motor.aft).nozzles);
    got.gangs.push(...gangs(o));
    if (note.tip) got.nose = Math.max(got.nose, note.tip);
  }
  if (got.nose < 0) got.nose = new T.Box3().setFromObject(got.parts.reduce((g, o) => (g.add(o.clone()), g), new T.Group())).max.x;
  return got;
}
// Four fins of the same shape are one thing to draw, not four. The fins themselves stay, unseen, to say where each one is.
function gangs(part) {
  const sets = new Map();
  part.traverse(o => o.isMesh && o.userData.fold_x && sets.set(o.geometry, [...(sets.get(o.geometry) || []), o]));
  return [...sets].filter(([, l]) => l.length > 1).map(([shape, l]) => {
    const all = new T.InstancedMesh(shape, l[0].material, l.length),
      arms = l.map(o => {
        const arm = new T.Matrix4();
        o.visible = false;
        for (let p = o.parent; p !== part; p = p.parent) p.updateMatrix(), arm.premultiply(p.matrix);
        return arm;
      });
    all.castShadow = l[0].castShadow;
    all.receiveShadow = true;
    all.frustumCulled = false;
    part.add(all);
    return {
      place() {
        l.forEach((o, i) => (o.updateMatrix(), all.setMatrixAt(i, M.multiplyMatrices(arms[i], o.matrix))));
        all.instanceMatrix.needsUpdate = true;
      },
    };
  });
}
// A motor's notes, moved back by aft. jets is a plain list of numbers: x, y, z and radius for each nozzle.
function fire({ kind = 'rocket', tail, jets = [tail, 0, 0, 0.42] }, aft) {
  const nozzles = [];
  for (let i = 0; i < jets.length; i += 4) nozzles.push({ x: jets[i] + aft, y: jets[i + 1], z: jets[i + 2], r: jets[i + 3] });
  return { kind, tail: tail + aft, nozzles };
}
// How a fin answers the helm: { up, side, roll }, from where it stands round the body. Ones up front push the other way.
function way(o) {
  if (!o.userData.fold_x || o.userData.when) return null; // only tail fins and canards steer
  const a = o.parent.rotation.x,
    k = o.position.x > 0 ? -1 : 1;
  return { up: Math.sin(a) * k, side: Math.cos(a) * k, roll: 1 };
}
