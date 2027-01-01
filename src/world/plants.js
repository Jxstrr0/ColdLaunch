// Trees and boulders. A tree is a flat picture that turns to face you. Close to the camera it is five of them, set round the
// trunk and lying across the crown, so it has depth when you fly past or over it. The pictures are of real scanned trees, made by
// tools/blender/trees.py; the boulders come from tools/blender/nature.py.
import * as T from 'three';
import { scene } from './kit.js';
import { earth } from './ground.js';
import { loader } from './models.js';
import { look, onLook } from '../quality.js';

const KINDS = ['fir', 'pine', 'oak', 'bush'],
  // Where each picture is in the sheet, as shares of it: left, bottom, wide, high. Then how wide and how high it is in the world, for a
  // tree 1 m tall. Two to a kind, then one of each kind from above.
  CELLS = [
    [0, 0.5, 0.125, 0.5, 0.5, 1], [0.125, 0.5, 0.125, 0.5, 0.5, 1],
    [0.25, 0.5, 0.125, 0.5, 0.5, 1], [0.375, 0.5, 0.125, 0.5, 0.5, 1],
    [0, 0, 0.25, 0.5, 1.14, 1.14], [0.25, 0, 0.25, 0.5, 1.4, 1.4],
    [0.5, 0, 0.25, 0.5, 1.7, 1.7], [0.75, 0, 0.25, 0.5, 1.14, 1.14],
  ],
  ABOVE = [0, 1, 2, 3].map(k => [0.5 + k * 0.125, 0.75, 0.125, 0.25, [0.5, 0.5, 1.14, 1.7][k]]),
  LAYERS = [[[0.42, 1], [0.66, 0.66]], [[0.5, 1], [0.76, 0.7]], [[0.55, 1], [0.78, 0.72]], [[0.4, 1], [0.66, 0.7]]], // how high the flat ones lie, and how big
  NEAR = 190, // metres: closer than this a tree has depth
  ROCKS = 450, // metres: boulders further off than this are too small to see
  MOST = 170, // of one kind at once
  O = new T.Object3D(),
  C = new T.Color(),
  middle = { value: new T.Vector3(1e6, 0, 0) }; // where the near trees are gathered round
