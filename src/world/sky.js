// Sky, light, fog and rain. Each kind of weather is a row of data, so a mission only has to name one.
import * as T from 'three';
import { scene } from './kit.js';
import { noise, setSea } from './sea.js';

// zenith, horizon: sky colours (fog takes the horizon's). cloud: 0 clear to 1 solid. dark: how heavy the cloud looks.
// sun: strength of the low sun, sunAt: its direction. sky, ground, fill: soft light from above and below.
// near, far: where the haze starts and where it hides everything. rain: 0 to 1. deep, lit, foam: the water's colours.
// lamps: how brightly ships show their lights, 0 to 1.
export const LIGHT = {
  overcast: {
    lamps: 0.12,
    zenith: '#6f7d84',
    horizon: '#aab0ad',
    cloud: 0.8,
    dark: 0.42,
    sunCol: '#ffe9c8',
    sun: 1.5,
    sunAt: [0.55, 0.5, -0.65],
    sky: '#dbe4e6',
    ground: '#565a50',
    fill: 2.1,
    near: 350,
    far: 3300,
    rain: 0,
    deep: '#17272b',
    lit: '#4e6664',
    foam: '#d5dcd9',
  },
  clearing: {
    lamps: 0,
    zenith: '#6d8a98',
    horizon: '#d0c4ab',
    cloud: 0.52,
    dark: 0.35,
    sunCol: '#ffd29a',
    sun: 3,
    sunAt: [0.55, 0.34, -0.75],
    sky: '#dfeef0',
    ground: '#6b6a4c',
    fill: 1.7,
    near: 500,
    far: 3600,
    rain: 0,
    deep: '#152a30',
    lit: '#527270',
    foam: '#e6e6da',
  },
  storm: {
    lamps: 0.55,
    zenith: '#444f55',
    horizon: '#7f8886',
    cloud: 1,
    dark: 0.7,
    sunCol: '#cfd8da',
    sun: 0.5,
    sunAt: [0.5, 0.7, -0.5],
    sky: '#b9c6ca',
    ground: '#3f443f',
    fill: 1.9,
    near: 90,
    far: 2300,
    rain: 1,
    deep: '#101d20',
    lit: '#41585a',
    foam: '#c3ccca',
  },
  fog: {
    lamps: 0.5,
    zenith: '#8d9696',
    horizon: '#b3b8b4',
    cloud: 0.3,
    dark: 0.1,
    sunCol: '#fff3dd',
    sun: 0.7,
    sunAt: [0.5, 0.6, -0.6],
    sky: '#e3e8e6',
    ground: '#6a6e66',
    fill: 2.4,
    near: 20,
    far: 1500,
    rain: 0,
    deep: '#223234',
    lit: '#5d7371',
    foam: '#d5dad6',
  },
  dawn: {
    lamps: 0.4,
    zenith: '#6c8494',
    horizon: '#d2b9a4',
    cloud: 0.62,
    dark: 0.4,
    sunCol: '#ffc59a',
    sun: 2.3,
    sunAt: [0.62, 0.24, -0.72],
    sky: '#cfdbe4',
    ground: '#5d574e',
    fill: 1.7,
    near: 300,
    far: 3200,
    rain: 0,
    deep: '#15272e',
    lit: '#4c696c',
    foam: '#ddd8d0',
  },
  dusk: {
    lamps: 0.8,
    zenith: '#34424f',
    horizon: '#a3755c',
    cloud: 0.72,
    dark: 0.55,
    sunCol: '#ff9a58',
    sun: 2.6,
    sunAt: [0.6, 0.17, -0.78],
    sky: '#8fa3b4',
    ground: '#4a3d35',
    fill: 1.5,
    near: 400,
    far: 3300,
    rain: 0,
    deep: '#111d24',
    lit: '#3f555b',
    foam: '#c4b9ae',
  },
  night: {
    lamps: 1,
    zenith: '#101a24',
    horizon: '#33424c',
    cloud: 0.6,
    dark: 0.6,
    sunCol: '#a9c4dc',
    sun: 1.3,
    sunAt: [0.5, 0.55, -0.67],
    sky: '#6f8799',
    ground: '#232a2e',
    fill: 1.35,
    near: 300,
    far: 3000,
    rain: 0,
    deep: '#070e13',
    lit: '#22353d',
    foam: '#8b9aa1',
  },
};
// rough: wave height, where 1 is a proper rough sea. wind: ripples, streaks and breaking crests.
export const SEA = {
  calm: { rough: 0.3, wind: 0.25 },
  moderate: { rough: 0.68, wind: 0.7 },
  rough: { rough: 1, wind: 1 },
  heavy: { rough: 1.45, wind: 1.35 },
};
const COLOURS = ['zenith', 'horizon', 'sunCol', 'sky', 'ground', 'deep', 'lit', 'foam'],
  NUMBERS = ['cloud', 'dark', 'sun', 'fill', 'near', 'far', 'rough', 'wind', 'rain', 'lamps'];
