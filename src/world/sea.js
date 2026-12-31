// The rough sea. Waves are worked out on the graphics chip, and heightAt() gives the same height to the rest of the game,
// so the ship, splashes and camera can ride on the water you see. All positions are world metres. +y is up, sea level is 0.
import * as T from 'three';
import { scene } from './kit.js';
import { land } from '../sim/land.js';

// The big waves: direction (degrees), length (m), height (m), sharpness. Weather scales the height.
// Several nearby directions and odd lengths, so the pattern never visibly repeats.
const WAVES = [
  { dir: 196, len: 96, high: 1.15, sharp: 1.3 },
  { dir: 221, len: 61, high: 0.82, sharp: 1.5 },
  { dir: 172, len: 41, high: 0.58, sharp: 1.6 },
  { dir: 243, len: 27, high: 0.38, sharp: 1.8 },
  { dir: 187, len: 17, high: 0.26, sharp: 1.8 },
  { dir: 152, len: 11, high: 0.15, sharp: 1.8 },
].map(w => {
  const k = (2 * Math.PI) / w.len,
    a = (w.dir * Math.PI) / 180;
  // Deep water waves: long ones travel faster. "mean" keeps the average height at 0.
  let mean = 0;
  for (let i = 0; i < 64; i++) mean += Math.exp(w.sharp * (Math.sin((i / 64) * 2 * Math.PI) - 1)) / 64;
  return { ...w, kx: Math.cos(a) * k, kz: Math.sin(a) * k, speed: Math.sqrt(9.8 * k), mean };
});

const RINGS = 104,
  SPOKES = 168,
  FAR = 5200;
let now = 0,
  rough = 1,
  coast = null;

// How much of the wave is left near land: 1 out at sea, close to 0 on a beach.
const calmBy = depth => {
  const v = Math.max(0, Math.min(1, (depth - 0.6) / 8));
  return v * v * (3 - 2 * v);
};

// Behind a breakwater the sea is nearly flat. haven: x, z and how far the shelter reaches, or 0 for none.
const haven = new T.Vector3(),
  sheltered = (x, z) => {
    if (!haven.z) return 1;
    const v = Math.max(0, Math.min(1, (Math.hypot(x - haven.x, z - haven.y) / haven.z - 0.85) / 0.35));
    return 0.1 + 0.9 * v * v * (3 - 2 * v);
  };
/** Calm the water round x, z, as far as r metres. shelter(0, 0, 0) puts the open sea back. */
export const shelter = (x, z, r) => haven.set(x, z, r);

/** Height of the water at a spot, in metres. Cheap enough to call a few dozen times a frame. */
export function heightAt(x, z, clock = now) {
  let y = 0;
  for (const w of WAVES)
    y += w.high * (Math.exp(w.sharp * (Math.sin(w.kx * x + w.kz * z - w.speed * clock) - 1)) - w.mean);
  return y * 2 * rough * (coast ? calmBy(-land(coast, x, z)) : 1) * sheltered(x, z);
}

/** How a floating hull sits: { y, pitch, roll }. Averages the water under it, so a long ship cuts through small waves. */
export function ride(x, z, heading, clock, long = 72, wide = 12) {
  const c = Math.cos(heading),
    s = Math.sin(heading),
    at = (a, b) => heightAt(x + c * a - s * b, z + s * a + c * b, clock);
  let bow = 0,
    stern = 0,
    left = 0,
    right = 0;
  for (const k of [0.12, 0.27, 0.42]) {
    bow += at(long * k, 0) / 3;
    stern += at(-long * k, 0) / 3;
    left += at(long * (k - 0.27), -wide) / 3;
    right += at(long * (k - 0.27), wide) / 3;
  }
  return {
    y: (bow + stern) / 2,
    pitch: Math.atan2(bow - stern, long * 0.54),
    roll: Math.atan2(left - right, wide * 2),
  };
}

