// Trees and boulders. Close to the camera a tree is a real shape; further off it is a flat picture that turns to face you,
// which costs almost nothing. Both come from tools/blender/nature.py.
import * as T from 'three';
import { scene } from './kit.js';
import { earth, grain } from './ground.js';
import { loader } from './models.js';
import { look, onLook } from '../quality.js';

const KINDS = ['fir', 'pine', 'oak', 'bush'],
  WIDE = [1.04, 1.04, 1.04, 2], // how much of the world each flat picture covers, for a tree 1 m tall
  NEAR = 190, // metres: closer than this a tree is a real shape
  ROCKS = 450, // metres: boulders further off than this are too small to see
  MOST = 170, // of one kind at once
  O = new T.Object3D(),
  C = new T.Color(),
  middle = { value: new T.Vector3(1e6, 0, 0) }; // where the real trees are gathered round
const card = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0),
  pictures = new T.MeshLambertMaterial({ alphaTest: 0.45 });
pictures.onBeforeCompile = s => {
  s.uniforms.middle = middle;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 kind; uniform vec3 middle;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((uv.x + kind.x) / 4., uv.y);')
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(0., 1., 0.) + .5 * normalize(cameraPosition - instanceMatrix[3].xyz));')
    .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(objectNormal, 0.)).xyz);')
    .replace(
      '#include <project_vertex>',
      `vec3 foot = instanceMatrix[3].xyz, look = cameraPosition - foot; float high = length(instanceMatrix[1].xyz) * kind.y * step(${NEAR}., distance(foot.xz, middle.xz));
  vec3 across = normalize(vec3(look.z, 0., -look.x)), up = normalize(mix(vec3(0., 1., 0.), cross(normalize(look), across), .5));
  vec4 mvPosition = viewMatrix * vec4(foot + (across * position.x + up * (position.y - .02)) * high, 1.); gl_Position = projectionMatrix * mvPosition;`,
    );
};
let shapes = null, // name -> geometry
  near = null, // one InstancedMesh per kind, for the real trees round the camera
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
  loader.turn().then(() => new T.TextureLoader().loadAsync(new URL('../../assets/models/trees.webp', import.meta.url).href)),
])
  .then(([{ scene: model }, map]) => {
    map.colorSpace = T.SRGBColorSpace;
    pictures.map = map;
    shapes = {};
    model.traverse(q => q.isMesh && (shapes[q.name] = q.geometry));
    for (const n of ['boulder_0', 'boulder_1'])
      shapes[n].setAttribute('wood', new T.BufferAttribute(new Float32Array(shapes[n].attributes.position.count).fill(-1), 1));
    const leaf = new T.MeshLambertMaterial({ vertexColors: true });
    // leaves, from the same grain as the grass, so a crown isn't a smooth ball
    leaf.onBeforeCompile = s => {
      s.uniforms.grain = grain;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLeaf;').replace('#include <project_vertex>', '#include <project_vertex>\nvLeaf = (instanceMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D grain; varying vec3 vLeaf;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .35 + 1.3 * smoothstep(.25, .75, texture2D(grain, vLeaf.xy / 7. + vLeaf.z / 9.).b * .6 + texture2D(grain, vLeaf.zy / 5.).r * .4);');
    };
    near = KINDS.map(k => {
      const m = new T.InstancedMesh(shapes[k], leaf, MOST);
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
    kind = new Float32Array(g.trees.length * 2),
    far = new T.InstancedMesh(card1, pictures, g.trees.length);
  g.trees.forEach((t, i) => {
    kind.set([t.kind, WIDE[t.kind]], i * 2);
    far.setMatrixAt(i, set(t));
    far.setColorAt(i, C.setScalar(t.tint));
  });
  card1.setAttribute('kind', new T.InstancedBufferAttribute(kind, 2));
  far.computeBoundingSphere();
  far.count = some(g);
  g.made = [far];
  if (g.trees.length) g.parent.add(far);
  middle.value.x = 1e6; // gather the real ones again
}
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
      near[t.kind].setColorAt(n[t.kind]++, C.setScalar(t.tint));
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
