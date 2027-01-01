// The rough sea. Waves are worked out on the graphics chip, and heightAt() gives the same height to the rest of the game,
// so the ship, splashes and camera can ride on the water you see. All positions are world metres. +y is up, sea level is 0.
import * as T from 'three';
import { scene } from './kit.js';
import { land } from '../sim/land.js';
import { AIR, GLSL, SUNNY, fetchInto, ready as airReady } from './air.js';
import { ripples, stir, ACROSS, STEEP } from './ripples.js';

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
/** Calm the water round x, z, as far as r metres. shelter(0, 0, 0) puts the open sea back.
 *  quay: x, z of a spot on its face, then x, z of the way inland, so the water can mirror it. */
export function shelter(x, z, r, quay) {
  haven.set(x, z, r);
  if (quay) own.bank.value.set(quay[2], quay[3], quay[0] * quay[2] + quay[1] * quay[3], 1);
  else own.bank.value.set(0, 0, 0, 0);
}

/** Height of the water at a spot, in metres. Cheap enough to call a few dozen times a frame. */
export function heightAt(x, z, clock = now) {
  // Real crests aren't ruler straight, so the pattern is bent a little. The shader's waves() must bend it the same way.
  const px = x + 8 * Math.sin(z * 0.0131 + 0.7) + 5 * Math.sin((x - z) * 0.0213),
    pz = z + 8 * Math.sin(x * 0.0117 + 2.1) + 5 * Math.sin((x + z) * 0.0191);
  let y = 0;
  for (const w of WAVES)
    y += w.high * (Math.exp(w.sharp * (Math.sin(w.kx * px + w.kz * pz - w.speed * clock) - 1)) - w.mean);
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
  bank: { value: new T.Vector4() }, // the quay: the way inland, and how far along that its face stands. Last is 1 while there is one
  rain: { value: 0 },
  time: { value: 0 },
  rough: { value: 1 },
  wind: { value: 1 },
  noise: { value: noise },
  depthMap: { value: depthMap },
  area: { value: new T.Vector4(0, 0, 1, 0) },
  deep: { value: v3('#16262a') },
  lit: { value: v3('#4c6462') },
  foam: { value: v3('#c9d1ce') },
  glare: { value: v3('#000') }, // the sun, as bright as the water throws it back
  ripples: { value: ripples },
  froth: { value: noise }, // assets/fx/foam.webp, once it is in
  // Wakes. Yours is first, then up to three others. where: x, z and the way the bow points. size: half the length, half the
  // width, speed, and how hard she is turning.
  where: { value: [...Array(4)].map(() => new T.Vector4(0, 0, 1, 0)) },
  // Foam where something hit the water: x, z, how old, how big. Fires near the water: where, how bright, and their colour.
  rings: { value: [...Array(6)].map(() => new T.Vector4()) },
  fires: { value: [...Array(2)].map(() => new T.Vector4()) },
  fireCol: { value: [...Array(2)].map(() => new T.Color(0, 0, 0)) },
  size: { value: [new T.Vector4(36, 6, 0, 0), ...[...Array(3)].map(() => new T.Vector4())] },
};
/** The foam and the clouds are in. */
export const ready = Promise.all([fetchInto(own.froth, 'foam', 2), airReady]);
const uniforms = Object.assign(T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]), own, AIR);