const card = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0),
  soft = !!look.film, // on a computer the edges of leaves are smoothed
  leaves = o => new T.MeshLambertMaterial({ alphaTest: 0.4, alphaToCoverage: soft, ...o }),
  // Small pictures lose their thin leaves, so the further off, the more of what is left is drawn.
  thicken = s =>
    (s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
  { vec2 dots = vMapUv * vec2(textureSize(map, 0)); float small = .5 * log2(max(dot(dFdx(dots), dFdx(dots)), dot(dFdy(dots), dFdy(dots)))); diffuseColor.a *= 1. + clamp(small, 0., 4.) * .16; }`,
    )),
  pictures = leaves(),
  close = leaves({ side: T.DoubleSide });
pictures.onBeforeCompile = s => {
  s.uniforms.middle = middle;
  s.uniforms.cells = { value: CELLS.map(c => new T.Vector4(...c.slice(0, 4))) };
  s.uniforms.sizes = { value: CELLS.map(c => new T.Vector2(c[4], c[5])) };
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float kind; uniform vec3 middle; uniform vec4 cells[8]; uniform vec2 sizes[8];')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nint n = int(abs(kind)); vec4 cell = cells[n]; vMapUv = cell.xy + vec2(kind < 0. ? 1. - uv.x : uv.x, uv.y) * cell.zw;')
    // Lit as a round crown: the side away from the sun is darker.
    .replace(
      '#include <beginnormal_vertex>',
      `vec3 foot = instanceMatrix[3].xyz, look = cameraPosition - foot, across = normalize(vec3(look.z, 0., -look.x));
  vec3 objectNormal = normalize(across * position.x * 2.2 + vec3(0., position.y * 1.5 - .25, 0.) + normalize(look) * .55);`,
    )
    .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(objectNormal, 0.)).xyz);')
    .replace(
      '#include <project_vertex>',
      `float high = length(instanceMatrix[1].xyz) * step(${NEAR}., distance(foot.xz, middle.xz)); vec2 size = sizes[n] * high;
  vec3 up = normalize(mix(vec3(0., 1., 0.), cross(normalize(look), across), .5));
  vec4 mvPosition = viewMatrix * vec4(foot + across * position.x * size.x + up * position.y * size.y, 1.); gl_Position = projectionMatrix * mvPosition;`,
    );
  thicken(s);
};
close.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 face; varying float vSeen;')
    // Lit like the flat pictures, so nothing changes as you come near.
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(normal + .55 * normalize((cameraPosition - instanceMatrix[3].xyz) * mat3(instanceMatrix)));')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
  vSeen = abs(dot(normalize(mat3(instanceMatrix) * face), normalize(cameraPosition - (instanceMatrix * vec4(transformed, 1.)).xyz)));`,
    );
  thicken(s);
  // A picture seen from its edge would be a line, so it thins out as it turns away from you.
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vSeen;')
    .replace('#include <alphatest_fragment>', 'diffuseColor.a *= smoothstep(.12, .5, vSeen);\n#include <alphatest_fragment>')
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'); // lit as a round crown, from either side
};
// A near tree: three pictures through the trunk and two across the crown.
function tree(kind) {
  const at = [], up = [], uv = [], face = [], tri = [],
    add = (corners, n, [u, v, w, h]) => {
      const k = at.length / 3;
      for (const [x, y, z, a, b] of corners) at.push(x, y, z), up.push(x * 2.2, y * 1.5 - 0.25, z * 2.2), uv.push(u + a * w, v + b * h), face.push(...n);
      tri.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    };
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + 0.2, c = CELLS[kind * 2 + (i % 2)], x = (Math.cos(a) * c[4]) / 2, z = (Math.sin(a) * c[4]) / 2;
    add([[-x, 0, -z, 0, 0], [x, 0, z, 1, 0], [-x, c[5], -z, 0, 1], [x, c[5], z, 1, 1]], [-Math.sin(a), 0, Math.cos(a)], c);
  }
  for (const [y, k] of LAYERS[kind]) {
    const c = ABOVE[kind], r = (c[4] / 2) * k;
    add([[-r, y, r, 0, 0], [r, y, r, 1, 0], [-r, y, -r, 0, 1], [r, y, -r, 1, 1]], [0, 1, 0], c);
  }
  const g = new T.BufferGeometry();
  for (const [n, a, size] of [['position', at, 3], ['normal', up, 3], ['uv', uv, 2], ['face', face, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, size));
  g.normalizeNormals();
  g.setIndex(tri);
  return g;
}
let shapes = null, // name -> geometry, of the boulders
  near = null, // one InstancedMesh per kind, for the trees round the camera
  stones = null; // the same for the two boulders
const groves = new Set();
// A phone that struggles gets fewer trees. They are listed in no order, so leaving off the end thins them evenly.
const some = g => Math.round(g.trees.length * look.crowd);
onLook(() => {
  for (const g of groves) if (g.made) g.made[0].count = some(g);
  middle.value.x = 1e6;
});
export const ready = Promise.all([
  loader.loadAsync(new URL('../../assets/models/trees.glb', import.meta.url).href),
  loader.turn().then(() => new T.TextureLoader().loadAsync(new URL(`../../assets/models/${look.film ? 'trees-big' : 'trees'}.webp`, import.meta.url).href)),
])
  .then(([{ scene: model }, map]) => {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = look.film ? 4 : 1;
    pictures.map = close.map = map;
    shapes = {};
    model.traverse(q => q.isMesh && (shapes[q.name] = q.geometry));
    for (const n of ['boulder_0', 'boulder_1'])
      shapes[n].setAttribute('wood', new T.BufferAttribute(new Float32Array(shapes[n].attributes.position.count).fill(-1), 1));
    near = KINDS.map((_, k) => {
      const m = new T.InstancedMesh(tree(k), close, MOST);
      m.count = 0;
      m.frustumCulled = false;
      m.setColorAt(0, C.set('#fff'));
      scene.add(m);
      return m;
    });
    stones = [0, 1].map(k => {
      const m = new T.InstancedMesh(shapes[`boulder_${k}`], earth, MOST);
      m.count = 0;
      m.frustumCulled = false;
      m.receiveShadow = true;
      scene.add(m);
      return m;
    });
    for (const g of groves) fill(g);
    return true;
  })
  .catch(e => (console.warn('The trees did not load, so the hills are bare.', e), false));

