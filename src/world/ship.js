// The ship you serve on. First the small missile boat: low grey hull, red-brown deck, four big angled tubes, a gun at each end.
// The real model is assets/models/boat.glb, built in Blender by tools/blender/. The plain one at the bottom of this file
// stands in until that has loaded, or for good if it can't.
// Bigger ships come in through setShip(), further down. The bow points along +x.
import * as T from 'three';
import { scene, mesh, box, cyl, std, rnd, seed, dark, red, pale, hullGrey, grey, lite } from './kit.js';
import { SHIPS } from '../data/ships.js';
import { heightAt, ride, wake } from './sea.js';
import { span } from './sky.js';
import { emit } from './smoke.js';
import { spray } from './lens.js';
import { loader } from './models.js';
import { marks } from './scars.js';
import { shipPaint } from './paint.js';
import { rig, deckLamps } from './rig.js';
import { makeSilos } from './silo.js';
import { lean } from './lean.js';
export const ship = new T.Group();
ship.rotation.order = 'YZX';
scene.add(ship);
let radar;
// Launch hatches in the foredeck. hatch(i, k, spent) opens one: 0 shut, 1 wide open, and a little more for a bounce. spent: its
// missile has gone, so it is sooty. hatchAt(i) is the middle of its mouth. The lids and shafts are in silo.js.
export const hatch = (i, k, spent) => aboard.silos?.set(i, k, spent);
// hatchTube(i) says whether it is one of the big angled side tubes, which throw a missile ahead instead of straight up.
// Until a ship has loaded, her hatches are where data/ships.js says.
const hatchOf = i => SHIPS[wanted].hatches[i] || kit.hatches[i];
export const hatchAt = i => {
  const h = hatchOf(i),
    spot = aboard.spots?.[i];
  return spot ? ship.localToWorld(spot.clone().setY(spot.y + (h.tube ? 0 : 0.25))) : from(h.x, 6, h.z);
};
export const hatchTube = i => !!hatchOf(i).tube;
// Cut in her cells, once their file is here. Until then, or if it can't be had, she keeps the plain shut lids of her own model.
async function cutCells(K, name, model) {
  const { hatches, side = 'red' } = SHIPS[name],
    plain = K.group.getObjectByName('lids');
  K.spots = hatches.map((_, i) => model.getObjectByName(`hatch_${i}`).position.clone());
  K.silos = await makeSilos(side, hatches, K.spots, deckLamps(model)).catch(e => (console.warn('The launch cells did not load, so the plain lids stay.', e), null));
  if (!K.silos) return;
  plain?.removeFromParent();
  K.group.add(K.silos.group);
}
// The gun mounts, in the order of the ship's list in data/ships.js. A mount's node is gun_bow, then gun_stern, unless
// that list names it. turn swings about its y axis, tip raises the barrels about its z axis, and muzzle
// marks where the flash goes. They are found by name, so a new ship model only has to use the same names.
export const mounts = list =>
  list.map((m, i) => m.node || ['gun_bow', 'gun_stern'][i]).map(n => ({
    turn: ship.getObjectByName(n),
    tip: ship.getObjectByName(n + '_barrels'),
    muzzle: ship.getObjectByName(n + '_muzzle'),
  }));
// A spot in the ship's own terms (ahead, up, to starboard), in the world.
export const from = (x, y, z, out = new T.Vector3()) => {
  const c = Math.cos(ship.rotation.y),
    s = Math.sin(ship.rotation.y);
  return out.set(ship.position.x + x * c + z * s, y, ship.position.z - x * s + z * c);
};
// Put the ship where the captain has it. moved is how far it went this frame, for the wake.
const V = new T.Vector3(),
  sit = { y: 0, pitch: 0, roll: 0 };
/** What damage does to how she lies: lean to starboard and nose up in radians, down in metres. blind: her main
 *  radar has stopped. Set by damage.js. */
export const hurt = { lean: 0, nose: 0, down: 0, blind: false };
// A missile thrown out of her pushes her down where it stood. She goes under it, then comes back up, slowly, like a heavy thing on water.
const push = { y: 0, pitch: 0, roll: 0, vy: 0, vp: 0, vr: 0 };
/** Hatch i throws out a missile, k times the size of a small one. */
export function jolt(i, k = 1) {
  const h = hatchOf(i),
    { long = 72, wide = 12 } = kit,
    small = (k * 72) / long;
  push.vy -= 2.6 * small;
  push.vp -= (0.1 * small * h.x) / (long / 2) + 0.025 * small;
  push.vr += (0.3 * small * h.z) / (wide / 2);
}
// One step of her springing back. [how stiff, how soon it dies away]
function spring(dt) {
  for (const [a, v, stiff, damp] of [['y', 'vy', 20, 4], ['pitch', 'vp', 14, 3], ['roll', 'vr', 9, 2]]) {
    push[v] -= (stiff * push[a] + damp * push[v]) * dt;
    push[a] += push[v] * dt;
  }
}
let last = 0,
  dipped = 0;