const SHARED = `
uniform float time, rough; uniform sampler2D depthMap; uniform vec4 area; uniform vec3 haven;
float sheltered(vec2 p){ return haven.z < 1. ? 1. : mix(.1, 1., smoothstep(.85, 1.2, distance(p, haven.xy) / haven.z)); }
float depthAt(vec2 p){ vec2 u = (p - area.xy) / area.z; return area.w < .5 || abs(u.x - .5) > .5 || abs(u.y - .5) > .5 ? 10. : texture2D(depthMap, u).r * 10.; } // off the map it is deep
float calmBy(float d){ return smoothstep(.6, 8.6, d); }
// Adds up the big waves at a moment. Returns the height, and the slope through "slope". Short waves fade with distance.
float waves(vec2 p, float far, float t, out vec2 slope){
  p += vec2(8. * sin(p.y * .0131 + .7) + 5. * sin((p.x - p.y) * .0213), 8. * sin(p.x * .0117 + 2.1) + 5. * sin((p.x + p.y) * .0191));
  float y = 0., e; slope = vec2(0.);
${WAVES.map(w => `  e = ${num(2 * w.high)} * smoothstep(${num(w.len * 42)}, ${num(w.len * 9)}, far); { float a = dot(p, vec2(${num(w.kx)}, ${num(w.kz)})) - ${num(w.speed)} * t, q = exp(${num(w.sharp)} * (sin(a) - 1.)); y += e * (q - ${num(w.mean)}); slope += e * q * ${num(w.sharp)} * cos(a) * vec2(${num(w.kx)}, ${num(w.kz)}); }`).join('\n')}
  return y;
}
// The waves a ship makes as it goes: water heaped up at the stem, short crests stepping out along both arms of the wake, and
// a few slower ones right behind. Returns the height, and the slope through "slope".
uniform vec4 where[4], size[4];
float sq(float v){ return v * v; }
float wash(vec2 p, int i, out vec2 slope){
  slope = vec2(0.); vec4 at = where[i], big = size[i]; vec2 q = p - at.xy, side = vec2(-at.w, at.z);
  float along = dot(q, at.zw), back = big.x - along, tail = clamp(-along, 0., 160.), off = dot(q, side) - big.w * tail * tail * .5, a = abs(off), grow = big.x / 36.;
  if (big.z < .2 || back < -14. || back > 420. * grow || a > back * .42 + big.y + 30.) return 0.;
  float go = min(1., big.z / 9.), root = sqrt(grow), K = .29 / root, astern = back - big.x * 1.8, beam = big.y * min(1., .1 + back / (big.x * .7));
  float arm = exp(-sq((a - back * .27 - big.y * .25) / (3.5 + back * .06))) * smoothstep(0., 14., back) * exp(-back / (150. * grow)) * .62 * go * root, f = K * (a * .82 - back * .57);
  float stem = .95 * go * root * exp(-sq((a - beam) / (2.6 * root))) * exp(-max(back, 0.) / (11. * grow)) * smoothstep(-5., 2., back);
  float k = .15 / root, tow = .6 * go * root * exp(-max(astern, 0.) / (70. * grow)) * smoothstep(-4., 6., astern) * exp(-sq(a / (big.y * 1.5 + max(astern, 0.) * .2))), g = k * astern - 1.2;
  slope = at.zw * (-arm * K * .57 * sin(f) + tow * k * sin(g)) + side * sign(off) * (-arm * K * .82 * sin(f) - stem * (a - beam) / (3.4 * grow));
  return arm * cos(f) + stem + tow * cos(g);
}`;

