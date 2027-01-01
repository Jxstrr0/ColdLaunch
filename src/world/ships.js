// The ships a missile can be sent at, and the friendly ones it must not hit. Where they are and how they move is in
// sim/ships.js; this only draws them. Models are assets/models/<model>.glb, built by tools/blender/fleet.py.
import * as T from 'three';
import { scene, mesh, std, rv } from './kit.js';
import { ride, wakes } from './sea.js';
import { pyre, blast } from './fx.js';
import { emit } from './smoke.js';
import { loadModel, ours } from './ship.js';
import { rig } from './rig.js';
import { spot } from '../sim/land.js';

const models = {}; // model name -> a promise of its scene, loaded once and copied for each ship
const V = new T.Vector3();
let afloat = [], // what is on show: { m, g, parts... }
  away = false; // true while ours is in port, where none of them can be seen
export const hide = yes => (away = yes);

/** Put a mission's ships on the water. The last mission's are taken away. */
export function build(place) {
  for (const s of afloat) scene.remove(s.g, ...(s.boats || [])), s.bare?.();
  wakes([]);
  afloat = place.filter(m => m.kind === 'ship').map(m => {
    const s = { m, g: new T.Group(), sit: { y: 0, pitch: 0, roll: 0 }, radars: [], guns: [], sheets: [], smoke: [], fire: [], down: 0, lean: m.seed % 2 ? 1 : -1, puff: 0, boats: null };
    s.g.rotation.order = 'YXZ';
    scene.add(s.g);
    (models[m.model] ||= loadModel(m.model)).then(model => dress(s, model)).catch(e => {
      console.warn(`The ${m.model} did not load, so she is a plain hull.`, e);
      const { long, wide } = m.hull;
      mesh(new T.BoxGeometry(long * 0.9, 9, wide), std('#8d999b'), s.g, 0, 2, 0);
    });
    return s;
  });
}
function dress(s, model) {
  const g = model.clone(); // shares the shapes and the paint
  g.traverse(o => {
    const list = /^radar/.test(o.name) ? s.radars : /^gun_(\d|bow|stern)$/.test(o.name) ? s.guns : /^sheet/.test(o.name) ? s.sheets : /^smoke/.test(o.name) ? s.smoke : /^fire/.test(o.name) ? s.fire : null;
    list?.push(o);
  });
  s.g.add(g);
  s.bare = rig(g, { side: s.m.side || (s.m.friendly ? ours() : ours() === 'red' ? 'blue' : 'red'), long: s.m.hull.long, dark: s.m.dummy });
  s.m.guns3d = s.guns; // where fx.js starts the tracer
}

// Hit: everyone gets away in good time. A few rafts and a boat with an orange cover lie off her side.
const orange = std('#d8702a'),
  black = std('#23282a'),
  raft = new T.TorusGeometry(1.7, 0.6, 6, 12).rotateX(Math.PI / 2),
  tent = new T.ConeGeometry(1.6, 1.5, 8),
  boat = new T.CapsuleGeometry(1.1, 4.5, 3, 8).rotateZ(Math.PI / 2);
export function boatsAway(s) {
  s.boats = [0, 1, 2, 3, 4].map(i => {
    const g = new T.Group();
    if (i) mesh(raft, black, g, 0, 0.3, 0), mesh(tent, orange, g, 0, 1.2, 0);
    else mesh(boat, orange, g, 0, 0.6, 0);
    g.userData = { side: i % 2 ? 1 : -1, along: (i - 2) * 11 + rv(5), off: 0, far: 26 + rv(14) + (i % 2) * 9 };
    scene.add(g);
    return g;
  });
}