export function place({ x, z, heading }, moved, clock) {
  // She heaves and rolls on the waves under her, but heavily: a hull this long doesn't follow every bump.
  const { long = 72, wide = 12 } = kit,
    big = long / 72,
    r = ride(x, z, heading, clock, long, wide),
    spin = Math.min(0.1, clock - last),
    k = 1 - Math.exp(-2.5 * spin);
  last = clock;
  sit.y += (r.y * 0.8 - sit.y) * k;
  sit.pitch += (r.pitch * 0.75 - sit.pitch) * k;
  sit.roll += (r.roll * 0.6 - sit.roll) * k;
  spring(Math.max(0, spin));
  ship.position.set(x, sit.y - hurt.down + push.y, z);
  ship.rotation.set(sit.roll + hurt.lean + push.roll, -heading, sit.pitch + hurt.nose + push.pitch);
  wake(x, z, heading, moved, long, wide);
  ship.updateMatrixWorld();
  marks.uShip.value.copy(ship.matrixWorld).invert();
  aboard.silos?.tick(spin);
  aboard.radars.forEach((r, i) => (r.rotation.y += hurt.blind && !i ? 0 : spin * [1.6, -0.9, 0.35, 0.5][i]));
  // Spray: low and steady at the bow, white water astern, and a burst thrown up when she puts her nose into a wave
  // under way. One that is stopped and settling only wallows.
  const wash = (x, y, z, r, life, up, side, grow, cover) => {
    from(x, 0, z, V);
    const h = heightAt(V.x, V.z, clock);
    emit({ x: V.x, y: h + y, z: V.z, r, life, c: '#eaf0f0', to: '#cddadb', v: [-Math.sin(heading) * side, up, Math.cos(heading) * side], grow, cover, drag: 2.4, from: 13 + Math.random() * 9, floor: h - 0.3 });
  };
  const bow = kit.stem || 37,
    any = Math.random;
  // How far out her side is at x. Mist is born clear of it by its own size, or her plates would cut it off along a hard edge.
  const skin = x => Math.min(wide / 2, 1 + ((bow - x) / bow) * wide * 0.75);
  // A sheet of water peeling off the hull at x, on side k: up, outwards, and left behind. No two lean or start alike.
  // sunk: how much of it stays under, for a wide low one.
  const sheet = (x, k, r, life, cover, wait = 0, sunk = 0.25) => {
    from(x, 0, k * (skin(x) + r * 0.3), V);
    const out = 3 + r * 1.6;
    emit({ film: 'spray', up: true, lean: (any() - 0.5) * 0.9, x: V.x, y: heightAt(V.x, V.z, clock) - 0.5 - r * sunk, z: V.z, r, life, c: '#f1f4f2', to: '#dfe6e6', v: [-Math.sin(heading) * out * k + Math.cos(heading) * 4, 0, Math.cos(heading) * out * k + Math.sin(heading) * 4], grow: 0.3 + any() * 0.3, cover, drag: 0.7, from: 4 + any() * 9, till: 19 + any() * 7, floor: heightAt(V.x, V.z, clock) - 0.5, wait });
    // and the mist it breaks into
    if (sunk < 0.5)
      for (let i = 0; i < 2; i++) wash(x - any() * 4, r * (0.2 + any() * 0.5), k * (skin(x) + r * (0.5 + any() * 0.9) + 1), r * (0.4 + any() * 0.3), life * (1 + any() * 0.6), 2 + r * (0.6 + any()), k * out, 1.6, 0.48);
  };
  for (const k of [-1, 1]) {
    // the white water she always pushes aside, thickest at the stem: wide, low and unbroken
    for (let i = 0; i < 3; i++) {
      const aft = any() ** 1.6 * 15 * big;
      if (any() < moved * 0.9) sheet(bow - 1 - aft, k, (1.5 + any() * 1.1) * Math.sqrt(big), 0.7 + any() * 0.5, 0.6, 0, 0.75 + any() * 0.35);
    }
    const aft = any() * 9 * big;
    if (any() < moved * 0.5) wash(bow - aft, 0.6, k * (skin(bow - aft) + 1.6 + any() * 2), 0.5 + any() * 0.4, 0.9 + any() * 0.5, 2 + any() * 3 * big, k * (6 + any() * 3), 2, 0.26);
  }
  if (any() < moved * 0.4) wash(2 - long / 2, 0.2, (any() - 0.5) * wide * 0.7, 1, 1.5, 1, 0, 1.6, 0.4);
  from(bow, 0, 0, V);
  const dip = heightAt(V.x, V.z, clock) - (sit.y + Math.sin(sit.pitch) * bow);
  if (dip > 1.1 && dipped <= 1.1 && moved > 0 && hurt.down < 0.4) {
    // the harder she falls into it, the higher it goes
    const hard = Math.min(1.5, 0.75 + (dip - dipped) / Math.max(0.02, moved) / 5) * Math.sqrt(big);
    spray(V.x, V.z, 0.7 * hard, 100 + 30 * big);
    // it starts at the stem and runs aft, lower as it goes, and each side breaks in its own way
    for (const k of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const back = (i + any() * 0.9) * 2.3 * big;
        sheet(bow + 1.5 - back, k, (4.3 - i * 0.42) * (0.65 + any() * 0.55) * hard, 1.1 + any() * 0.7, 0.85, i * 0.045 + any() * 0.06);
      }
    // and the wind carries the finest of it back over the deck
    for (let i = 0; i < 12; i++) wash(bow - 1 - any() * 8 * big, 2 + any() * 4 * hard, (any() - 0.5) * 5, 0.8 + any() * 0.8, 1.5 + any() * 1.2, 7 + any() * 8, (any() - 0.5) * 12, 2.6, 0.32);
  }
  dipped = dip;
}
{
  seed(77);
  const deck = std('#7c3f2e'),
    glass = std('#26383d', { roughness: 0.2 });
  const s = new T.Shape();
  s.moveTo(-32, -6);
  s.lineTo(18, -6);
  s.quadraticCurveTo(32, -4.5, 40, 0);
  s.quadraticCurveTo(32, 4.5, 18, 6);
  s.lineTo(-32, 6);
  s.closePath();
  const ext = (d, m, y, k = 1) => {
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const q = mesh(g, m, ship, 0, y, 0);
    q.scale.set(k, 1, k);
    return q;
  };
  ext(1.5, std('#8c2c20'), -0.7, 0.97);
  ext(4, hullGrey, 0.6);
  ext(0.25, deck, 4.6, 0.985);
  for (let i = 0; i < 5; i++) box(ship, dark, 1.1, 0.7, 0.06, -20 + i * 9, 3.3, 6.02);
  {
    const rust = std('#7a4a30');
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        box(
          ship,
          rust,
          0.3 + rnd() * 0.9,
          0.7 + rnd() * 2,
          0.05,
          -29 + i * 5.4 + rnd() * 2,
          2.9 - rnd() * 1.2,
          s * 6.01,
        );
  }
  box(ship, grey, 26, 3, 7, -5, 6.2, 0);
  box(ship, lite, 10, 3.4, 6.2, 1, 9.2, 0);
  box(ship, glass, 1, 1.1, 5.4, 5.7, 9.9, 0);
  box(ship, lite, 5, 1.8, 4.4, -0.5, 11.7, 0);
  for (const z of [-1.3, 1.3])
    for (const x of [-1.6, 1.6]) {
      const b = cyl(ship, grey, 0.16, 0.22, 9, -4 + x, 16, z, 6);
      b.rotation.set(-z * 0.09, 0, x * 0.08);
    }
  box(ship, grey, 3, 0.3, 3, -4, 18, 0);
  box(ship, grey, 2.2, 0.3, 2.2, -4, 20.5, 0);
  radar = box(ship, dark, 0.5, 1.4, 5.4, -4, 21.7, 0);
  mesh(new T.SphereGeometry(1.7, 12, 8), pale, ship, -12, 10.5, 0);
  cyl(ship, grey, 0.8, 1.1, 2, -12, 8.6, 0);
  for (const [i, x] of [25, -26].entries()) {
    const name = i ? 'gun_stern' : 'gun_bow';
    cyl(ship, grey, 1.9, 2.1, 1.6, x, 5.6, 0);
    const turn = new T.Group(),
      tip = new T.Group(),
      muzzle = new T.Object3D();
    turn.name = name;
    turn.position.set(x, 6.5, 0);
    ship.add(turn);
    mesh(new T.SphereGeometry(1.9, 12, 7), lite, turn);
    tip.name = name + '_barrels';
    tip.position.set(0.6, 0.8, 0);
    turn.add(tip);
    for (const z of [-0.45, 0.45]) {
      cyl(tip, dark, 0.16, 0.16, 5, 2.4, 0, z, 6).rotation.z = Math.PI / 2;
      cyl(tip, dark, 0.26, 0.26, 0.7, 4.7, 0, z, 6).rotation.z = Math.PI / 2;
    }
    muzzle.name = name + '_muzzle';
    muzzle.position.x = 5.2;
    tip.add(muzzle);
  }
  box(ship, grey, 10.4, 0.9, 6, 14.6, 5.2, 0);
  for (const h of SHIPS.boat.hatches) box(ship, h.long ? red : lite, 2.3, 0.25, 2.3, h.x, 5.75, h.z);
  for (const z of [-5.2, 5.2])
    for (const x of [-17, 3]) {
      const g = new T.Group();
      g.position.set(x + 4, 7.2, z);
      g.rotation.z = 0.24;
      ship.add(g);
      const b = cyl(g, hullGrey, 1.55, 1.55, 14, 0, 0, 0, 14);
      b.rotation.z = Math.PI / 2;
      for (const k of [-5, 0, 5]) {
        const r = cyl(g, grey, 1.75, 1.75, 0.5, k, 0, 0, 14);
        r.rotation.z = Math.PI / 2;
      }
      const c = cyl(g, red, 1.4, 1.4, 0.3, 7, 0, 0, 14);
      c.rotation.z = Math.PI / 2;
      box(g, grey, 2, 3, 1.2, -3, -2, 0);
    }
}