// One small repeating picture, made at start-up. Red and green hold the slope of the ripples, blue holds blotchy noise
// for foam and clouds. It tiles because every wave in it fits a whole number of times.
export const noise = (() => {
  const N = 256,
    h = new Float32Array(N * N),
    blot = new Float32Array(N * N),
    data = new Uint8Array(N * N * 4);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sum = (out, count, lo, hi, fall, lean) => {
    for (let i = 0; i < count; i++) {
      const f = lo * Math.pow(hi / lo, rnd()),
        a = lean ? 3.6 + (rnd() - 0.5) * 2.2 : rnd() * 6.283,
        p = rnd() * 6.283;
      const fx = Math.round(Math.cos(a) * f),
        fz = Math.round(Math.sin(a) * f),
        n = Math.hypot(fx, fz);
      if (!n) continue;
      const high = Math.pow(n, -fall);
      for (let y = 0, j = 0; y < N; y++)
        for (let x = 0; x < N; x++, j++) out[j] += high * Math.sin(((fx * x + fz * y) / N) * 6.2832 + p);
    }
  };
  sum(h, 44, 3, 40, 1.05, true);
  sum(blot, 60, 2, 34, 0.85, false);
  let top = 0;
  for (const v of blot) top = Math.max(top, Math.abs(v));
  const slopes = new Float32Array(N * N * 2);
  let steep = 0;
  for (let y = 0, j = 0; y < N; y++)
    for (let x = 0; x < N; x++, j++) {
      slopes[j * 2] = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)];
      slopes[j * 2 + 1] = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
      steep = Math.max(steep, Math.abs(slopes[j * 2]), Math.abs(slopes[j * 2 + 1]));
    }
  for (let j = 0; j < N * N; j++) {
    data[j * 4] = 128 + (slopes[j * 2] / steep) * 127;
    data[j * 4 + 1] = 128 + (slopes[j * 2 + 1] / steep) * 127;
    data[j * 4 + 2] = 128 + Math.max(-1, Math.min(1, (blot[j] / top) * 1.5)) * 127;
    data[j * 4 + 3] = 255;
  }
  const t = new T.DataTexture(data, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
})();

// A small map of how deep the water is, so waves die down near the shore and foam gathers along it.
const DEPTH = 256,
  depthMap = new T.DataTexture(new Uint8Array(DEPTH * DEPTH).fill(255), DEPTH, DEPTH, T.RedFormat);
depthMap.magFilter = depthMap.minFilter = T.LinearFilter;
depthMap.unpackAlignment = 1;
depthMap.needsUpdate = true;

const v3 = c => new T.Color(c),
  num = n => n.toFixed(5);
const own = {
  haven: { value: haven },
  time: { value: 0 },
  rough: { value: 1 },
  wind: { value: 1 },
  noise: { value: noise },
  depthMap: { value: depthMap },
  area: { value: new T.Vector4(0, 0, 1, 0) },
  deep: { value: v3('#16262a') },
  lit: { value: v3('#4c6462') },
  foam: { value: v3('#c9d1ce') },
  zenith: { value: v3('#76858b') },
  horizon: { value: v3('#a9b0ae') },
  sunCol: { value: v3('#000') },
  sunDir: { value: new T.Vector3(0.5, 0.6, -0.6).normalize() },
  // Wakes. Yours is first, then up to three others. where: x, z and the way the bow points. size: half the length, half the
  // width, speed, and how hard she is turning.
  where: { value: [...Array(4)].map(() => new T.Vector4(0, 0, 1, 0)) },
  // Foam where something hit the water: x, z, how old, how big. Fires near the water: where, how bright, and their colour.
  rings: { value: [...Array(6)].map(() => new T.Vector4()) },
  fires: { value: [...Array(2)].map(() => new T.Vector4()) },
  fireCol: { value: [...Array(2)].map(() => new T.Color(0, 0, 0)) },
  size: { value: [new T.Vector4(36, 6, 0, 0), ...[...Array(3)].map(() => new T.Vector4())] },
};
const uniforms = Object.assign(T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]), own);

