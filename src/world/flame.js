// The fire behind a missile: a see-through tongue of flame, brightest down the middle, with the bright beads a hard-burning
// engine has. It is a real tapered shape, so it looks right from the side, from off the bow and from right behind.
import * as T from 'three';
import { noise } from './sea.js';
import { spot } from './glow.js';
import { lamp, byNight } from './smoke.js';

const tongue = (round, along) => new T.CylinderGeometry(1, 1, 1, round, along, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), // from 0 back to -1
  FINE = tongue(18, 14),
  ROUGH = tongue(8, 7), // for one far off
  clock = { value: 0 },
  // Every flame is drawn with this one paint, all its tongues at once. What makes each different comes with its shape: spot is where
  // its nozzle is and how wide, now how hard it burns and its seed, and the rest is from KINDS, below.
  paint = new T.ShaderMaterial({
    uniforms: { time: clock, noise: { value: noise } },
    vertexShader: `
attribute vec4 spot, col0, end0, how; attribute vec2 now;
uniform float time; uniform sampler2D noise; varying float t, rim; varying vec2 vN; flat varying vec3 col, end, vHow; flat varying vec2 vNow;
void main(){
  float k = now.x, seed = now.y, wide = col0.w, tall = end0.w, lash = how.w;
  col = col0.rgb; end = end0.rgb; vHow = how.xyz; vNow = now;
  t = -position.x; float a = atan(position.z, position.y);
  // Out of the nozzle it swells, then draws in to a point, and the further back the more it lashes about.
  float full = .6 + .4 * smoothstep(0., .14, t), R = wide * full * pow(1. - t, .62) * (.8 + .2 * min(k, 2.));
  float lick = texture2D(noise, vec2(t * .5 - time * 2.3, seed + a * .16)).b - .5;
  R *= 1. + lick * t * 1.6 * lash;
  float sway = (texture2D(noise, vec2(t * .25 - time * 1.1, seed * 3.)).b - .5) * t * t * wide * lash;
  vec3 p = vec3(-t * tall * k * (1. + lick * .3 * t), position.y * R + sway, position.z * R - sway * .6);
  vec3 n = normalize(normalMatrix * vec3(.12, position.y, position.z)); vec4 v = modelViewMatrix * vec4(p * spot.w + spot.xyz, 1.);
  rim = abs(dot(n, normalize(-v.xyz))); vN = vec2(a, t); gl_Position = projectionMatrix * v;
}`,
    fragmentShader: `
uniform float time; uniform sampler2D noise; varying float t, rim; varying vec2 vN; flat varying vec3 col, end, vHow; flat varying vec2 vNow;
void main(){
  float k = vNow.x, seed = vNow.y, core = vHow.x, beads = vHow.y, soft = vHow.z;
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
  });
/** Every flame flickers off this. */
export const tick = t => (clock.value = t % 50);
const V = new T.Vector3();

// Each engine's fire, as tongues from the outside in. c, end: colour at the nozzle and at the tip, times power. wide, long: in metres for size 1.
// beads: how many bright diamonds fit in it, and core: how bright they are. lash: how much it is thrown about.
// Real ones are short and nearly white, with a pale yellow edge. Red is for bonfires.
const KINDS = {
  // solid fuel, flat out: a short blinding tongue, which its own smoke swallows
  booster: [
    { c: '#ffd9a8', end: '#ffb070', power: 0.5, wide: 1, long: 3.5, lash: 0.8, soft: 1.3 },
    { c: '#ffe2b8', end: '#ffc890', power: 2.2, wide: 0.72, long: 2.9, lash: 0.5, soft: 0.5 },
    { c: '#ffeac8', end: '#ffdca6', power: 6, wide: 0.44, long: 2.2, lash: 0.3, core: 0.4, beads: 4 },
  ],
  rocket: [
    { c: '#ffd4a0', end: '#ffab68', power: 0.5, wide: 0.72, long: 3, lash: 0.9, soft: 1 },
    { c: '#ffe8c6', end: '#ffd098', power: 4, wide: 0.4, long: 2.3, lash: 0.4, core: 0.6, beads: 5 },
  ],
  // a small turbine: you see its heat more than any fire
  jet: [{ c: '#ffb684', end: '#a8705a', power: 0.35, wide: 0.4, long: 1.2, lash: 0.6, soft: 1 }],
  // a jet with its heat mixed away: barely a glow
  cool: [{ c: '#ffa070', end: '#7a4a3a', power: 0.18, wide: 0.36, long: 0.8, lash: 0.5, soft: 1 }],
  // a ram engine: hard, straight and see-through, pale blue at the root, in clear steps
  ram: [
    { c: '#a9b8e6', end: '#e0b49a', power: 0.3, wide: 0.6, long: 4.6, lash: 0.25, soft: 0.9 },
    { c: '#dfe6fa', end: '#ffdcb8', power: 1.1, wide: 0.32, long: 4, lash: 0.15, core: 1.5, beads: 6 },
  ],
};
const made = { booster: 1, rocket: 1, jet: 0.15, cool: 0.03, ram: 1 }; // how much light each throws
/**
 * size: 1 fits a small missile. Put group at the nozzle, flame streaming along -x. engine: booster, rocket, jet, cool or ram.
 * Or leave it where it is and fit() it to an engine's own nozzles.
 */
export function makeFlame(size = 1, engine = 'rocket') {
  const group = new T.Group(),
    fire = new T.Mesh(FINE, paint),
    seed = Math.random(),
    free = () => {
      for (const g of [near, far]) if (g) (g.index = null), g.deleteAttribute('position'), g.dispose(); // those two belong to every flame
    };
  fire.frustumCulled = false;
  fire.renderOrder = 3;
  fire.userData.shared = true;
  group.add(fire);
  let dim = 1,
    near, // its tongues, and the same ones with fewer corners
    far;
  /** A flame for each nozzle, { x, y, z, r } in the same terms as group's place, r being the inside of it. */
  const fit = (nozzles, kind, place = true) => {
    free();
    dim = made[kind] ?? 1;
    const mid = k => nozzles.reduce((a, q) => a + q[k], 0) / nozzles.length,
      [x, y, z] = ['x', 'y', 'z'].map(mid);
    if (place) group.position.set(x + 0.12, y, z);
    // A tight ring of them burns as one: a short core at each, and the rest of the fire round them all.
    const kinds = KINDS[kind] || KINDS.rocket,
      ring = kind === 'booster' && nozzles.length > 3 && { x, y, z, r: 0.72 * Math.max(...nozzles.map(q => Math.hypot(q.y - y, q.z - z) + q.r)) },
      all = kinds.flatMap(K => (ring ? [ring, ...(K === kinds.at(-1) ? nozzles : [])] : nozzles).map(q => [q, K])),
      each = (wide, fn) => new T.InstancedBufferAttribute(new Float32Array(all.flatMap(([q, K]) => fn(q, K))), wide),
      colour = (c, power) => new T.Color(c).multiplyScalar(power).toArray(),
      own = {
        spot: each(4, q => [q.x - x, q.y - y, q.z - z, q.r * 2]),
        col0: each(4, (q, { c, power, wide }) => [...colour(c, power), wide]),
        end0: each(4, (q, { end, power, long }) => [...colour(end, power), long]),
        how: each(4, (q, { core = 0, beads = 1, soft = 0, lash }) => [core, beads, soft, lash]),
        now: each(2, () => [1, seed]),
      };
    size = Math.max(...all.map(([q]) => q.r)) * 2;
    [near, far] = [FINE, ROUGH].map(shape => {
      const g = new T.InstancedBufferGeometry();
      g.index = shape.index;
      g.instanceCount = all.length;
      for (const [k, v] of Object.entries({ position: shape.attributes.position, ...own })) g.setAttribute(k, v);
      return g;
    });
    fire.geometry = near;
  };
  fit([{ x: 0, y: 0, z: 0, r: size / 2 }], engine, false);
  group.visible = false;
  return {
    group,
    fit,
    // How hard it burns: 0 is out, 1 is cruising, 2 and more is a booster.
    set(k) {
      group.visible = k > 0;
      const { now } = near.attributes,
        hard = k * (0.9 + Math.random() * 0.2);
      for (let i = 0; i < now.count; i++) now.setX(i, hard);
      now.needsUpdate = true;
    },
    /** Is it too far off to see its corners? */
    rough: yes => (fire.geometry = yes ? far : near),
    // Its glare, and the light it throws on everything near. Once a frame, after the missile has moved.
    glare(k, seen = true) {
      if (k <= 0) return;
      group.getWorldPosition(V);
      const j = (0.85 + Math.random() * 0.3) * Math.min(1.8, k) * dim;
      const dark = byNight();
      if (seen) {
        spot(V.x, V.y, V.z, (2 + k) * size, '#ffc08a', 0.9 * j * dark, 5, 6);
        spot(V.x, V.y, V.z, 1.1 * size * (0.7 + 0.3 * k), '#ffeed4', 1.5 * j, 2, 3);
      }
      lamp(V.x, V.y, V.z, 2.2 * j * dark, 11 + 7 * Math.min(2, k) * size, 0, '#ffc592');
    },
    free,
  };
}