// Every ship you can serve on has her own group, and only the one you are aboard is in the world. The boat's is made of
// everything built above. The others are loaded when they are first needed.
const KITS = { boat: { group: new T.Group(), radars: [radar], loaded: null } };
KITS.boat.group.add(...ship.children);
ship.add(KITS.boat.group);
let aboard = KITS.boat,
  wanted = 'boat';
/** Goes up by one whenever the ship's parts change, so the guns know to look for them again. */
export let refits = 0;
/** Whose ship you are on: 'red' or 'blue'. */
export const ours = () => SHIPS[wanted].side || 'red';
/** What you are serving on: its entry in data/ships.js. The cameras read long and view from it. */
export let kit = SHIPS.boat;

// How each model's paint behaves close up. pane: where window glass sits in her picture (see tools/blender/README.md). The boat's own
// picture has her plates and dents already.
const PAINT = { boat: { plates: 0, rust: 0.35, pane: [4 / 21, 5 / 21, -1, 0.03] }, cruiser: { rust: 0.6 }, escort: { rust: 0.26 }, thornhaven: { rust: 0.2 }, salvage: { rust: 0.9 }, sweeper: { rust: 0.7 }, barge: { rust: 1 }, destroyer: { rust: 0.28 }, frigate: { rust: 0.36 }, flagship: { rust: 0.2 }, hunter: { rust: 0.3 }, patrol: { rust: 0.6 }, raider: { rust: 0.5 }, tender: { rust: 0.8 }, launchbarge: { rust: 1 } };
/** A model from assets/models, ready to cast shadows. ships.js uses it too. first: this is the ship you are
 *  aboard, so she comes before anything else, and her paint can show damage. */
