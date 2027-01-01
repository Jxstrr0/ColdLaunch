// The shore: hills, trees, and what stands at each target.
// The targets are assets/models/shore.glb, built in Blender by tools/blender/shore.py. The plain shapes in this file stand
// in until that has loaded, or for good if it can't.
import * as T from 'three';
import { scene, mesh, box, cyl, std, rnd, seed, con, conD, army, dark, red, pale } from './kit.js';
import { land, river, spot } from '../sim/land.js';
import { pyre } from './fx.js';
import { sheet, rows } from './ground.js';
import { grow, clear } from './plants.js';
import { loader, unpack, forget } from './models.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
const O = new T.Object3D(),
  V = new T.Vector3(),
  shore = new T.Group(),
  woods = [], // the trees on show, one lot per target
  views = new Map(); // site -> { dish, guns, main, rub, scorch, burning }
scene.add(shore);
export let coast = null; // the place on show: a list of sites from makePlace()

// The model, once it is here: every piece by name, and the pictures for the ground.
export let kit = null;
export const ready = Promise.all([
  loader.loadAsync(new URL('../../assets/models/shore.glb', import.meta.url).href),
  ...['ground', 'scorch'].map(n => loader.turn().then(() => new T.TextureLoader().loadAsync(new URL(`../../assets/models/${n}.webp`, import.meta.url).href))),
])
  .then(([{ scene: model }, ...pics]) => {
    const [ground, scorch] = pics.map(map => {
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      // Painted on the grass: drawn right after the land and before anything stands on it, so it never fights with either.
      return new T.MeshStandardMaterial({
        map,
        color: '#b9b4ac', // as grey as the gravel round it
        roughness: 1,
        blending: T.CustomBlending, // see-through at the edges, but drawn with the solid things
        blendSrcAlpha: T.OneFactor,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8,
      });
    });
    const pieces = unpack(model);
    const paint = pieces.bunker.material;
    paint.side = T.FrontSide;
    paint.map.anisotropy = 4;
    kit = { pieces, paints: [paint], ground, scorch };
    if (coast) build(coast);
    return true;
  })
  .catch(e => (console.warn('The shore models did not load, so the plain ones stay.', e), false));

// Targets only the Western side meets are in a file of their own (tools/blender/shore_west.py), fetched the first time a place has one.
const WEST = ['barn', 'jetty', 'launchpost', 'weather', 'relay', 'records'];
let more = true; // a promise of that file, once it has been asked for
const fetchMore = () =>
  loader
    .loadAsync(new URL('../../assets/models/shore_west.glb', import.meta.url).href)
    .then(async ({ scene: model }) => {
      const pieces = unpack(model),
        paint = pieces.barn.material;
      paint.side = T.FrontSide;
      paint.map.anisotropy = 4;
      if (!kit) await ready;
      if (!kit) return false;
      Object.assign(kit.pieces, pieces);
      kit.paints.push(paint);
      if (coast?.some(m => WEST.includes(m.look))) build(coast);
      return true;
    })
    .catch(e => (console.warn('The Western shore models did not load, so the plain ones stay.', e), false));
// For the tools: every model the place on show needs.
export const full = async () => (await ready) && more;

// Which model a target is. A mission can name one with look; otherwise its kind and its numbers decide.
export const lookOf = m =>
  m.look ||
  (m.dummy && 'decoy') ||
  { radar: m.jams ? 'jammer' : 'radar_post', bunker: m.armour === 2 ? 'vault' : 'bunker', nest: 'battery', hut: 'cabin' }[m.kind];