const load = w => {
  const o = {};
  for (const k of COLOURS) o[k] = new T.Color(w[k]);
  for (const k of NUMBERS) o[k] = w[k];
  o.dir = new T.Vector3(...w.sunAt).normalize();
  return o;
};
export const now = load({ ...LIGHT.overcast, ...SEA.rough });
let from = null,
  to = null,
  k = 1,
  took = 0;

const S = {
  zenith: { value: now.zenith },
  horizon: { value: now.horizon },
  sunCol: { value: now.sunCol },
  dir: { value: now.dir },
  cloud: { value: 0 },
  dark: { value: 0 },
  sun: { value: 0 },
  time: { value: 0 },
  noise: { value: noise },
};
const dome = new T.Mesh(
  new T.SphereGeometry(4600, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: S,
    vertexShader:
      'varying vec3 p; void main(){ p = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }', // as far off as can be
    fragmentShader: `
varying vec3 p; uniform vec3 zenith, horizon, sunCol, dir; uniform float cloud, dark, sun, time; uniform sampler2D noise;
void main(){
  vec3 d = normalize(p); float h = max(d.y, 0.), glow = max(dot(d, dir), 0.);
  vec3 c = mix(horizon, zenith, pow(h, .45));
  // Clouds are a flat sheet overhead, so they bunch up towards the horizon like real ones.
  vec2 q = d.xz / (h + .16) * .11 + time * vec2(-.0016, -.0011);
  float a = texture2D(noise, q).b, b = texture2D(noise, q * 2.7 + time * .0009).b, e = texture2D(noise, q * 7.1).b, n = a * .56 + b * .3 + e * .14;
  float sheet = smoothstep(.78 - cloud * .62, .98 - cloud * .42, n), belly = smoothstep(.3, .75, a * .5 + b * .5);
  vec3 bright = mix(horizon * 1.08, sunCol, .12 * min(1., sun)) , heavy = mix(horizon, zenith, .75) * (1. - dark * .55);
  float show = smoothstep(.015, .2, h);
  c += sunCol * sun * (pow(glow, 7.) * .11 + pow(glow, 1400.) * 5. * (1. - sheet));
  c = mix(c, mix(heavy, bright, belly) + sunCol * sun * pow(glow, 10.) * .12 * (1. - dark * .5), sheet * show);
  gl_FragColor = vec4(c, 1.); // no tone mapping, because fog isn't mapped either and the two have to meet at the horizon
  #include <colorspace_fragment>
}`,
  }),
);
dome.frustumCulled = false;
dome.renderOrder = 10; // after everything solid, so only the sky you can see gets painted

const sun = new T.DirectionalLight('#fff', 1),
  soft = new T.HemisphereLight('#fff', '#444', 1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 420 });
sun.shadow.bias = -0.002;

// Rain: thin streaks in a box that follows the camera. They lean with the wind, and with how fast the camera moves.
const DROPS = 2600,
  BOX = 46,
  U = {
    time: { value: 0 },
    fall: { value: new T.Vector3() },
    slide: { value: new T.Vector3() },
    amount: { value: 0 },
    col: { value: new T.Color() },
  };
