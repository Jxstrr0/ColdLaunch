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
uniform float k, wide, tall, time, seed; uniform sampler2D noise; varying float t, rim; varying vec2 vN;
void main(){
  t = -position.x; float a = atan(position.z, position.y);
  float full = .55 + .45 * smoothstep(0., .16, t), R = wide * full * pow(1. - t, .6) * (1. + .1 * sin(t * 26. - time * 60. + seed));
  float lick = texture2D(noise, vec2(t * .5 - time * 2.3, seed + a * .16)).b - .5;
  R *= 1. + lick * t * 1.3;
  vec3 p = vec3(-t * tall * k * (1. + lick * .25 * t), position.y * R, position.z * R);
  vec3 n = normalize(normalMatrix * vec3(.12, position.y, position.z)); vec4 v = modelViewMatrix * vec4(p, 1.);
  rim = abs(dot(n, normalize(-v.xyz))); vN = vec2(a, t); gl_Position = projectionMatrix * v;
}`,
    fragmentShader: `
uniform float k, time, seed, core; uniform vec3 col; uniform sampler2D noise; varying float t, rim; varying vec2 vN;
void main(){
  float streak = texture2D(noise, vec2(vN.y * .7 - time * 3.1, seed + vN.x * .32)).b;
  float bead = 1. + core * 1.6 * pow(abs(cos(t * 15.)), 8.) * exp(-t * 3.2);
  float I = pow(rim, 2.2 + t) * smoothstep(0., .05, t) * pow(1. - t, 1.35) * (.55 + .9 * streak) * bead * min(1.4, .4 + k * .6);
  gl_FragColor = vec4(col * I, 1.);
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

/** size: 1 fits a small missile. Put group at the nozzle, flame streaming along -x. */
export function makeFlame(size = 1) {
  const group = new T.Group(),
    U = { k: { value: 0 }, seed: { value: Math.random() } },
    tongue = (c, power, wide, long, core) => {
      const m = new T.Mesh(
        shape,
        new T.ShaderMaterial({
          ...parts,
          uniforms: { ...U, time: clock, noise: { value: noise }, col: { value: new T.Color(c).multiplyScalar(power) }, wide: { value: wide * size }, tall: { value: long * size }, core: { value: core } },
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 3;
      m.userData.shared = true;
      group.add(m);
    };
  tongue('#ff7a28', 1.7, 1.05, 7.5, 0);
  tongue('#ffc26a', 6, 0.5, 5, 1);
  group.visible = false;
  return {
    group,
    // How hard it burns: 0 is out, 1 is cruising, 2 and more is a booster.
    set(k) {
      group.visible = k > 0;
      U.k.value = k * (0.9 + Math.random() * 0.2);
    },
    // Its glare, and the light it throws on everything near. Once a frame, after the missile has moved.
    glare(k, seen = true) {
      if (k <= 0) return;
      group.getWorldPosition(V);
      const j = (0.85 + Math.random() * 0.3) * Math.min(1.8, k);
      if (seen) {
        spot(V.x, V.y, V.z, (2.6 + 1.5 * k) * size, '#ff8f42', 1.1 * j, 5, 6);
        spot(V.x, V.y, V.z, 1.15 * size * (0.7 + 0.3 * k), '#ffe0b0', 1.8 * j, 2, 3);
      }
      lamp(V.x, V.y, V.z, 2.4 * j, 11 + 7 * Math.min(2, k) * size);
    },
    free() {
      group.children.forEach(m => m.material.dispose());
    },
  };
}