const FLAK = { barn: [], jetty: [[-16, -34], [-16, 34]], launchpost: [[-34, -26], [-34, 26]],  bunker: [[-20, -30], [-20, 30]], vault: [[-36, -26], [-36, 26]] },
  FLAK_ELSE = [[-24, -26], [-26, 14], [0, 34]],
  YARD = [[30, -34], [38, -17], [40, 14], [34, 32], [14, 46], [8, -46]],
  CLUTTER = {
    radar: ['prop_power', 'prop_cabin', 'prop_truck', 'prop_tower', 'prop_tent'],
    hut: ['prop_truck', 'prop_stores', 'prop_power'],
    barn: ['prop_truck'], // a watchtower would give it away
    else: ['prop_truck', 'prop_stores', 'prop_tent', 'prop_tower', 'prop_truck', 'prop_cabin'],
  };
// A target from the model. Everything that never moves is joined into one mesh, to keep the phone's work down.
function real(s, m, v) {
  const look = lookOf(m),
    { pieces } = kit,
    still = [],
    fixed = (name, x, z, turn = 0) =>
      still.push(pieces[name].geometry.clone().applyMatrix4(O.matrix.makeRotationY(turn).setPosition(x, 0, z))),
    skin = (name, p) => mesh(pieces[name].geometry, pieces[name].material, p),
    flat = (r, mat, order) => {
      const q = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), mat);
      q.position.y = 0.1;
      q.receiveShadow = true;
      q.renderOrder = order;
      s.add(q);
      return q;
    },
    // A part that swings, with its own moving parts still on it.
    part = (name, p, x = 0, z = 0) => {
      const q = skin(name, p);
      q.position.copy(pieces[name].position).add(V.set(x, 0, z));
      for (const c of pieces[name].children) if (c.isMesh) part(c.name, q);
      return q;
    };
  flat(66, kit.ground, -2);
  v.scorch = flat(34, kit.scorch, -1);
  v.main = skin(look, s);
  for (const c of pieces[look].children) {
    const q = part(c.name, v.main);
    if (c.name === 'barn_gun') (q.tip = q.children[0]), (q.most = 0.4), v.guns.push(q); // it can only look out of the door
    else v[{ jam_head: 'fan', wind_sock: 'fan', wind_cups: 'cups' }[c.name] || 'dish'] = q;
  }
  v.rub = skin(look === 'radar_post' ? 'radar_wreck' : look + '_wreck', s);
  if (m.guns && !m.dummy)
    for (const [x, z] of FLAK[look] || FLAK_ELSE) {
      fixed('aagun', x, z);
      const g = part('aagun_turn', s, x, z);
      g.tip = g.children[0];
      v.guns.push(g);
    }
  // The rules send a site's own missiles up from 24 m out and 30 m along.
  if (m.radar && !m.dummy)
    for (const [x, z] of m.twin ? [[-24, 30], [-20, -43]] : [[-24, 30]]) {
      fixed('launcher', x, z);
      v.racks.push(part('launcher_turn', s, x, z));
    }
  const props = [...(CLUTTER[look] || CLUTTER[m.kind] || CLUTTER.else)];
  for (const [x, z] of YARD) {
    if (!props.length) break;
    const [name] = props.splice((rnd() * props.length) | 0, 1);
    fixed(name, x + (rnd() - 0.5) * 5, z + (rnd() - 0.5) * 5, name === 'prop_tower' ? 0 : ((rnd() * 4) | 0) * (Math.PI / 2) + (rnd() - 0.5) * 0.5);
  }
  if (still.length) mesh(mergeGeometries(still), kit.paints[0], s);
  for (const g of still) g.dispose();
}

function turret(p, guns, x, z) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  p.add(g);
  cyl(g, con, 6, 7, 3, 0, 1, 0);
  const h = new T.Group();
  h.position.y = 4;
  g.add(h);
  box(h, army, 5, 2.6, 4, 0, 0, 0);
  for (const s of [-0.9, 0.9]) {
    const b = cyl(h, dark, 0.28, 0.28, 7, -5, 0.7, s, 7);
    b.rotation.z = Math.PI / 2;
  }
  guns.push(h);
  return g;
}
function dish(p, x, z) {
  cyl(p, pale, 2.4, 3.6, 16, x, 8, z, 8);
  const g = new T.Group();
  g.position.set(x, 18, z);
  p.add(g);
  const d = mesh(new T.SphereGeometry(8, 16, 6, 0, 6.3, 0, 1), std('#c9cdbd', { side: 2 }), g, 5.5, 0, 0);
  d.rotation.z = Math.PI / 2;
  d.scale.set(1, 0.6, 1);
  cyl(g, red, 0.4, 0.4, 6, -3, 0, 0, 6).rotation.z = Math.PI / 2;
  box(g, army, 3, 4, 4, 1.5, 0, 0);
  return g;
}