const rain = (() => {
  const at = new Float32Array(DROPS * 6),
    end = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) {
    const p = [Math.random(), Math.random(), Math.random()];
    at.set(p, i * 6);
    at.set(p, i * 6 + 3);
    end[i * 2 + 1] = 1;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(at, 3));
  g.setAttribute('end', new T.BufferAttribute(end, 1));
  const m = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: U,
      vertexShader: `attribute float end; uniform vec3 fall, slide; varying float a; void main(){ vec3 p = (fract(position + slide) - .5) * ${BOX}.; a = 1. - smoothstep(6., ${BOX / 2}., length(p)); p -= fall * end * .045; gl_Position = projectionMatrix * viewMatrix * vec4(p + cameraPosition, 1.); }`,
      fragmentShader:
        'uniform vec3 col; uniform float amount; varying float a; void main(){ gl_FragColor = vec4(col, a * amount * .5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 5;
  return m;
})();

function apply() {
  scene.fog.color.copy(now.horizon);
  scene.fog.near = now.near;
  scene.fog.far = now.far;
  S.cloud.value = now.cloud;
  S.dark.value = now.dark;
  S.sun.value = now.sun;
  sun.color.copy(now.sunCol);
  sun.intensity = now.sun;
  soft.color.copy(now.sky);
  soft.groundColor.copy(now.ground);
  soft.intensity = now.fill;
  rain.visible = now.rain > 0.02;
  U.amount.value = now.rain;
  U.col.value.copy(now.horizon).multiplyScalar(1.5);
  setSea({
    rough: now.rough,
    wind: now.wind,
    deep: now.deep,
    lit: now.lit,
    foam: now.foam,
    zenith: now.zenith,
    horizon: now.horizon,
    sunCol: new T.Color().copy(now.sunCol).multiplyScalar(now.sun * 0.35 * (1 - now.cloud * 0.6)),
    sunDir: now.dir,
  });
}
scene.fog = new T.Fog('#aaa', 300, 3000);
scene.add(dome, soft, sun, sun.target, rain);
/** Change the weather: light and sea are names from the lists above. With seconds, it rolls in slowly. */
export function setWeather({ light = 'overcast', sea = 'rough' } = {}, seconds = 0) {
  to = load({ ...(LIGHT[light] || LIGHT.overcast), ...(SEA[sea] || SEA.rough) });
  from = {};
  for (const c of COLOURS) from[c] = now[c].clone();
  for (const n of NUMBERS) from[n] = now[n];
  from.dir = now.dir.clone();
  took = seconds;
  k = 0;
  if (!seconds) blend(1);
}
function blend(v) {
  k = v;
  for (const c of COLOURS) now[c].lerpColors(from[c], to[c], v);
  for (const n of NUMBERS) now[n] = from[n] + (to[n] - from[n]) * v;
  now.dir.lerpVectors(from.dir, to.dir, v).normalize();
  apply();
}
/** How far around that spot shadows reach, in metres. A bigger ship needs more. */
export function span(half) {
  half = Math.max(70, half);
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }).updateProjectionMatrix();
}
/** Point the shadows at whatever matters right now. */
export function shine(x, y, z) {
  sun.target.position.set(x, y, z);
  sun.position.copy(now.dir);
  sun.position.y = Math.max(0.32, sun.position.y);
  sun.position.normalize().multiplyScalar(200).add(sun.target.position);
}
const last = new T.Vector3(),
  move = new T.Vector3();
let seen = false;
export function tick(dt, clock, cam) {
  S.time.value = clock;
  dome.position.copy(cam.position);
  if (k < 1) blend(Math.min(1, k + dt / took));
  if (rain.visible && dt > 0) {
    move.subVectors(cam.position, last).divideScalar(dt);
    if (!seen || move.length() > 400) move.set(0, 0, 0);
    U.fall.value.set(-13, -30, -9).sub(move);
    U.slide.value.addScaledVector(U.fall.value, dt / BOX);
    for (const a of 'xyz') U.slide.value[a] %= 1;
  }
  last.copy(cam.position);
  seen = true;
}
apply();
