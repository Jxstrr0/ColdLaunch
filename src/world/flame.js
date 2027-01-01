// The fire behind a missile: a see-through tongue of flame, brightest down the middle, with the bright beads a hard-burning
// engine has. It is a real tapered shape, so it looks right from the side, from off the bow and from right behind.
import * as T from 'three';
import { noise } from './sea.js';
import { spot } from './glow.js';
import { lamp } from './smoke.js';

const shape = new T.CylinderGeometry(1, 1, 1, 18, 14, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), // from 0 back to -1
  clock = { value: 0 },
  parts = {
    vertexShader: `
uniform float k, wide, tall, time, seed, lash; uniform sampler2D noise; varying float t, rim; varying vec2 vN;
void main(){
  t = -position.x; float a = atan(position.z, position.y);
  // Out of the nozzle it swells, then draws in to a point, and the further back the more it lashes about.
  float full = .6 + .4 * smoothstep(0., .14, t), R = wide * full * pow(1. - t, .62) * (.8 + .2 * min(k, 2.));
  float lick = texture2D(noise, vec2(t * .5 - time * 2.3, seed + a * .16)).b - .5;
  R *= 1. + lick * t * 1.6 * lash;
  float sway = (texture2D(noise, vec2(t * .25 - time * 1.1, seed * 3.)).b - .5) * t * t * wide * lash;
  vec3 p = vec3(-t * tall * k * (1. + lick * .3 * t), position.y * R + sway, position.z * R - sway * .6);
  vec3 n = normalize(normalMatrix * vec3(.12, position.y, position.z)); vec4 v = modelViewMatrix * vec4(p, 1.);
  rim = abs(dot(n, normalize(-v.xyz))); vN = vec2(a, t); gl_Position = projectionMatrix * v;
}`,
    fragmentShader: `
uniform float k, time, seed, core, beads, soft; uniform vec3 col, end; uniform sampler2D noise; varying float t, rim; varying vec2 vN;
void main(){
  float streak = texture2D(noise, vec2(vN.y * .7 - time * 3.1, seed + vN.x * .32)).b;
  // The bright diamonds that stand still in a hard fast flame, closer together and fainter as they go.
  float w = fract(t * beads * (1. + t * .5) - .25), bead = 1. + core * 2.6 * smoothstep(.42, 0., abs(w - .5)) * pow(rim, 2.) * exp(-t * 2.6);
  float I = pow(rim, 1.6 + soft + t) * smoothstep(0., .03, t) * pow(1. - t, 1.25) * (.5 + streak) * bead * min(1.4, .4 + k * .6);
  gl_FragColor = vec4(mix(col, end, smoothstep(.05, .75, t + (streak - .5) * .4)) * I, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  };
/** Every flame flickers off this. */
export const tick = t => (clock.value = t % 50);
const V = new T.Vector3();

// Each engine's fire, as tongues from the outside in. c, end: colour at the nozzle and at the tip, times power. wide, long: in metres for size 1.
// beads: how many bright diamonds fit in it, and core: how bright they are. lash: how much it is thrown about.
const KINDS = {
  // solid fuel, flat out: long, white-hot, with a ragged orange skirt
  booster: [
    { c: '#ff8a34', end: '#ff4a12', power: 1.1, wide: 1.25, long: 6.6, lash: 1.5, soft: 1.2 },
    { c: '#ffb968', end: '#ff7a28', power: 3.2, wide: 0.8, long: 5.2, lash: 1, soft: 0.4 },
    { c: '#fff1d2', end: '#ffc070', power: 7, wide: 0.42, long: 3.9, lash: 0.5, core: 0.7, beads: 5 },
  ],
  rocket: [
    { c: '#ff8a3c', end: '#ff5418', power: 1.1, wide: 0.9, long: 5.2, lash: 1.1, soft: 0.8 },
    { c: '#ffd59a', end: '#ff9a48', power: 5, wide: 0.42, long: 3.9, lash: 0.5, core: 1, beads: 6 },
  ],
  // a small turbine: mostly heat, with a dull lick of fire just inside
  jet: [
    { c: '#ff9a58', end: '#b0482a', power: 0.5, wide: 0.5, long: 2.6, lash: 0.8, soft: 1 },
    { c: '#ffc89a', end: '#ff7a3a', power: 1.3, wide: 0.3, long: 1.4, lash: 0.4 },
  ],
  // a jet with its heat mixed away: barely a glow
  cool: [{ c: '#ff8a50', end: '#7a3626', power: 0.45, wide: 0.4, long: 1.5, lash: 0.6, soft: 1 }],
  // a ram engine: hard, straight and blue at the root, in clear steps
  ram: [
    { c: '#7f9cff', end: '#ff6a3c', power: 0.55, wide: 0.75, long: 9, lash: 0.35, soft: 0.8 },
    { c: '#cfdcff', end: '#ffb07a', power: 1.9, wide: 0.36, long: 8, lash: 0.2, core: 1.7, beads: 7 },
  ],
};
const made = { booster: 1, rocket: 1, jet: 0.3, cool: 0.08, ram: 1 }; // how much light each throws
/**
 * size: 1 fits a small missile. Put group at the nozzle, flame streaming along -x. engine: booster, rocket, jet, cool or ram.
 * Or leave it where it is and fit() it to an engine's own nozzles.
 */
export function makeFlame(size = 1, engine = 'rocket') {
  const group = new T.Group(),
    U = { k: { value: 0 }, seed: { value: Math.random() } },
    free = () => {
      new Set(group.children.map(m => m.material)).forEach(m => m.dispose());
      group.clear();
    };
  let dim = 1;
  /** A flame for each nozzle, { x, y, z, r } in the same terms as group's place, r being the inside of it. */
  const fit = (nozzles, kind, place = true) => {
    free();
    dim = made[kind] ?? 1;
    const mid = k => nozzles.reduce((a, q) => a + q[k], 0) / nozzles.length,
      [x, y, z] = ['x', 'y', 'z'].map(mid);
    size = Math.max(...nozzles.map(q => q.r)) * 2;
    if (place) group.position.set(x + 0.12, y, z);
    for (const { c, end, power, wide, long, lash, soft = 0, core = 0, beads = 1 } of KINDS[kind] || KINDS.rocket) {
      const paint = new T.ShaderMaterial({
        ...parts,
        uniforms: { ...U, time: clock, noise: { value: noise }, col: { value: new T.Color(c).multiplyScalar(power) }, end: { value: new T.Color(end).multiplyScalar(power) }, wide: { value: wide }, tall: { value: long }, lash: { value: lash }, soft: { value: soft }, core: { value: core }, beads: { value: beads } },
      });
      for (const q of nozzles) {
        const m = new T.Mesh(shape, paint);
        m.position.set(q.x - x, q.y - y, q.z - z);
        m.scale.setScalar(q.r * 2);
        m.frustumCulled = false;
        m.renderOrder = 3;
        m.userData.shared = true;
        group.add(m);
      }
    }
  };
  fit([{ x: 0, y: 0, z: 0, r: size / 2 }], engine, false);
  group.visible = false;
  return {
    group,
    fit,
    // How hard it burns: 0 is out, 1 is cruising, 2 and more is a booster.
    set(k) {
      group.visible = k > 0;
      U.k.value = k * (0.9 + Math.random() * 0.2);
    },
    // Its glare, and the light it throws on everything near. Once a frame, after the missile has moved.
    glare(k, seen = true) {
      if (k <= 0) return;
      group.getWorldPosition(V);
      const j = (0.85 + Math.random() * 0.3) * Math.min(1.8, k) * dim;
      if (seen) {
        spot(V.x, V.y, V.z, (2.6 + 1.5 * k) * size, '#ff8f42', 1.1 * j, 5, 6);
        spot(V.x, V.y, V.z, 1.15 * size * (0.7 + 0.3 * k), '#ffe0b0', 1.8 * j, 2, 3);
      }
      lamp(V.x, V.y, V.z, 2.4 * j, 11 + 7 * Math.min(2, k) * size);
    },
    free,
  };
}