const material = new T.ShaderMaterial({
  uniforms,
  lights: true,
  fog: true,
  vertexShader: `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
uniform sampler2D noise; uniform float wind;
varying vec3 vP; varying vec4 vSea; varying float vSun, vRow;
${SHARED}
${SUNNY}
void main(){
  vec4 worldPosition = modelMatrix * vec4(position, 1.);
  float far = length(position.xz); vec2 p = worldPosition.xz, s;
  float calm = calmBy(depthAt(p)) * sheltered(p), gust = clamp(texture2D(noise, (p + vec2(.82, .57) * time * 5.) / 530.).b * .7 + texture2D(noise, p.yx / 1370.).b * .3 + .0, 0., 1.);
  float high = waves(p, far, time, s), foam = 0.;
  // Where a crest breaks, and where the last ones broke: foam stays behind and thins while the wave runs on.
  for (int i = 0; i < 4; i++) {
    float ago = float(i) * (.55 + .35 * float(i)); vec2 n;
    foam = max(foam, .92 * smoothstep(1.35, 3.4, (i == 0 ? high : waves(p, far, time - ago, n)) * (.45 + .55 * rough) + (gust - .5) * 3.2 + (wind - 1.) * 1.1) * exp(-ago * .42));
  }
  vSea = vec4(calm * rough, high, gust, foam * calm * min(1., wind * 1.4));
  vSun = sunny(p);
  // Old foam gathers where it blows hardest. In a real wind it is combed into long lines.
  vec2 w = vec2(dot(p, vec2(.82, .57)), dot(p, vec2(-.57, .82))); w.y += 5. * sin(w.x * .021);
  vRow = smoothstep(.3, .8, gust) * mix(1., 1.5 * smoothstep(.25, .9, textureLod(heaps, w / vec2(900., 120.), 2.).g), smoothstep(.3, .9, wind));
  worldPosition.y += high * calm * rough; if (far < 900.) for (int i = 0; i < 4; i++) worldPosition.y += wash(p, i, s) * (.3 + .7 * calm);
  vP = worldPosition.xyz;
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
varying float vSun, vRow; varying vec3 vP; varying vec4 vSea; // how much of the waves is left here, their height, the gusts, and foam
uniform float wind; uniform sampler2D ripples, froth; uniform vec3 deep, lit, foam, glare; uniform vec4 rings[6], fires[2]; uniform vec3 fireCol[2];
${SHARED}
${GLSL}
uniform vec4 bank; uniform float rain;
const mat2 M = mat2(.809, .588, -.588, .809);
// Where a ray goes into and out of a box. w is one over its direction.
vec2 strike(vec3 o, vec3 w, vec3 mid, vec3 half3){ vec3 m = (mid - o) * w, k = abs(w) * half3, a = m - k, b = m + k; return vec2(max(max(a.x, a.y), max(a.z, 0.)), min(b.x, min(b.y, b.z))); }
void main(){
  vec2 p = vP.xz; vec3 look = cameraPosition - vP; float far = length(look); look /= far;
  vec2 s; waves(p, far, time, s); s *= vSea.x;
  float calm = min(1., vSea.x / max(.01, rough)), gust = vSea.z;
  // Ships going by. churn: water beaten white behind them. slick: the smooth pale road they leave for a long way after.
  float churn = 0., slick = 0.; vec2 road = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec4 at = where[i], big = size[i]; vec2 q = p - at.xy; if (big.z < .2 || dot(q, q) > 640000.) continue;
    float along = dot(q, at.zw), back = big.x - along, tail = clamp(-along, 0., 160.), off = dot(q, vec2(-at.w, at.z)) - big.w * tail * tail * .5, side = abs(off), go = min(1., big.z / 9.), grow = big.x / 36.; if (back < -14. || side > back * .45 + big.y * 1.5 + 8.) continue;
    float astern = -along - big.x * .8, aft = max(0., astern), sway = (gust - .5) * 5.;
    if (far < 700.) { vec2 tilt; wash(p, i, tilt); s += tilt * (.3 + .7 * calm) * smoothstep(700., 300., far); }
    float width = big.y * (.8 + .35 * smoothstep(0., 22., aft)) + aft * .055, here = smoothstep(1.25, .25, (side + sway * min(1., aft / 60.)) / width) * smoothstep(-3., 3., along < 0. ? astern - side * .35 : -9.);
    // Boiling behind the screws, thinning to lace, and the two lines where it meets the still water last longest.
    float boil = here * (exp(-aft / (60. * grow)) * .6 + exp(-aft / (240. * grow)) * .5 * smoothstep(1.3, .1, side / width));
    float seam = exp(-sq((side - width * .8) / (1.2 + aft * .012))) * smoothstep(0., 20., astern) * exp(-aft / (300. * grow)) * .62;
    slick = max(slick, smoothstep(1.75, .45, (side + sway) / (width * 1.15)) * smoothstep(-2., 30., astern) * exp(-aft / (420. * grow)) * go);
    // Two arms spreading from the bow. They break where their own crests stand up.
    float arm = back * .27, wide = 1.8 + back * .04, bow = smoothstep(side * .55 - .5, side * .55 + 5., back) * exp(-sq((side - arm - big.y * .12) / wide)) * exp(-max(back, 0.) / (150. * grow)) * (.95 + .3 * cos(.29 / sqrt(grow) * (side * .82 - back * .57)));
    float beam = big.y * min(1., .1 + back / (big.x * .7)); // she narrows to a point at the bow, and the foam along her side with her
    float hug = smoothstep(beam + 4.5, beam - .5, side) * smoothstep(-1.5, 2.5, back) * smoothstep(-4., 12., big.x + along);
    float all = max(max(boil, seam), max(bow * .95, hug * .74)) * go;
    if (all > churn) churn = all, road = vec2(along * .45, off * 1.1);
  }
  // The ripples, large and small. What is too far off to see still counts, as roughness: it spreads the sun and dulls the mirror.
  float amp = (.16 + .84 * min(1.25, wind)) * (.5 + gust) * (.25 + .75 * calm) * (1. - .55 * slick);
  vec3 a = texture2D(ripples, p / ${ACROSS.toFixed(1)}).rgb, b = texture2D(ripples, far < 210. ? M * p / 8.7 - vec2(.03, .02) * time : p * M / 131.).rgb;
  vec2 ra = (a.rg * 2. - 1.) * ${STEEP}, rb = (b.rg * 2. - 1.) * ${STEEP} * .75; float two = far < 210. ? smoothstep(210., 90., far) : smoothstep(210., 700., far), one = 1. - .75 * smoothstep(260., 1100., far); if (far > 210.) rb = M * rb * M;
  ra *= one; rb *= two;
  float dull = amp * amp * (max(.02 * smoothstep(100., 400., far), a.b * ${(2 * STEEP * STEEP).toFixed(4)} - dot(ra, ra)) + max(0., b.b * ${(1.125 * STEEP * STEEP).toFixed(4)} - dot(rb, rb))) + .0012 + .022 * vSea.x * smoothstep(200., 2600., far), sd = sqrt(dull);
  s += amp * (ra + rb * M);
  vec3 n = normalize(vec3(-s.x, 1., -s.y));
  float up = max(dot(n, look), 0.), mirror = .02 + .98 * pow(1. - up, 5. * exp(-2.69 * sd)) / (1. + 22.7 * pow(sd, 1.5));
  vec3 r = reflect(-look, n); r.y = abs(r.y) + sd * .5; r = normalize(r);
  vec3 sky = skyAt(r, 1.5 + sd * 14.), dim = mix(horizon, zenith, .45);
  // Things that stand in the way of the sky: our own hull and what is on it, as two boxes, and the quay and hills in port.
  vec2 off = p - where[0].xy, bow = where[0].zw; vec4 big = size[0];
  if (dot(off, off) < big.x * big.x * 9.) {
    // The finest ripples are smoothed over with distance, or the edges break up into dots.
    vec2 e = s - amp * (ra + rb * M) * smoothstep(8., 70., far) * .8; vec3 r = reflect(-look, normalize(vec3(-e.x, 1., -e.y)));
    float open = smoothstep(.15, .7, r.y / max(look.y, .02)); r.y = abs(r.y) + sd * .3; // the backs of waves only see more water
    vec3 o = vec3(dot(off, bow), vP.y, dot(off, vec2(-bow.y, bow.x))), w = 1. / (vec3(dot(r.xz, bow), r.y, dot(r.xz, vec2(-bow.y, bow.x))) + 1e-4); float k = big.x / 36.;
    vec2 hull = strike(o, w, vec3(0., 2.4 * k, 0.), vec3(big.x * .97, 3. * k, big.y * .9)), top = strike(o, w, vec3(-big.x * .12, 9. * k, 0.), vec3(big.x * .42, 6. * k, big.y * .55));
    float y = vP.y + hull.x / w.y;
    vec2 in2 = clamp((vec2(hull.y, top.y) - vec2(hull.x, top.x)) / (vec2(hull.x, top.x) * .25 + 1.5), 0., 1.) * open; // only grazed: half seen
    sky = mix(sky, dim * vec3(.36, .38, .37), in2.y * .8); sky = mix(sky, dim * mix(vec3(.20, .07, .05), vec3(.30, .33, .33), smoothstep(.6, 1.3, y)), in2.x);
  }
  if (bank.w > 0.) {
    float to = dot(r.xz, bank.xy), t = (bank.z - dot(p, bank.xy)) / max(to, .001), y = vP.y + r.y * t; vec3 hill = mix(dim * vec3(.24, .25, .15), horizon, .25);
    if (to > 0. && t > 0.) sky = y < 2.4 ? dim * vec3(.42, .41, .37) : mix(hill, sky, smoothstep(.3, .42, r.y / max(length(r.xz), .01) + (gust - .5) * .2));
  }
  if (rain > 0. && far < 60.) s += (texture2D(ripples, p / 2.6 + floor(time * 15.) * vec2(.37, .61)).rg - .5) * rain * .5 * smoothstep(60., 10., far), n = normalize(vec3(-s.x, 1., -s.y));
  float shade = getShadowMask(), crest = vSea.y * vSea.x;
  // The water itself: dark looking down, greener where light comes through the top of a wave, and most of all towards the sun.
  float through = clamp(crest * .16 + .12, 0., 1.) * (.45 + 1.3 * pow(max(dot(-look, dir), 0.), 3.)) + .12 * dot(s, look.xz);
  vec3 water = mix(deep, lit, clamp(through + (1. - calm) * .2 + slick * .2, 0., 1.)) * (.6 + .4 * shade) * (.55 + .45 * vSun);
  // Foam. "bare" is how much of the water shows through: the froth picture turns that into thick foam, lace or flecks.
  float d = depthAt(p), cover = vSea.w; vec2 q = p + s * .6;
  bool by = far < 330.; vec3 f = texture2D(froth, by ? q / 15. : p * M / 241.).rgb, f2 = texture2D(froth, M * q / 61.).rgb; float lace = mix(f2.r, f.r, .62 * (by ? smoothstep(330., 70., far) : smoothstep(330., 900., far)));
  cover = max(cover, smoothstep(2.8, .2, d + sin(time * .8 + p.x * .05) * .45 - (gust - .5) * 1.5) * .85);
  // Surf: a few white lines running in where it gets shallow.
  if (d < 7.) cover = max(cover, smoothstep(.55, 1., sin(d * 1.9 + time * .75 + gust * 5.)) * smoothstep(6.5, 2., d) * smoothstep(.2, 1.2, d) * (.35 + .45 * rough) * sheltered(p));
  // Foam in a wake is drawn out along it. The picture is asked for a set sharpness, as road is not the same kind of place all over.
  if (churn > .02) { float l = clamp(log2(far / 26.), 0., 6.), a = textureLod(froth, road / 13., l).r, b = textureLod(froth, road.yx / 31. + .3, max(0., l - 1.)).r; lace = mix(lace, a * .6 + b * .4, .7); cover = max(cover, churn); }
  for (int i = 0; i < 6; i++) {
    vec4 q = rings[i]; if (q.w <= 0.) continue; float d = length(p - q.xy), R = q.w * (3.2 + 7. * (1. - exp(-q.z * 1.3))); if (d > R * 1.4) continue;
    cover = max(cover, max(exp(-sq((d - R) / (.7 + R * .12))) * exp(-q.z * .9), smoothstep(R, R * .35, d) * exp(-q.z * .28)));
  }
  // Foam is thin and see-through at its edges, and only solid where there is plenty of it.
  float soft = mix(.09, .5, smoothstep(40., 1100., far)), over = lace - 1. + cover, white = smoothstep(-soft, soft, over) * (.62 + .38 * smoothstep(0., .34, over)) * smoothstep(.02, .2, cover);
  // Old foam lies about in shreds where it blows hardest. In a real wind it is combed into long lines.
  float old = clamp((wind - .3) * .46, 0., .56) * vRow * calm, shred = mix(f2.b, f.b, .36 * smoothstep(330., 70., far));
  white = max(white, smoothstep(1. - old - soft, 1. - old + soft + .12, shred) * .55);
  water = mix(water, lit * 1.25, clamp(max(cover * .5, slick * .3), 0., .45)); // bubbles under the surface
  // The sun on the water: as many sparks as there are ripples facing the right way.
  vec3 h = normalize(look + dir); vec2 miss = -h.xz / h.y - s; float v = dull + .0006, even = smoothstep(50., 190., far);
  miss += amp * ra * even; v = mix(v, amp * amp * .05 + .004, even * .8); // from afar the rows of the ripple picture would show, so even them out
  float spark = exp(-dot(miss, miss) / (2. * v)) / (6.2832 * v) * (.02 + .98 * pow(1. - max(dot(look, h), 0.), 5.)) / (4. * max(up, .08) * h.y * h.y * h.y);
  sky = mix(sky, vec3(dot(sky, vec3(.3, .6, .1))), .18); // water takes a little colour out of what it mirrors
  vec3 col = mix(water, sky, mirror) + glare * min(spark, 9.) * shade * vSun * vSun;
  col = mix(col, foam * (.42 + .5 * shade * vSun * max(0., .3 + dot(n, dir))) * (.36 + .42 * f.g + .44 * lace), white * .94);
  // Firelight: a glittering path towards the fire, and a glow on the water right under it.
  for (int i = 0; i < 2; i++) {
    vec3 d = fires[i].xyz - vP; float l = length(d), k = fires[i].w * fires[i].w; d /= l;
    if (fireCol[i].r > 0.) col += fireCol[i] * (k / (k + l * l) * max(0., dot(n, d)) * (.02 + .22 * white) + k / (k + l * l * .12) * pow(max(dot(r, d), 0.), 60.) * .55);
  }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Haze the colour of the sky right behind it, so there is no seam at the horizon.
  gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(air(normalize(vec3(-look.x, 0., -look.z))), 1.)).rgb, smoothstep(fogNear, fogFar, vFogDepth));
}`,
});
/** Get the ripples ready for this frame. Call it just before drawing the world. */
export const prepare = renderer => stir(renderer, now);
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
  own.rain.value = o.rain;
  for (const k of ['deep', 'lit', 'foam', 'glare']) own[k].value.copy(o[k]);
}
// In a gale the wind tears the tops off the waves. Called every frame with the camera; only what is near it is made.
const gale = new T.Vector3();
let owed = 0;
export function spindrift(dt, cam, emit) {
  const blow = Math.min(1, (own.wind.value - 0.85) * 2);
  if (blow <= 0 || dt <= 0 || cam.position.y > 70) return;
  cam.getWorldDirection(gale);
  const ahead = Math.atan2(gale.z, gale.x);
  for (owed = Math.min(owed + dt * 700 * blow, 60); owed > 1; owed--) {
    const a = ahead + (Math.random() - 0.5) * 1.7,
      far = 14 + Math.random() ** 1.5 * 170,
      x = cam.position.x + Math.cos(a) * far,
      z = cam.position.z + Math.sin(a) * far,
      y = heightAt(x, z);
    if (y < 1.75 * rough + Math.random()) continue;
    const k = 1 + far / 90;
    emit({ x, y: y + 0.2, z, r: (0.7 + Math.random() * 0.8) * k, grow: 2.6, life: 0.9 + Math.random() * 0.9, v: [-13 - Math.random() * 7, 1.2 + Math.random() * 1.6, -9 - Math.random() * 5], c: '#e3eaea', to: '#c9d3d3', cover: 0.2 + 0.16 * blow, drag: 0.5, from: 14 + Math.random() * 8, floor: y - 0.6 });
  }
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