/** The coast is out of sight from the home port, so its pictures' memory goes back too. They are sent again at sea. */
export function show(yes) {
  if (shore.visible === yes) return;
  shore.visible = yes;
  if (!yes && kit) forget(...kit.paints, kit.ground, kit.scorch);
}
// Draw a whole coast. Each site gets its own strip, so strips out of view cost nothing.
export function build(place) {
  coast = place;
  if (more === true && place.some(m => WEST.includes(m.look))) more = fetchMore();
  for (const g of woods.splice(0)) clear(g);
  const keep = new Set(kit && Object.values(kit.pieces).map(q => q.geometry));
  shore.traverse(q => q.geometry && !keep.has(q.geometry) && q.geometry.dispose());
  shore.clear();
  views.clear();
  const S = place.shore || place; // ships are drawn by ships.js
  S.forEach((m, i) => {
    const before = S[i - 1],
      after = S[i + 1];
    site(m, before ? (before.z + m.z) / 2 : m.z - 1300, after ? (after.z + m.z) / 2 : m.z + 1300);
    for (const q of [m, ...(m.pads || [])]) {
      if (q.kind !== 'ship') stand(q); // behind a ship there is only the coast
      if (q.dead) fall(q);
    }
  });
}
// The land the flights are judged by, carried on past the last target into mountains, so the world doesn't stop there.
const BACK = 900;
function countryside(m, z0, z1) {
  const S = coast.shore || coast,
    x1 = Math.max(...S.map(q => q.L + (q.back || 1100))), // back: how far the hills go on behind it
    yards = [m, ...(m.pads || [])].map(spot),
    yard = (x, z) => Math.min(...yards.map(([a, , b]) => Math.hypot(x - a, z - b))), // metres to the nearest target
    one = S[0].seed, // the same for every strip, so they meet at their edges
    high = (x, z) => {
      const y = land(coast, x, z),
        k = S.isle ? 0 : Math.min(1, Math.max(0, (x - x1) / BACK)); // nothing but sea behind an island
      return k ? y + k * k * (3 - 2 * k) * (190 + 80 * Math.sin(z * 0.0041 + one) + 50 * Math.sin(z * 0.011 + x * 0.006)) : y;
    },
    // Forest grows in patches, not on the beach, the tops or the yard of a target.
    wood = (x, z, y) => {
      const n = Math.sin(x * 0.0083 + one * 2) * Math.cos(z * 0.0069 - one) + 0.6 * Math.sin(x * 0.021 - z * 0.017) + 0.35 * Math.sin(z * 0.047 + x * 0.031);
      return Math.max(0, Math.min(1, 0.5 + n * 0.95)) * Math.min(1, Math.max(0, (y - 5) / 6)) * Math.min(1, Math.max(0, (170 - y) / 50)) * Math.min(1, Math.max(0, (yard(x, z) - 95) / 50));
    },
    many = Math.max(1, Math.min(1.5, S.length / 3)), // a coast with many targets is drawn a little coarser
    first = m === S[0],
    last = m === S[S.length - 1],
    zs = rows(first ? z0 - 1500 : z0, last ? z1 + 1500 : z1, m.z || 0, 14 * many, 150, 120),
    xs = [];
  for (let x = 196; x <= x1; x += 17 * many) xs.push(x);
  for (let x = xs.at(-1), d = 30; x < x1 + BACK + 700; d *= 1.3) xs.push((x += d));
  shore.add(sheet(xs, zs, high, wood));
  const trees = [],
    rocks = [];
  for (let t = 0; trees.length < 4200 && t < 30000; t++) {
    const x = 480 + rnd() * (m.L + 700),
      z = river(m, x) + (rnd() < 0.5 ? -1 : 1) * (50 + Math.pow(rnd(), 1.25) * 620);
    if (z < z0 || z > z1) continue;
    const y = land(coast, x, z),
      k = wood(x, z, y);
    if (rnd() > k ** 3 + (k > 0.05 ? 0.012 : 0)) continue;
    // Broad trees low down, firs higher, but each patch leans one way or the other.
    const r = rnd(),
      kind = y + 22 * Math.sin(x * 0.013 + z * 0.009) < 28 ? (r < 0.4 ? 2 : r < 0.65 ? 3 : r < 0.85 ? 1 : 0) : r < 0.66 ? 0 : r < 0.8 ? 1 : r < 0.92 ? 3 : 2;
    trees.push({ x, y: y - 0.3, z, kind, high: kind === 3 ? 1.8 + rnd() * 2.6 : (kind === 0 ? 10 : 8) + rnd() * 8, turn: rnd() * 6.3, tint: 1.05 + rnd() * 0.65 });
  }
  // Boulders lie along the waterline, and some have rolled down from the cliffs.
  for (let t = 0; rocks.length < 260 && t < 9000; t++) {
    const x = 300 + rnd() * (m.L + 200),
      z = river(m, x) + (rnd() - 0.5) * (t % 3 ? 190 : 1200);
    if (z < z0 || z > z1 || yard(x, z) < 75) continue;
    const y = land(coast, x, z);
    if (y < -2.2 || y > 3 && rnd() > 0.02) continue;
    const size = 0.6 + Math.pow(rnd(), 3) * 4.2;
    rocks.push({ x, y: y - size * 0.15, z, size, tall: 0.7 + rnd() * 0.5, turn: rnd() * 6.3 });
  }
  woods.push(grow(shore, trees, rocks));
}
function site(m, z0, z1) {
  seed((40 + m.seed * 100) | 0);
  countryside(m, z0, z1);
}
// What stands at a site.
function stand(m) {
  const v = { dish: null, guns: [], racks: [], burning: 0 },
    [tx, , tz] = spot(m),
    s = new T.Group();
  s.position.set(tx, 6, tz);
  shore.add(s);
  (kit?.pieces[lookOf(m)] ? real : plain)(s, m, v);
  v.rub.visible = false;
  if (v.scorch) v.scorch.visible = false;
  views.set(m, v);
}
// The same target in plain shapes.
function plain(s, m, v) {
  cyl(s, conD, 58, 60, 2, 0, -0.8, 0, 24);
  const main = new T.Group();
  s.add(main);
  if (m.kind === 'bunker') {
    const d = mesh(new T.SphereGeometry(19, 14, 6, 0, 6.3, 0, 1.5), con, main, 0, -1, 0);
    d.scale.y = 0.62;
    box(main, conD, 10, 7, 26, -15, 3, 0);
    box(main, dark, 1, 1.6, 20, -20.4, 4.6, 0);
    cyl(main, red, 0.3, 0.3, 10, 6, 14, 0, 6);
    turret(s, v.guns, -20, -30);
    turret(s, v.guns, -20, 30);
  } else if (m.kind === 'hut') {
    // an unarmed cabin with a tall listening mast
    box(main, pale, 13, 5, 8, 0, 2.5, 0);
    box(main, red, 14, 0.8, 9, 0, 5.4, 0);
    box(main, dark, 0.2, 1.6, 2, -6.6, 3, 1.5);
    cyl(main, conD, 0.25, 0.5, 26, 9, 13, 0, 6);
    for (const y of [12, 18, 24]) box(main, conD, 0.2, 0.2, 7, 9, y, 0);
  } else {
    v.dish = dish(main, 0, 0);
    box(main, army, 12, 6, 9, 12, 3, -10);
    box(main, army, 9, 5, 7, 10, 2.5, 12);
    if (m.guns) {
      turret(s, v.guns, -24, -26);
      turret(s, v.guns, -26, 14);
      turret(s, v.guns, 0, 34);
    }
  }
  if (m.radar)
    for (const a of [-1, 0, 1]) {
      const b = cyl(s, pale, 1.1, 1.1, 9, -24, 5, 30 + a * 3, 8);
      b.rotation.z = 0.5;
    }
  for (let i = 0; i < 9; i++)
    box(s, i % 2 ? army : conD, 3 + rnd() * 3, 2.5, 3, 25 + rnd() * 24, 1, (rnd() - 0.5) * 70);
  const rub = new T.Group();
  s.add(rub);
  for (let i = 0; i < 26; i++) {
    const b = box(
      rub,
      i % 3 ? conD : dark,
      2 + rnd() * 6,
      1.5 + rnd() * 5,
      2 + rnd() * 6,
      (rnd() - 0.5) * 30,
      rnd() * 3,
      (rnd() - 0.5) * 30,
    );
    b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
  }
  Object.assign(v, { main, rub });
}
// Swap a target for its rubble.
export function wreck(m) {
  fall(m);
  if (views.has(m)) views.get(m).burning = 60;
}
function fall(m) {
  const v = views.get(m);
  if (!v) return; // a ship settles by itself
  v.main.visible = false;
  v.rub.visible = true;
  if (v.scorch) v.scorch.visible = true;
  for (const g of v.guns) (g.tip || g).rotation.z = 0.16; // nobody is aiming them now
}
/** Put a target back to how it stood at another time. gone: how many seconds after it was finished, or null if it was not. */
export function rewind(m, gone) {
  const v = views.get(m);
  if (!v) return;
  if (gone !== null) return void (fall(m), (v.burning = 60 - gone));
  v.main.visible = true;
  v.rub.visible = false;
  if (v.scorch) v.scorch.visible = false;
  for (const g of v.guns) (g.tip || g).rotation.z = 0;
  v.burning = 0;
}
// Where a site's guns fire from, picked at random.
export function muzzle(m, out) {
  const g = views.get(m)?.guns || m.guns3d;
  if (!g?.length) return null;
  const q = g[(Math.random() * g.length) | 0];
  return (q.tip || q).getWorldPosition(out);
}
// Dishes and guns follow the nearest missile.
export function tick(dt, clock, flights) {
  for (const [m, v] of views) {
    const [x, y, z] = spot(m);
    if (m.dead) {
      // It burns for a minute, so a site you have hit can be told from the sea.
      if (v.burning > 0 && v.burning < 57.4) // the fire itself, once the blast has cleared
        pyre(v, dt, x, y + 1, z, 1, Math.min(1, v.burning / 45));
      v.burning -= dt;
      continue;
    }
    let f = null,
      near = 2500;
    for (const q of flights) {
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < near) [f, near] = [q, d];
    }
    if (v.dish) v.dish.rotation.y = f?.seen ? Math.atan2(f.z - z, x - f.x) : clock * 0.8;
    if (v.fan) v.fan.rotation.y = Math.sin(clock * 0.35) * 0.7;
    if (v.cups) v.cups.rotation.y = clock * 4;
    if (!f) continue;
    for (const g of v.racks) g.rotation.y = Math.atan2(f.z - z - g.position.z, x + g.position.x - f.x);
    for (const g of v.guns) {
      g.getWorldPosition(V);
      g.rotation.y = Math.atan2(f.z - V.z, V.x - f.x);
      if (g.most) g.rotation.y = Math.max(-g.most, Math.min(g.most, g.rotation.y));
      (g.tip || g).rotation.z = -Math.max(0, Math.min(g.most || 0.9, Math.atan2(f.y - V.y, Math.hypot(f.x - V.x, f.z - V.z))));
    }
  }
}