export const loadModel = (name, first) =>
  loader[first ? 'loadFirst' : 'loadAsync'](new URL(`../../assets/models/${name}.glb`, import.meta.url).href).then(({ scene: model }) => {
    const look = { rust: 0.5, pane: [0, 2 / 32, 0.981, 2], ...PAINT[name], own: !!first, lamps: deckLamps(model) },
      done = new Map();
    model.traverse(o => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.castShadow = !/^(lids$|lrsam_)/.test(o.name); // a shut lid's shadow falls on itself
      if (o.castShadow && o.geometry.index.count > 60000) lean(o, 0.3);
      o.material.side = T.FrontSide;
      if (o.material.map) o.material.map.anisotropy = 4;
      // A target's moving parts don't know where on her they sit, so they get a paint of their own.
      const loose = !first && o.name !== 'hull',
        key = o.material.uuid + loose;
      if (!done.has(key)) done.set(key, shipPaint(loose ? o.material.clone() : o.material, { ...look, hull: !loose }));
      o.material = done.get(key);
    });
    return model;
  });

// In the file a gun's house is itself the thing that turns. Put it inside a group instead, as on the boat, so the house can
// be hidden while you look out of it without the barrels going too.
function pivot(o) {
  const g = new T.Group();
  g.name = o.name;
  g.position.copy(o.position);
  g.quaternion.copy(o.quaternion);
  o.parent.add(g);
  o.removeFromParent();
  g.add(...o.children);
  mesh(o.geometry, o.material, g);
}
const loadBoat = () =>
  (KITS.boat.loaded ??= loadModel('boat', true)
    .then(dressBoat)
    .catch(e => (console.warn('The ship model did not load, so the plain one stays.', e), false)));
