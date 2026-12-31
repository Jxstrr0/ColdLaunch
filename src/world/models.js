// One loader for every model file. Models load their pictures as plain images. The usual way fetches a blob: address, which a
// strict page (a Claude artifact) blocks.
import * as T from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
export const loader = new GLTFLoader().register(p => ((p.textureLoader = new T.TextureLoader()), { name: 'plain-images' }));
