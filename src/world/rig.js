// What a ship shows: her flags and her lamps. A model marks the places with empty nodes, named by what goes there:
// flag_e the ensign, flag_p the long pennant at the masthead; lamp_p and lamp_g the red and green side lights, lamp_m white at the
// masthead, lamp_s white astern, lamp_r red at the top of a mast, and lamp_d the deck lamps, which also light her paint.
// Every flag in the world is one draw. The designs are made up: no real flag.
import * as T from 'three';
import { scene } from './kit.js';
import { spot } from './glow.js';
import { now } from './sky.js';

const LIGHTS = { p: ['#ff2a18', 0.5], g: ['#22ff7a', 0.45], m: ['#fff0d0', 0.6], s: ['#fff0d0', 0.45], r: ['#ff3018', 0.3], d: ['#ffb868', 0.5] },
  MOST = 16,
  V = new T.Vector3(),
  Q = new T.Quaternion(),
  P = new T.Quaternion();

// Red ensign, red pennant, blue ensign, blue pennant, one above the other.
const cloth = (() => {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = 128;
  c.height = 256;
  const block = (row, fill, more) => {
    g.save();
    g.translate(0, row * 64);
    g.beginPath();
    g.rect(0, 0, 128, 64);
    g.clip();
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 64);
    more();
    for (let x = 0; x < 128; x += 4) (g.fillStyle = `rgba(30,24,20,${0.05 + 0.07 * Math.abs(Math.sin(x * 1.7 + row))})`), g.fillRect(x, 0, 2, 64); // weave and funnel dirt
    g.restore();
  };
  const bar = (fill, ...r) => ((g.fillStyle = fill), g.fillRect(...r)),
    shape = (fill, ...p) => ((g.fillStyle = fill), g.beginPath(), p.forEach(q => g.lineTo(...q)), g.fill());
  block(0, '#96231b', () => (bar('#2a2c2d', 0, 0, 30, 64), bar('#d8cfb4', 30, 0, 5, 64), shape('#d8cfb4', [56, 46], [74, 18], [84, 34], [92, 24], [108, 46])));
  block(1, '#96231b', () => (bar('#2a2c2d', 0, 0, 22, 64), bar('#d8cfb4', 22, 0, 5, 64)));
  block(2, '#1d3a66', () => (shape('#a9bccb', [0, 64], [128, 64], [128, 6]), shape('#e6e8e2', [0, 64], [0, 56], [128, 0], [128, 10])));
  block(3, '#1d3a66', () => (bar('#e6e8e2', 0, 0, 14, 64), bar('#a9bccb', 14, 0, 8, 64)));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
})();
const flags = (() => {
  const g = new T.PlaneGeometry(1, 1, 12, 3).translate(0.5, 0, 0),
    m = new T.MeshLambertMaterial({ map: cloth, side: T.DoubleSide }),
    time = { value: 0 };
  g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(T.DynamicDrawUsage));
  m.onBeforeCompile = s => {
    s.uniforms.time = time;
    // look: which design, a number to put it out of step with the others, and how hard it blows
    s.vertexShader = 'attribute vec3 look;\nuniform float time;\n' + s.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(uv.x, 1. - (look.x + 1. - clamp(uv.y, .03, .97)) * .25);')
      .replace('#include <beginnormal_vertex>', `
float ph = position.x * 7.5 - time * 8.5 * look.z + look.y + position.y * 1.4, reach = position.x * (1.2 - .3 * position.x);
vec3 objectNormal = normalize(vec3(-cos(ph) * reach * .8, 0., 1.));`)
      .replace('#include <begin_vertex>', `
float pennant = step(.5, fract(look.x * .5));
vec3 transformed = vec3(position.x, position.y * (1. - pennant * position.x * .75), sin(ph) * reach * .11 + sin(ph * .43 + 1.) * reach * .07);
transformed.y += -.28 * position.x * position.x * (1.25 - look.z) + sin(ph * .7) * .02 * position.x;`);
  };
  const mesh = new T.InstancedMesh(g, m, MOST);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.userData.time = time;
  scene.add(mesh);
  return mesh;
})();

const ships = new Set();
/** Hang flags and lamps on a ship. side: 'red' or 'blue'. long: her length, which the size of her flags goes by. dark: she shows
 *  no side lights. Gives back a function that takes them down. */
export function rig(model, { side, long, dark = false }) {
  const s = { model, side, long, dark, flags: [], lamps: [], seed: Math.random() * 9 };
  model.traverse(o => {
    const [, kind, what] = /^(flag|lamp)_([a-z])/.exec(o.name) || [];
    if (kind) s[kind + 's'].push({ o, what });
  });
  ships.add(s);
  return () => ships.delete(s);
}
/** Where her deck lamps are, for the light they throw on her. Ask before she is put anywhere. */
export const deckLamps = model => {
  const out = [];
  model.traverse(o => /^lamp_d/.test(o.name) && out.push({ x: o.position.x, y: o.position.y, z: o.position.z, power: 1.5 }));
  return out;
};
const seen = o => {
  for (; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === scene) return true;
  }
  return false;
};
const M = new T.Matrix4(),
  S = new T.Vector3(),
  UP = new T.Vector3(0, 1, 0);
export function tick(clock, cam) {
  const { look } = flags.geometry.attributes;
  let n = 0;
  flags.userData.time.value = clock;
  for (const s of ships) {
    if (!seen(s.model)) continue;
    s.model.updateWorldMatrix(true, true);
    s.model.getWorldQuaternion(P);
    for (const { o, what } of s.flags) {
      if (n >= MOST) break;
      o.getWorldPosition(V);
      // They stream aft, swinging a little, and heel with the ship.
      const swing = Math.sin(clock * 0.7 + s.seed) * 0.16 + 0.42,
        e = what === 'e',
        size = 1.25 + s.long * 0.013;
      Q.setFromAxisAngle(UP, Math.PI + swing);
      M.compose(V, P.clone().multiply(Q), e ? S.set(size * 1.55, size, size * 1.2) : S.set(size * 1.9, size * 0.26, size * 1.2));
      flags.setMatrixAt(n, M);
      look.setXYZ(n, (s.side === 'blue' ? 2 : 0) + (e ? 0 : 1), s.seed + n * 1.7, 0.75 + 0.4 * now.wind);
      n++;
    }
    const power = now.lamps;
    if (power < 0.05) continue;
    for (const { o, what } of s.lamps) {
      if (s.dark && what !== 'd') continue;
      o.getWorldPosition(V);
      if (what === 'p' || what === 'g' || what === 's') {
        // side lights only show from their own side, and the stern light only from astern
        S.subVectors(cam.position, V).applyQuaternion(Q.copy(P).invert());
        if (what === 's' ? S.x > 0 : what === 'p' ? S.z > 0 || S.x < -Math.abs(S.z) : S.z < 0 || S.x < -Math.abs(S.z)) continue;
      }
      const [c, w] = LIGHTS[what];
      spot(V.x, V.y, V.z, w * (0.5 + 0.5 * power), c, power * 0.9, 2, 7);
    }
  }
  if (n) look.needsUpdate = flags.instanceMatrix.needsUpdate = true;
  flags.count = n;
  flags.visible = n > 0;
}
