// The launch cells in the deck of the ship you serve on: lids that swing on their hinges, the rams that push them, and a real shaft
// below. Made by tools/blender/silos.py, one file a side. Every cell of one kind is drawn in one go, however many she has.
import * as T from 'three';
import { loader } from './models.js';
import { lean } from './lean.js';
import { shipPaint } from './paint.js';
import { kindOf } from '../data/silos.js';

const TILT = (15 * Math.PI) / 180, // how far up the cruiser's side tubes point
  OPEN = 1.9; // how far a lid swings, in radians

// What the paint does here besides what it does on the rest of the ship. state: the cell's number, how sooty it is, how bright its
// lamps burn, and 1 for a cell lying down. The bottom row of the picture is the numbers 1 to 12, then the lamp.
const VERTEX = `
attribute vec4 state;
varying vec3 vCell;
varying vec2 vState;
`,
  BODY = `
vState = state.yz;
vCell = state.w > .5 ? vec3(position.y, position.x, position.z) : position;
if (uv.y > .9375 && uv.x < .0625) vMapUv.x += state.x / 16.;`,
  PAINT = `
bool lamp = vMapUv.y > .9375 && vMapUv.x > .75 && vMapUv.x < .8125;
float down = max(0., -vCell.y), across = length(vCell.xz);
#ifdef LID
  float burnt = vFace.y < -.3 || (vFace.x < -.3 && vCell.y > -.1) ? 1. : .25;
#else
  float burnt = smoothstep(2.2, .9, across);
#endif
float smut = texture2D(blot, vCell.xz * .37 + vCell.y * .21).b * .6 + texture2D(blot, vCell.zy * 1.3 + vCell.x * .9).b * .4;
float lick = texture2D(blot, vec2(atan(vCell.z, vCell.x - (burnt < 1. ? 0. : 1.2)) * .9, .3)).b; // it blew outwards, in tongues
float soot = vState.x * smoothstep(.2, .72, burnt * .78 + smut * .5 + lick * .35 - .36);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .0118, .012) * (.5 + smut * 1.2), soot * .96);
#ifndef LID
  diffuseColor.rgb *= exp(-down * .3) * (1. - .5 * smoothstep(.02, .5, down)); // little daylight gets in
#endif`,
  LIGHT = `
if (lamp) totalEmissiveRadiance += uBulb * vState.y * 2.6;
#ifndef LID
  totalEmissiveRadiance += diffuseColor.rgb * exp(down * .3) * uBulb * vState.y * step(.05, down) * (1.7 / (1. + down * down * .55)); // and its light on the walls
#else
  totalEmissiveRadiance += diffuseColor.rgb * uBulb * vState.y * .16 * step(vFace.y, -.5);
#endif`;
function dress(material, side, lamps, lid) {
  const m = material.clone();
  m.side = T.FrontSide;
  if (m.map) m.map.anisotropy = 8;
  if (lid) m.defines = { ...m.defines, LID: 1 };
  return shipPaint(m, {
    own: true,
    plates: 0,
    rust: side === 'red' ? 0.35 : 0.08,
    lamps,
    more(s) {
      s.uniforms.uBulb = { value: new T.Color(side === 'red' ? '#ff8a3c' : '#d5f2e4') };
      s.vertexShader = VERTEX + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>' + BODY);
      const at = (mark, code) => (s.fragmentShader = s.fragmentShader.replace(mark, code + '\n' + mark));
      at('#include <alphamap_fragment>', PAINT);
      at('#include <lights_fragment_begin>', 'material.specularColor *= 1. - .92 * soot; material.specularF90 *= 1. - .92 * soot;'); // soot doesn't shine
      s.fragmentShader = 'varying vec3 vCell;\nvarying vec2 vState;\nuniform vec3 uBulb;\n' + s.fragmentShader.replace('totalEmissiveRadiance += shipGlow;', 'totalEmissiveRadiance += shipGlow;' + LIGHT);
    },
  });
}

// A cell in two pieces: the rim, which always shows, and the shaft, which only does with the lid off its seat.
function halves(g, lying) {
  const { position: p } = g.attributes,
    down = q => (lying ? p.getX(q) : p.getY(q)),
    { array } = g.index,
    sides = [[], []];
  for (let i = 0; i < array.length; i += 3) {
    const t = [...array.subarray(i, i + 3)];
    sides[+t.every(q => down(q) < -0.3)].push(...t);
  }
  return sides.map(index => {
    const half = g.clone();
    half.setIndex(index);
    return half;
  });
}

/** Set a ship's cells into her deck. hatches: from data/ships.js. spots: where the middle of each mouth is, in the ship's own terms.
 *  Resolves to { group, set(i, k, spent), tick(dt) }: k is how far lid i stands open, spent whether its missile has gone. */
