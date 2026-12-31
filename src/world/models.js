// One loader for every model file. Models load their pictures as plain images. The usual way fetches a blob: address, which a
// strict page (a Claude artifact) blocks.
import * as T from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
const gltf = new GLTFLoader().register(p => ((p.textureLoader = new T.TextureLoader()), { name: 'plain-images' }));

let first = null, // the ship you are aboard
  warm = null;
const open = url => gltf.loadAsync(url).then(got => (warm?.(got.scene, url), got));
const turn = async () => (await null, await first?.catch(() => {}));
export const loader = {
  // The ship you are aboard has the line to herself. Everything else waits for her, even what was asked for a moment sooner.
  loadFirst: url => (first = open(url)),
  loadAsync: async url => (await turn(), open(url)),
  turn, // wait for this before fetching anything else that is big
};
/** Call fn with every model as it arrives, before anyone uses it. camera.js gets the graphics chip ready for it there. */
export const onModel = fn => (warm = fn);