/** The boat as scenery, while you serve on something bigger (alongside.js). Hatches shut. */
export function lendBoat() {
  if (aboard === KITS.boat) return null;
  loadBoat();
  SHIPS.boat.hatches.forEach((_, i) => KITS.boat.silos?.set(i, 0));
  KITS.boat.silos?.tick(0);
  return KITS.boat.group;
}
/** Go aboard another ship from data/ships.js. Resolves to true once she is in, or false if you are still on the last one. */
export async function setShip(name) {
  wanted = name;
  try {
    localStorage.setItem('cold-launch-ship', name); // index.html sends for her early next time
  } catch {}
  if (name === 'boat') {
    // she is there already, in plain shapes until her model comes
    board(name);
    return loadBoat();
  }
  if (!KITS[name]) {
    KITS[name] = { group: null, radars: [] };
    KITS[name].loaded = loadModel(name, true)
      .then(model => {
        const at = n => model.getObjectByName(n);
        for (const { node } of SHIPS[name].mounts) pivot(at(node)), pivot(at(node + '_barrels'));
        KITS[name].group = model;
        rig(model, { side: SHIPS[name].side || 'red', long: SHIPS[name].long });
        cutCells(KITS[name], name, model);
        for (let i = 0; at(`radar_${i}`); i++) KITS[name].radars.push(at(`radar_${i}`));
        return true;
      })
      .catch(e => (console.warn(`The ${name} did not load.`, e), delete KITS[name], false));
  }
  if (!KITS[name].group && !(await KITS[name].loaded)) return false;
  if (wanted !== name) return false; // changed ships again while she was loading
  board(name);
  return true;
}
function board(name) {
  if (aboard === KITS[name]) return;
  ship.remove(aboard.group);
  // Her pictures leave the graphics chip. They go back by themselves if you ever serve on her again.
  aboard.group.traverse(o => o.material && Object.values(o.material).forEach(v => v?.isTexture && v.dispose()));
  aboard = KITS[name];
  kit = SHIPS[name];
  ship.add(aboard.group);
  span((kit.long || 72) * 0.6);
  refits++;
}

// Swap in the boat's Blender model. The guns and their pivots stay the same objects, so anything already holding on
// to them keeps working: only what they are made of changes.
function dressBoat(model) {
    const boat = KITS.boat.group,
      plain = boat.children.filter(o => !/^gun_/.test(o.name)),
      skin = name => {
        const { geometry, material } = model.getObjectByName(name);
        material.side = T.FrontSide;
        material.map.anisotropy = 4;
        return mesh(geometry, material, new T.Group());
      },
      // Empties a pivot of its plain shapes, moves it to where the model has it, and fills it again.
      refit = (pivot, name) => {
        for (const o of pivot.children.filter(o => o.isMesh)) pivot.remove(o), o.geometry.dispose();
        pivot.position.copy(model.getObjectByName(name).position);
        pivot.add(skin(name));
      };
    for (const gun of ['gun_bow', 'gun_stern']) {
      for (const n of [gun, gun + '_barrels']) refit(boat.getObjectByName(n), n);
      boat.getObjectByName(gun + '_muzzle').position.copy(model.getObjectByName(gun + '_muzzle').position);
    }
    for (const o of plain) boat.remove(o), o.traverse(q => q.geometry?.dispose());
    const radar = new T.Group();
    refit(radar, 'radar');
    boat.add(skin('hull'), radar, model.getObjectByName('lids'));
    cutCells(KITS.boat, 'boat', model);
    // the marks for her flags and lamps, which rig.js looks for
    const marked = [];
    model.traverse(o => /^(flag|lamp)_/.test(o.name) && marked.push(o));
    if (marked.length) boat.add(...marked);
    rig(boat, { side: 'red', long: 72 });
    KITS.boat.radars = [radar];
    return true;
}