export function tick(dt, clock, flights) {
  for (const s of afloat) {
    const { m, g, sit } = s,
      { long, wide } = m.hull,
      [x, , z] = spot(m),
      r = ride(x, z, m.heading, clock, long, wide),
      k = 1 - Math.exp(-2.5 * Math.min(0.1, dt));
    sit.y += (r.y * 0.8 - sit.y) * k;
    sit.pitch += (r.pitch * 0.7 - sit.pitch) * k;
    sit.roll += (r.roll * 0.6 - sit.roll) * k;
    if (m.dead) s.down = Math.min(1, s.down + dt / 25); // settles, leans over and stays there
    const low = m.dummy ? 0 : s.down;
    g.visible = !m.hidden && !away;
    g.position.set(x, sit.y - low * m.hull.high * 0.17, z);
    g.rotation.set(sit.roll + low * 0.17 * s.lean, -m.heading, sit.pitch + low * 0.022);
    if (!m.dead && !m.dummy) s.radars.forEach((q, i) => (q.rotation.y = clock * (i ? -0.7 : 1.1) + m.seed));
    if (!m.dead && s.guns.length) aim(s, x, z, flights);
    // the painted sheets of a barge in disguise fall outwards, one after another
    if (m.dead)
      s.sheets.forEach((q, i) => {
        const t = Math.min(1, Math.max(0, s.down * 25 - i * 0.35) / 1.6),
          out = t * t * 1.9;
        if (q.name === 'sheet_5') q.rotation.z = -out;
        else q.rotation.x = q.name.endsWith('p') ? -out : out;
      });
    burn(s, dt);
    if (m.dead && !m.dummy) lower(s, dt, clock, x, z);
  }
  // the nearest three under way get a wake
  wakes(
    afloat
      .filter(s => s.m.way > 0.3 && !s.m.hidden)
      .slice(0, 3)
      .map(({ m }) => ({ x: m.L, z: spot(m)[2], heading: m.heading, speed: m.way, long: m.hull.long, wide: m.hull.wide })),
  );
}
// Guns follow the nearest missile.
function aim(s, x, z, flights) {
  let f = null,
    near = 2500;
  for (const q of flights) {
    const d = Math.hypot(q.x - x, q.z - z);
    if (d < near) [f, near] = [q, d];
  }
  for (const q of s.guns) q.rotation.y = f ? Math.atan2(z - f.z, f.x - x) + s.m.heading : q.position.x < 0 ? Math.PI : 0;
}
/** Put a ship back to how she was at another time. gone: how many seconds after she was finished, or null if she was not. */
export function rewind(m, gone) {
  const s = afloat.find(q => q.m === m);
  if (!s) return;
  s.age = gone || 0;
  s.down = Math.min(1, s.age / 25);
  if (gone !== null) return;
  for (const q of s.sheets) q.rotation[q.name === 'sheet_5' ? 'z' : 'x'] = 0;
  if (s.boats) scene.remove(...s.boats), (s.boats = null);
}
// Smoke once she is hurt, fire and thick smoke once she is finished, thinning out after a while.
function burn(s, dt) {
  const { m } = s,
    hurt = m.dead || m.hp < (m.full ??= m.hp);
  if (!hurt || !s.fire.length || dt < 0.002) return;
  const was = s.age || 0;
  s.age = was + dt;
  const size = m.hull.long / 110,
    at = s.fire[0].getWorldPosition(V);
  if (m.dead) {
    // the fire reaches something else aboard, twice
    for (const [i, t] of [1.3, 4.2].entries()) if (was < t && s.age >= t) blast(at.x + rv(8), at.y + 3, at.z + rv(4), 0.75 - i * 0.2, ['#8d999b', '#2b3130']);
    pyre(s, dt, at.x, at.y + 1, at.z, size * 1.25, Math.max(0.05, 1 - s.age / 75));
    if (s.fire.length > 1 && s.age < 40) s.fire.at(-1).getWorldPosition(V), pyre((s.second ||= {}), dt, V.x, V.y, V.z, size * 0.7, 0.7);
  } else if ((s.puff -= dt) < 0) {
    s.puff = 0.22;
    emit({ x: at.x + rv(3), y: at.y + 2, z: at.z + rv(3), v: [0, 6, 0], r: 1.5 * size, grow: 3, life: 4 + Math.random() * 2, c: '#2a2623', to: '#6b665f', cover: 0.6, rise: 5, drag: 0.9 });
  }
}
// The player's own ship uses this too. s: { m: { heading, hull: { wide } }, down, boats }
export function lower(s, dt, clock, x, z) {
  if (s.down < 0.12) return;
  if (!s.boats) boatsAway(s);
  const c = Math.cos(s.m.heading),
    n = Math.sin(s.m.heading);
  for (const b of s.boats) {
    const u = b.userData,
      side = u.side * (s.m.hull.wide / 2 + 3 + u.off);
    u.off += (u.far - u.off) * (1 - Math.exp(-0.08 * dt));
    const bx = x + c * u.along - n * side,
      bz = z + n * u.along + c * side,
      r = ride(bx, bz, s.m.heading, clock, 5, 3);
    b.position.set(bx, r.y, bz);
    b.rotation.set(r.roll * 0.7, -s.m.heading, r.pitch * 0.7, 'YXZ');
  }
}
