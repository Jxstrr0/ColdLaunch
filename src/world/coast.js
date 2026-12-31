// The shore: hills, trees, and what stands at each target.
// The targets are assets/models/shore.glb, built in Blender by tools/blender/shore.py. The plain shapes in this file stand
// in until that has loaded, or for good if it can't.
import * as T from 'three';
import { scene, mesh, box, cyl, std, rnd, seed, con, conD, army, dark, red, pale } from './kit.js';
import { land, river, spot } from '../sim/land.js';
import { puff } from './fx.js';
import { loader } from './models.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
const O = new T.Object3D(),
  C = new T.Color(),
  V = new T.Vector3(),
  shore = new T.Group(),
  views = new Map(); // site -> { dish, guns, main, rub, scorch, burning }
scene.add(shore);
export let coast = null; // the place on show: a list of sites from makePlace()

// The model, once it is here: every piece by name, and the pictures for the ground.
let kit = null;
export const ready = Promise.all([
  loader.loadAsync(new URL('../../assets/models/shore.glb', import.meta.url).href),
  ...['ground', 'scorch'].map(n => new T.TextureLoader().loadAsync(new URL(`../../assets/models/${n}.webp`, import.meta.url).href)),
])
  .then(([{ scene: model }, ...pics]) => {
    const [ground, scorch] = pics.map(map => {
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      // Painted on the grass: drawn right after the land and before anything stands on it, so it never fights with either.
      return new T.MeshStandardMaterial({
        map,
        roughness: 1,
        blending: T.CustomBlending, // see-through at the edges, but drawn with the solid things
        blendSrcAlpha: T.OneFactor,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8,
      });
    });
    const pieces = {};
    model.traverse(q => q.isMesh && (pieces[q.name] = q));
    const paint = pieces.bunker.material;
    paint.side = T.FrontSide;
    paint.map.anisotropy = 4;
    kit = { pieces, paint, ground, scorch };
    if (coast) build(coast);
    return true;
  })
  .catch(e => (console.warn('The shore models did not load, so the plain ones stay.', e), false));

// Which model a target is. A mission can name one with look; otherwise its kind and its numbers decide.
export const lookOf = m =>
  m.look ||
  (m.dummy && 'decoy') ||
  { radar: m.jams ? 'jammer' : 'radar_post', bunker: m.armour === 2 ? 'vault' : 'bunker', nest: 'battery', hut: 'cabin' }[m.kind];
const FLAK = { bunker: [[-20, -30], [-20, 30]], vault: [[-36, -26], [-36, 26]] },
  FLAK_ELSE = [[-24, -26], [-26, 14], [0, 34]],
  YARD = [[30, -34], [38, -17], [40, 14], [34, 32], [14, 46], [8, -46]],
  CLUTTER = {
    radar: ['prop_power', 'prop_cabin', 'prop_truck', 'prop_tower', 'prop_tent'],
    hut: ['prop_truck', 'prop_stores', 'prop_power'],
    else: ['prop_truck', 'prop_stores', 'prop_tent', 'prop_tower', 'prop_truck', 'prop_cabin'],
  };
// A target from the model. Everything that never moves is joined into one mesh, to keep the phone's work down.
function real(s, m, v) {
  const look = lookOf(m),
    { pieces, paint } = kit,
    still = [],
    fixed = (name, x, z, turn = 0) =>
      still.push(pieces[name].geometry.clone().applyMatrix4(O.matrix.makeRotationY(turn).setPosition(x, 0, z))),
    skin = (g, p) => mesh(g, paint, p),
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
      const q = skin(pieces[name].geometry, p);
      q.position.copy(pieces[name].position).add(V.set(x, 0, z));
      for (const c of pieces[name].children) if (c.isMesh) part(c.name, q);
      return q;
    };
  flat(66, kit.ground, -2);
  v.scorch = flat(34, kit.scorch, -1);
  v.main = skin(pieces[look].geometry, s);
  for (const c of pieces[look].children) v[look === 'jammer' ? 'fan' : 'dish'] = part(c.name, v.main);
  v.rub = skin(pieces[look === 'radar_post' ? 'radar_wreck' : look + '_wreck'].geometry, s);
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
  const props = [...(CLUTTER[m.kind] || CLUTTER.else)];
  for (const [x, z] of YARD) {
    if (!props.length) break;
    const [name] = props.splice((rnd() * props.length) | 0, 1);
    fixed(name, x + (rnd() - 0.5) * 5, z + (rnd() - 0.5) * 5, name === 'prop_tower' ? 0 : ((rnd() * 4) | 0) * (Math.PI / 2) + (rnd() - 0.5) * 0.5);
  }
  skin(mergeGeometries(still), s);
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