const SHARED = `
uniform float time, rough; uniform sampler2D depthMap; uniform vec4 area; uniform vec3 haven;
float sheltered(vec2 p){ return haven.z < 1. ? 1. : mix(.1, 1., smoothstep(.85, 1.2, distance(p, haven.xy) / haven.z)); }
float depthAt(vec2 p){ vec2 u = (p - area.xy) / area.z; return area.w < .5 || abs(u.x - .5) > .5 || abs(u.y - .5) > .5 ? 10. : texture2D(depthMap, u).r * 10.; } // off the map it is deep
float calmBy(float d){ return smoothstep(.6, 8.6, d); }
// Adds up the big waves. Returns the height, and the slope through "slope". Short waves fade with distance.
float waves(vec2 p, float far, out vec2 slope){
  float y = 0., e; slope = vec2(0.);
${WAVES.map(w => `  e = ${num(2 * w.high)} * smoothstep(${num(w.len * 42)}, ${num(w.len * 9)}, far); { float a = dot(p, vec2(${num(w.kx)}, ${num(w.kz)})) - ${num(w.speed)} * time, q = exp(${num(w.sharp)} * (sin(a) - 1.)); y += e * (q - ${num(w.mean)}); slope += e * q * ${num(w.sharp)} * cos(a) * vec2(${num(w.kx)}, ${num(w.kz)}); }`).join('\n')}
  return y;
}`;