export async function makeSilos(side, hatches, spots, lamps) {
  const { scene } = await loader.loadAsync(new URL(`../../assets/models/silos_${side}.glb`, import.meta.url).href),
    shape = {},
    group = new T.Group(),
    fleets = {},
    cells = [];
  let paint;
  scene.traverse(o => o.isMesh && ((shape[o.name] = o.geometry), (paint = o.material)));
  const skins = { cell: dress(paint, side, lamps, false), lid: dress(paint, side, lamps, true) };
  // One set of instances for each shape.
  const pits = {}, // the shafts of each kind of cell
    place = (name, skin) => {
      const f = (fleets[name] ??= { skin, list: [] });
      return f.list.push({}) - 1;
    };
  hatches.forEach((h, i) => {
    const K = kindOf(h, side);
    cells.push({ K, k: 0, soot: 0, want: 0, lamp: 0, tube: !!h.tube, number: i, lids: K.turns.map(() => place(K.lid, 'lid')), base: place(K.cell, 'cell'), rams: K.ram ? K.turns.map(() => [0, 1, 2, 3].map(() => place('ram', 'lid'))) : [], fresh: true,
      at: new T.Matrix4().compose(spots[i], new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), h.tube ? TILT : 0), new T.Vector3(1, 1, 1)) });
  });
  const fleet = (name, g, skin, n) => {
    const state = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
      m = new T.InstancedMesh(g, skins[skin], n);
    g.setAttribute('state', state);
    m.name = 'silo_' + name;
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.castShadow = skin === 'lid';
    if (m.castShadow) lean(m, 0.2);
    group.add(m);
    return { mesh: m, state };
  };
  for (const [name, f] of Object.entries(fleets)) {
    const n = f.list.length;
    if (f.skin === 'lid') {
      Object.assign(f, fleet(name, shape[name].clone(), 'lid', n));
      continue;
    }
    const [rim, pit] = halves(shape[name], name === 'tube');
    Object.assign(f, fleet(name, rim, 'cell', n));
    pits[name] = fleet(name + '_pit', pit, 'cell', n);
  }
  const M = new T.Matrix4(),
    N = new T.Matrix4(),
    Q = new T.Quaternion(),
    A = new T.Vector3(),
    B = new T.Vector3(),
    S = new T.Vector3(),
    X = new T.Vector3(1, 0, 0),
    put = (name, i, m, c, f = fleets[name]) => {
      f.mesh.setMatrixAt(i, m);
      f.mesh.instanceMatrix.needsUpdate = true;
      f.state.setXYZW(i, c.number, c.soot, c.lamp, c.tube ? 1 : 0);
      f.state.needsUpdate = true;
    };
  function lay(c) {
    const { K } = c,
      a = c.k * OPEN;
    put(K.cell, c.base, c.at, c);
    K.turns.forEach((turn, j) => {
      const frame = N.copy(c.at).multiply(M.makeRotationY(turn)).clone();
      M.makeRotationZ(a).setPosition(K.hinge[0], K.hinge[1], 0);
      put(K.lid, c.lids[j], M.premultiply(frame), c);
      if (!K.ram) return;
      const r = K.ram,
        cos = Math.cos(a),
        sin = Math.sin(a);
      for (const z of [0, 1]) {
        A.set(r.x, r.y, z ? r.z : -r.z);
        B.set(K.hinge[0] + r.lug * cos - 0.06 * sin, K.hinge[1] + r.lug * sin + 0.06 * cos, A.z).sub(A);
        const far = B.length();
        Q.setFromUnitVectors(X, B.normalize());
        // the barrel, then the bright rod that slides out of it
        put('ram', c.rams[j][z * 2], M.compose(A, Q, S.set(Math.min(r.long, far), r.r, r.r)).premultiply(frame), c);
        put('ram', c.rams[j][z * 2 + 1], M.compose(A.addScaledVector(B, 0.1), Q, S.set(far - 0.1, r.r * 0.55, r.r * 0.55)).premultiply(frame), c);
      }
    });
  }
  // Only the shafts that can be seen into are drawn.
  function dig() {
    for (const [name, f] of Object.entries(pits)) {
      let n = 0;
      for (const c of cells) if (c.K.cell === name && c.k) put(name, n++, c.at, c, f);
      f.mesh.count = n;
      f.mesh.visible = n > 0;
    }
  }
  cells.forEach(lay);
  dig();
  return {
    group,
    set(i, k, spent) {
      const c = cells[i];
      if (!c) return;
      if (c.k !== k) (c.k = k), (c.fresh = true);
      c.want = spent ? 1 : 0;
    },
    tick(dt) {
      let moved = false;
      for (const c of cells) {
        // soot comes at once with the blast. The lamps come on as the lid cracks open, and go out with the missile.
        const soot = c.want ? Math.min(1, c.soot + dt * 5) : 0,
          lamp = c.k > 0.02 ? (c.want ? Math.max(0, c.lamp - dt * 4) : Math.min(1, c.lamp + dt * 6)) : 0;
        if (soot !== c.soot || lamp !== c.lamp) (c.soot = soot), (c.lamp = lamp), (c.fresh = true);
        if (c.fresh) lay(c), (c.fresh = false), (moved = true);
      }
      if (moved) dig();
    },
  };
}