// Draw a whole coast. Each site gets its own strip, so strips out of view cost nothing.
export function build(place) {
  coast = place;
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
function site(m, z0, z1) {
  seed((40 + m.seed * 100) | 0);
  const x0 = 200,
    x1 = m.L + (m.back || 1100), // back: how far the hills go on behind it
    W = z1 - z0,
    g = new T.PlaneGeometry(x1 - x0, W, Math.round((x1 - x0) / 19), Math.round(W / 19));
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, land(m, p.getX(i), p.getZ(i)));
  const n = g.toNonIndexed(),
    q = n.attributes.position,
    col = new Float32Array(q.count * 3);
  g.dispose();
  for (let i = 0; i < q.count; i += 3) {
    const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3,
      a =
        Math.max(q.getY(i), q.getY(i + 1), q.getY(i + 2)) - Math.min(q.getY(i), q.getY(i + 1), q.getY(i + 2));
    C.set(
      y < 3 ? '#c9b98f' : a > 13 ? '#8d8674' : y > 135 ? '#b3ab95' : y > 60 ? '#a07c3e' : '#8d8a42',
    ).offsetHSL(0, 0, (rnd() - 0.5) * 0.05);
    for (let k = 0; k < 3; k++) C.toArray(col, (i + k) * 3);
  }
  n.setAttribute('color', new T.BufferAttribute(col, 3));
  n.computeVertexNormals();
  const L = new T.Mesh(n, std('#fff', { vertexColors: true, roughness: 1 }));
  L.receiveShadow = true;
  L.renderOrder = -3;
  shore.add(L);
  const cone = new T.ConeGeometry(1, 1, 6).translate(0, 0.5, 0),
    N = 1700,
    tr = new T.InstancedMesh(cone, std('#fff', { roughness: 1 }), N),
    [tx, , tz] = spot(m);
  let c = 0;
  for (let t = 0; c < N && t < 14000; t++) {
    const x = 480 + rnd() * (m.L - 100),
      z = river(m, x) + (rnd() < 0.5 ? -1 : 1) * (55 + Math.pow(rnd(), 1.5) * 380),
      y = land(m, x, z);
    if (y < 5 || y > 125 || Math.hypot(x - tx, z - tz) < 120 || m.pads?.some(q => Math.hypot(x - q.L, z - q.z) < 90)) continue;
    const h = 7 + rnd() * 9;
    O.position.set(x, y - 0.5, z);
    O.rotation.set(0, 0, 0);
    O.scale.set(h * 0.3, h, h * 0.3);
    O.updateMatrix();
    tr.setMatrixAt(c, O.matrix);
    tr.setColorAt(c++, C.setHSL(rnd() < 0.3 ? 0.09 : 0.27 + rnd() * 0.06, 0.38, 0.2 + rnd() * 0.1));
  }
  tr.count = c;
  tr.computeBoundingSphere();
  shore.add(tr);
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
      // Black smoke for a minute, so a site you have hit can be told from the sea.
      if (v.burning > 0 && Math.random() < dt * 6)
        puff(x + (Math.random() - 0.5) * 12, y + 3, z + (Math.random() - 0.5) * 12, 1.5, 4.5, Math.random() < 0.25 ? '#8a4a26' : '#26241f', '#6d6961', [7 + Math.random() * 5, 17 + Math.random() * 6, 3], 2.6);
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
    if (!f) continue;
    for (const g of v.racks) g.rotation.y = Math.atan2(f.z - z - g.position.z, x + g.position.x - f.x);
    for (const g of v.guns) {
      g.getWorldPosition(V);
      g.rotation.y = Math.atan2(f.z - V.z, V.x - f.x);
      (g.tip || g).rotation.z = -Math.max(0, Math.min(0.9, Math.atan2(f.y - V.y, Math.hypot(f.x - V.x, f.z - V.z))));
    }
  }
}
