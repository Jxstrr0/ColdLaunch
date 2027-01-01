// Sky, light, fog and rain. Each kind of weather is a row of data, so a mission only has to name one.
import * as T from 'three';
import { scene } from './kit.js';
import { setSea } from './sea.js';
import { tint } from './lens.js';
import { AIR as S, GLSL, TILE, ready as cloudsIn } from './air.js';
import { onLook } from '../quality.js';

// zenith, horizon: sky colours (fog takes the horizon's). cloud: 0 clear to 1 solid. dark: how heavy the cloud looks.
// sun: strength of the low sun, sunAt: its direction. sky, ground, fill: soft light from above and below.
// near, far: where the haze starts and where it hides everything. rain: 0 to 1. deep, lit, foam: the water's colours.
// scud: torn low cloud, 0 to 1. veil: rain hanging under the cloud far off, 0 to 1.
// lamps: how brightly ships show their lights, 0 to 1.
export const LIGHT = {
  overcast: {
    scud: 0.5,
    veil: 0.4,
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
    scud: 0.15,
    veil: 0.12,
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
    scud: 1,
    veil: 1,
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
    deep: '#17282b',
    lit: '#4c6666',
    foam: '#c3ccca',
  },
  fog: {
    scud: 0,
    veil: 0,
    lamps: 0.5,
    zenith: '#8d9696',
    horizon: '#b3b8b4',
    cloud: 0.1,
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
    scud: 0.2,
    veil: 0.15,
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
    scud: 0.4,
    veil: 0.35,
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
    scud: 0.45,
    veil: 0.3,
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
  NUMBERS = ['cloud', 'dark', 'sun', 'fill', 'near', 'far', 'rough', 'wind', 'rain', 'lamps', 'scud', 'veil'];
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

const dome = new T.Mesh(
  new T.SphereGeometry(4600, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: S,
    vertexShader:
      'varying vec3 p; void main(){ p = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }', // as far off as can be
    defines: { FINE: 1 },
    fragmentShader: `varying vec3 p;
${GLSL}
void main(){
  gl_FragColor = vec4(skyAt(normalize(p), 0.), 1.); // no tone mapping, because fog isn't mapped either and the two have to meet at the horizon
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
      vertexShader: `attribute float end; uniform vec3 fall, slide; uniform float time; varying float a; void main(){ vec3 p = (fract(position + slide) - .5) * ${BOX}., w = p + cameraPosition; float l = length(p); a = (1. - smoothstep(8., ${BOX / 2}., l)) * smoothstep(1., 7., l) * (.5 + .5 * position.x) * (.3 + 1.1 * smoothstep(-.5, .7, sin(w.x * .19 + time * 1.3) * sin(w.z * .16 + time * .8))); p -= fall * end * .032; gl_Position = projectionMatrix * viewMatrix * vec4(p + cameraPosition, 1.); }`,
      fragmentShader:
        'uniform vec3 col; uniform float amount; varying float a; void main(){ gl_FragColor = vec4(col, a * amount * .42);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 5;
  return m;
})();

// How much sun comes through the cloud to one spot, as sunny() in air.js works it out for the water. It is read from a tiny
// copy of the cloud picture. through is that for the ship, so she darkens and lights up again with the sea round her.
const SMALL = 64;
let heaps = null,
  through = 1;
cloudsIn.then(() => {
  const c = document.createElement('canvas'),
    from = S.heaps.value.image;
  c.width = c.height = SMALL;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (from?.data) return; // it never loaded
  g.drawImage(from, 0, 0, SMALL, SMALL);
  heaps = g.getImageData(0, 0, SMALL, SMALL).data;
});
function sunnyAt(x, z, cam) {
  if (!heaps) return 1;
  const k = 0.15 / (now.dir.y + 0.13),
    at = v => Math.floor((v - Math.floor(v)) * SMALL) % SMALL,
    u = at((x - cam.x) * TILE + now.dir.x * k + S.blown.value.x),
    v = at(1 - ((z - cam.z) * TILE + now.dir.z * k + S.blown.value.y)), // the picture is stored upside down
    n = heaps[(v * SMALL + u) * 4] / 255,
    lo = Math.max(1.02 - now.cloud * 1.02, 0.4),
    { smoothstep: step } = T.MathUtils;
  return 1 + step(now.cloud, 0.1, 0.5) * (1 - 0.5 * now.dark) * 0.9 * (0.5 - step(n, lo - 0.16, lo + 0.2));
}

let rich = false; // low cloud and far-off rain, for computers only
function apply() {
  stale = true;
  scene.fog.color.copy(now.horizon);
  scene.fog.near = now.near;
  scene.fog.far = now.far;
  S.zenith.value.copy(now.zenith);
  S.horizon.value.copy(now.horizon);
  S.sunCol.value.copy(now.sunCol);
  S.dir.value.copy(now.dir);
  S.cloud.value = now.cloud;
  S.dark.value = now.dark;
  S.sun.value = now.sun;
  S.scud.value = rich ? now.scud : 0;
  S.veil.value = rich ? now.veil : 0;
  sun.color.copy(now.sunCol);
  sun.intensity = now.sun * through;
  soft.color.copy(now.sky);
  soft.groundColor.copy(now.ground);
  soft.intensity = now.fill;
  rain.visible = now.rain > 0.02;
  U.amount.value = now.rain;
  U.col.value.copy(now.horizon).multiplyScalar(1.5);
  tint(now.deep, now.lit);
  setSea({
    rough: now.rough,
    wind: now.wind,
    rain: now.rain,
    deep: now.deep,
    lit: now.lit,
    foam: now.foam,
    glare: new T.Color().copy(now.sunCol).multiplyScalar(now.sun * 0.85 * Math.max(0, 1 - now.cloud) ** 1.5 * Math.min(1, now.far / 3000) ** 2),
  });
}
// What steel and glass mirror: the same sky, with dark water under it. It also lights them from every side, so for them the
// plain light from above and below is turned down. It is only drawn again when the weather changes.
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replace(
  /irradiance \+= getHemisphereLightIrradiance\(([^;]*)\);/,
  `{ vec3 above = getHemisphereLightIrradiance($1);
  #ifdef USE_ENVMAP
    above *= .5;
  #endif
  irradiance += above; }`,
);
const around = new T.Scene(),
  ball = new T.Mesh(
    new T.SphereGeometry(10, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...S, water: { value: now.deep }, shine: { value: now.lit } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 water, shine;
${GLSL}
void main(){
  vec3 d = normalize(p), c = skyAt(d, 2.); float g = max(0., dot(d, dir));
  c += sunCol * sun * pow(g, 60.) * 1.6 * (1. - cloud * .7); // the glow round the sun, which is what puts a gleam along an edge
  if (d.y < 0.) c = mix(mix(water, shine, .4) * 1.2, c, pow(1. + d.y, 7.) * .8);
  gl_FragColor = vec4(c, 1.);
}`,
    }),
  );
around.add(ball);
let maker = null,
  mirrored = null,
  stale = true,
  drawnAt = -9;
/** Call it before drawing the world. */
export function mirror(renderer) {
  const t = performance.now() / 1000;
  if (!stale || (k < 1 && t - drawnAt < 1.5)) return;
  drawnAt = t;
  stale = k < 1;
  if (!maker) {
    maker = new T.PMREMGenerator(renderer);
    // A phone may empty the graphics chip while you are in another app. Everything else comes back by itself, but not this.
    renderer.domElement.addEventListener('webglcontextrestored', () => ((maker = mirrored = null), (stale = true)), { once: true });
  }
  const was = renderer.getRenderTarget(),
    next = maker.fromScene(around, 0, 0.1, 50);
  renderer.setRenderTarget(was);
  mirrored?.dispose();
  mirrored = next;
  scene.environment = next.texture;
  scene.environmentIntensity = 0.85;
}
// A computer gets a finer shadow picture.
onLook(({ shade, film }) => {
  rich = !!film;
  if (scene.fog) apply();
  if (sun.shadow.mapSize.x === shade) return;
  sun.shadow.mapSize.set(shade, shade);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
});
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
const V2 = new T.Vector2();
let seen = false,
  drift = 0.4; // how far the wind has taken the clouds, in pictures
/** Put the sky over a camera, as under() in sea.js does with the water. */
export const over = cam => {
  dome.position.copy(cam.position);
  S.blown.value.set(0.82 * drift, 0.57 * drift).addScaledVector(V2.set(cam.position.x, cam.position.z), TILE);
};
export function tick(dt, clock, cam) {
  drift += dt * (14 + 16 * now.wind) * TILE;
  over(cam);
  const { x, z } = sun.target.position;
  through += (sunnyAt(x, z, cam.position) - through) * (1 - Math.exp(-dt * 1.2));
  sun.intensity = now.sun * through;
  if (k < 1) blend(Math.min(1, k + dt / took));
  if (rain.visible && dt > 0) {
    U.time.value = clock % 3600;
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
cloudsIn.then(() => (stale = true));