/** Plant some trees and boulders in one part of the world. trees: { x, y, z, high, kind, turn, tint }. rocks: the same with size. */
export function grow(parent, trees, rocks = []) {
  const g = { parent, trees, rocks };
  groves.add(g);
  if (shapes) fill(g);
  return g;
}
export const clear = g => {
  groves.delete(g);
  for (const m of g.made || []) g.parent.remove(m), m.dispose();
  middle.value.x = 1e6;
};
function fill(g) {
  const card1 = card.clone(),
    kind = new Float32Array(g.trees.length),
    far = new T.InstancedMesh(card1, pictures, g.trees.length);
  g.trees.forEach((t, i) => {
    kind[i] = (t.kind * 2 + (i % 2) + 0.5) * (i % 4 < 2 ? 1 : -1); // which of its two pictures. Below zero it is mirrored
    far.setMatrixAt(i, set(t));
    far.setColorAt(i, hue(t));
  });
  card1.setAttribute('kind', new T.InstancedBufferAttribute(kind, 1));
  far.computeBoundingSphere();
  far.count = some(g);
  g.made = [far];
  if (g.trees.length) g.parent.add(far);
  middle.value.x = 1e6; // gather the real ones again
}
// No two trees are quite the same green: some drier, some darker.
const hue = t => C.setRGB(t.tint * 1.25 * (0.86 + 0.3 * ((t.turn * 7.3) % 1)), t.tint * 1.25 * (0.94 + 0.08 * ((t.turn * 3.1) % 1)), t.tint * 1.1);
function set(t) {
  O.position.set(t.x, t.y, t.z);
  O.rotation.set(0, t.turn, 0);
  O.scale.setScalar(t.high);
  O.updateMatrix();
  return O.matrix;
}
function lay(r) {
  O.position.set(r.x, r.y, r.z);
  O.rotation.set(r.turn, r.turn * 7, r.turn * 3);
  O.scale.set(r.size, r.size * r.tall, r.size * 1.2);
  O.updateMatrix();
  return O.matrix;
}
/** Gather real trees and boulders round the camera, when it has moved far enough to matter. */
export function tick(cam) {
  const { x, z } = cam.position;
  if (!near || Math.hypot(x - middle.value.x, z - middle.value.z) < 30) return;
  middle.value.set(x, 0, z);
  const n = [0, 0, 0, 0],
    s = [0, 0];
  for (const g of groves) {
    g.rocks.forEach((r, i) => {
      const k = i % 2;
      if (Math.hypot(r.x - x, r.z - z) < ROCKS && s[k] < MOST) stones[k].setMatrixAt(s[k]++, lay(r));
    });
    for (let i = some(g); i--; ) {
      const t = g.trees[i],
        a = t.x - x,
        b = t.z - z;
      if (a * a + b * b >= NEAR * NEAR || n[t.kind] >= MOST) continue;
      near[t.kind].setMatrixAt(n[t.kind], set(t));
      near[t.kind].setColorAt(n[t.kind]++, hue(t));
    }
  }
  stones.forEach((m, i) => {
    m.count = s[i];
    m.instanceMatrix.needsUpdate = true;
  });
  near.forEach((m, i) => {
    m.count = n[i];
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  });
}