const material = new T.ShaderMaterial({
  uniforms,
  lights: true,
  fog: true,
  vertexShader: `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
varying vec3 vP; varying float vCalm, vHigh;
${SHARED}
void main(){
  vec4 worldPosition = modelMatrix * vec4(position, 1.);
  float far = length(position.xz); vec2 s;
  vCalm = calmBy(depthAt(worldPosition.xz)) * rough * sheltered(worldPosition.xz);
  vHigh = waves(worldPosition.xz, far, s);
  worldPosition.y += vHigh * vCalm; vP = worldPosition.xyz;
  vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition;
  vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.);
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`,
  fragmentShader: `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
#include <fog_pars_fragment>
varying vec3 vP; varying float vCalm, vHigh;
uniform float wind; uniform sampler2D noise; uniform vec3 deep, lit, foam, zenith, horizon, sunCol, sunDir; uniform vec4 where[4], size[4], rings[6], fires[2]; uniform vec3 fireCol[2];
${SHARED}
void main(){
  vec2 p = vP.xz; vec3 look = cameraPosition - vP; float far = length(look); look /= far;
  vec2 s; waves(p, far, s); s *= vCalm;
  // Two layers of ripples sliding over each other. They fade out far away, where they would only shimmer.
  vec2 blow = vec2(-.82, -.57) * time;
  vec3 a = texture2D(noise, (p + blow * 2.6) / 23.).rgb, b = texture2D(noise, (p.yx * vec2(1., -1.) + blow.yx * 1.7) / 61.).rgb, c = texture2D(noise, (p + blow * 1.2) / 210.).rgb, f = texture2D(noise, (p + blow * 1.4).yx / 6.3).rgb;
  float close = smoothstep(90., 12., far); // fine detail, only right by the camera
  vec2 ripple = (a.rg - .5) * 1.0 + (b.rg - .5).yx * vec2(-1., 1.) * .9 + (f.rg - .5) * .9 * close;
  float near = 1. / (1. + far * far / 250000.), calm = min(1., vCalm / max(.01, rough));
  s += ripple * (.25 + .5 * wind) * (.45 + .55 * calm) * near;
  vec3 n = normalize(vec3(-s.x, 1., -s.y));
  // Colour: dark water looking down, sky looking across, and a little light coming through the crests.
  float up = max(dot(n, look), 0.), mirror = .03 + .82 * pow(1. - up, 5.) * mix(1., .62, smoothstep(300., 3000., far) * min(1., rough));
  vec3 r = reflect(-look, n); vec3 sky = mix(horizon, zenith, pow(clamp(r.y, 0., 1.), .5));
  float crest = vHigh * vCalm;
  vec3 water = mix(deep, lit, clamp(.16 + crest * .13 + (1. - calm) * .25 + (c.b - .5) * .3, 0., 1.));
  float shade = getShadowMask();
  water *= .55 + .45 * shade;
  vec3 col = mix(water, sky, mirror) + sunCol * pow(max(dot(r, sunDir), 0.), 90.) * shade * (.4 + a.b);
  // Foam: breaking crests, long streaks blown down the wind, the shoreline and the wake.
  float grain = clamp(.5 + (a.b * .5 + b.b * .5 - .5) * 1.5 + (f.b - .5) * .7 * close, 0., 1.), white = smoothstep(1.2, 1.7 + vCalm, crest * 1.25 + ((grain - .5) * 2.6 + (c.b - .5) * .9) * min(1.2, vCalm)) * min(1., .25 + wind * .75);
  vec2 w = vec2(dot(p, vec2(.82, .57)), dot(p, vec2(-.57, .82))); float streak = texture2D(noise, w / vec2(330., 15.) + vec2(time * .012, 0.)).b;
  white = max(white, smoothstep(.62, .95, streak) * smoothstep(.42, .7, grain) * (.5 - .25 * close) * mix(.35, 1., near) * wind * calm);
  float d = depthAt(p); white = max(white, smoothstep(2.6, .2, d + sin(time * .8 + p.x * .05) * .45 - (grain - .5) * 2.6) * .8);
  for (int i = 0; i < 4; i++) {
    vec4 at = where[i], big = size[i]; vec2 q = p - at.xy; if (big.z < .2 || dot(q, q) > 360000.) continue;
    float along = dot(q, at.zw), back = big.x - along, tail = clamp(-along, 0., 160.), side = abs(dot(q, vec2(-at.w, at.z)) - big.w * tail * tail * .5), go = min(1., big.z / 9.), grow = big.x / 36.;
    float astern = -along - big.x * .8;
    // White water churned up behind, then two arms spreading from the bow.
    float churn = smoothstep(1., 0., side / (big.y * 1.05 + max(0., astern) * .06)) * smoothstep(-2., 7., astern) * exp(-max(0., astern) / (130. * grow));
    float arm = back * .27, wide = 1.6 + back * .035, bow = back > 0. ? exp(-pow((side - arm - big.y * .12) / wide, 2.)) * exp(-back / (85. * grow)) : 0.;
    float hug = smoothstep(big.y + 3.5, big.y - .5, side) * step(abs(along), big.x * .98);
    white = max(white, clamp((churn * 1.5 + bow * 1.15 + hug * .75) * go * (.25 + grain * 1.45) - .28, 0., 1.));
  }
  for (int i = 0; i < 6; i++) {
    vec4 q = rings[i]; if (q.w <= 0.) continue; float d = length(p - q.xy), R = q.w * (3.2 + 7. * (1. - exp(-q.z * 1.3))); if (d > R * 1.4) continue;
    float old = exp(-q.z * .28), edge = exp(-pow((d - R) / (.7 + R * .12), 2.)) * exp(-q.z * .9);
    white = max(white, clamp(edge * .9 + smoothstep(R, R * .35, d) * old * 1.2 * (.2 + grain * 1.5) - (1. - old) * .35, 0., 1.));
  }
  // Up close, thin foam breaks into lace.
  white = clamp(white, 0., 1.); white *= mix(1., smoothstep(.0, .16, abs(f.b - .5) + white * .22 - .06), close * .85);
  col = mix(col, foam * (.62 + .38 * shade) * (.8 + .3 * grain), white * .9);
  // Firelight: a glittering path towards the fire, and a glow on the water right under it.
  for (int i = 0; i < 2; i++) {
    vec3 d = fires[i].xyz - vP; float l = length(d), k = fires[i].w * fires[i].w; d /= l;
    if (fireCol[i].r > 0.) col += fireCol[i] * (k / (k + l * l) * max(0., dot(n, d)) * (.02 + .22 * white) + k / (k + l * l * .12) * pow(max(dot(r, d), 0.), 60.) * .55);
  }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
});
// Rings around the camera: small squares close by, big ones far off. The skirt of rings moves with the camera.
const grid = new T.BufferGeometry();
{
  const at = [0, 0, 0],
    tri = [];
  for (let i = 1; i <= RINGS; i++) {
    const k = i / RINGS,
      r = (FAR * (Math.exp(6.2 * k) - 1)) / (Math.exp(6.2) - 1) + k * 26;
    for (let j = 0; j < SPOKES; j++) {
      const a = ((j + (i % 2) * 0.5) / SPOKES) * 2 * Math.PI;
      at.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  }
  const id = (i, j) => (i ? 1 + (i - 1) * SPOKES + (j % SPOKES) : 0);
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < SPOKES; j++) {
      if (!i) {
        tri.push(0, id(1, j + 1), id(1, j));
        continue;
      }
      const [a, b, c, d] = [id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1)];
      i % 2 ? tri.push(a, b, d, a, d, c) : tri.push(a, b, c, b, d, c);
    }
  grid.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  grid.setIndex(tri);
}
const sea = new T.Mesh(grid, material);
sea.frustumCulled = false;
sea.receiveShadow = true;
sea.renderOrder = 1; // after the ship and the land, so the water behind them isn't painted for nothing

scene.add(sea);

// Read the depth of a new coast into the little map.
function sound() {
  const zs = coast.map(m => m.z),
    x0 = -100,
    z0 = Math.min(...zs) - 1300,
    size = Math.max(Math.max(...coast.map(m => m.L)) + 700, Math.max(...zs) + 1300 - z0),
    d = depthMap.image.data;
  own.area.value.set(x0, z0, size, 1);
  for (let j = 0, i = 0; j < DEPTH; j++)
    for (let k = 0; k < DEPTH; k++, i++)
      d[i] =
        Math.max(
          0,
          Math.min(1, -land(coast, x0 + ((k + 0.5) / DEPTH) * size, z0 + ((j + 0.5) / DEPTH) * size) / 10),
        ) * 255;
  depthMap.needsUpdate = true;
}

/** Weather sets these: rough 0 to 2 (wave height), wind 0 to 1.5 (foam and ripples), and the colours. */
export function setSea(o) {
  rough = own.rough.value = o.rough;
  own.wind.value = o.wind;
  for (const k of ['deep', 'lit', 'foam', 'zenith', 'horizon', 'sunCol', 'sunDir']) own[k].value.copy(o[k]);
}
// The wake follows the ship. moved is how far it went this frame, long and wide are the hull at the waterline, all in metres.
let gone = 0,
  turned = 0,
  faced = 0;
export function wake(x, z, heading, moved, long = 72, wide = 12) {
  own.size.value[0].x = long / 2;
  own.size.value[0].y = wide / 2;
  own.where.value[0].set(x, z, Math.cos(heading), Math.sin(heading));
  gone = moved;
  turned = moved > 0.01 ? Math.atan2(Math.sin(heading - faced), Math.cos(heading - faced)) / moved : 0;
  faced = heading;
}
/** Wakes for up to three other ships, each { x, z, heading, speed, long, wide }. Call it every frame; [] clears them. */
export function wakes(ships) {
  for (let i = 0; i < 3; i++) {
    const q = ships[i];
    if (q) own.where.value[i + 1].set(q.x, q.z, Math.cos(q.heading), Math.sin(q.heading));
    own.size.value[i + 1].set((q?.long || 0) / 2, (q?.wide || 0) / 2, q?.speed || 0, 0);
  }
}
/** What fx.js has going on: the brightest fires { x, y, z, now, reach, c }, and the splashes { x, z, t, k }. */
export function lights(bright, rings) {
  own.fires.value.forEach((v, i) => {
    const l = bright[i];
    if (l) v.set(l.x, l.y, l.z, l.reach), own.fireCol.value[i].copy(l.c).multiplyScalar(l.now);
    else own.fireCol.value[i].setRGB(0, 0, 0);
  });
  own.rings.value.forEach((v, i) => (rings[i] ? v.set(rings[i].x, rings[i].z, rings[i].t, rings[i].k) : v.set(0, 0, 0, 0)));
}
/** Put the water under a camera. There is only one sheet of it, so a second camera has to ask before it looks. */
export const under = cam => sea.position.set(cam.position.x, 0, cam.position.z);
export function tick(dt, clock, cam, place) {
  if (place && place !== coast) {
    coast = place;
    sound();
  }
  now = own.time.value = clock;
  under(cam);
  if (dt < 0.002) return;
  const k = 1 - Math.exp(-1.5 * dt);
  const mine = own.size.value[0];
  mine.z += (gone / dt - mine.z) * k;
  mine.w += (Math.max(-0.012, Math.min(0.012, turned)) - mine.w) * k;
}
