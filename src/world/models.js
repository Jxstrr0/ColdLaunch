// One loader for every model file. Models load their pictures as plain images. The usual way fetches a blob: address, which a
// strict page (a Claude artifact) blocks.
import * as T from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
const gltf = new GLTFLoader().register(p => ((p.textureLoader = new T.TextureLoader()), { name: 'plain-images' }));

let first = null, // the ship you are aboard
  warm = null;
const open = (url, aboard) => gltf.loadAsync(url).then(got => (warm?.(got.scene, url, aboard, got.userData.big), got));
const turn = async () => (await null, await first?.catch(() => {}));
export const loader = {
  // The ship you are aboard has the line to herself. Everything else waits for her, even what was asked for a moment sooner.
  loadFirst: url => (first = open(url, true)),
  loadAsync: async url => (await turn(), open(url)),
  /** One of the full-size pictures, by name, for a model that came with small ones. soon: ahead of everything else. */
  picture: async (name, soon) => {
    await turn();
    const image = new Image();
    image.fetchPriority = soon ? 'high' : 'low';
    image.src = new URL(`../../assets/models/big/${name}.webp`, import.meta.url).href;
    await image.decode(); // fetched, and unpacked too
    return image;
  },
  turn, // wait for this before fetching anything else that is big
};
/** Call fn(model, url, whether it is a ship to serve on, the names of its full-size pictures) with every model as it arrives, before anyone uses it. camera.js gets the graphics chip ready for it there. */
export const onModel = fn => (warm = fn);

/** Every piece of a file made small by tools/blender/pack.py, by name, with its points back in metres. They are nested as in the file. */
export function unpack(model) {
  const pieces = {};
  model.traverse(q => {
    if (!q.isMesh) return;
    pieces[q.name] = q;
    const { position: p, normal: n, uv } = q.geometry.attributes,
      k = q.userData.metres,
      wide = (a, size, k = 1) => {
        const out = new Float32Array(a.count * size);
        for (let i = 0; i < a.count; i++) {
          out[i * size] = a.getX(i) * k;
          out[i * size + 1] = a.getY(i) * k;
          if (size > 2) out[i * size + 2] = a.getZ(i) * k;
        }
        return new T.BufferAttribute(out, size);
      };
    if (!k) return;
    q.geometry.setAttribute('position', wide(p, 3, k));
    q.geometry.setAttribute('normal', wide(n, 3));
    q.geometry.setAttribute('uv', wide(uv, 2));
    q.geometry.boundingSphere = q.geometry.boundingBox = null;
  });
  return pieces;
}
/** Give back the graphics memory of some paints' pictures. They are sent again by themselves the next time they are drawn. */
export const forget = (...paints) => {
  for (const p of paints) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) p[k]?.dispose();
};
