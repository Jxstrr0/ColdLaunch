// The unbroken smoke behind a missile. A trail is a string of beads laid down by distance. Each bead is carried by the wind
// and by eddies, so the string bends and twists as it hangs there, and each grows and thins as it gets older. Between every
// two beads the graphics chip draws a length of pipe full of smoke, and works out how much smoke each dot of the picture looks
// through. The lengths meet on shared planes, so there is no seam from the side, from behind or from inside. One draw call for all of them.
//
// plume.js says what each engine's smoke is like. This file only draws it and lets it drift.
import * as T from 'three';
import { scene } from './kit.js';
import { air, wind, LAMPS } from './smoke.js';
import { look, onLook } from '../quality.js';

const MAX = 1000, // beads
  SIZE = 16,
  data = new Float32Array((MAX + 1) * SIZE),
  buf = new T.InstancedInterleavedBuffer(data, SIZE).setUsage(T.DynamicDrawUsage);

// Billows, as a small repeating block of noise: how thick the smoke is in alpha, and which way it thins out in red, green and
// blue, which is what the light goes by.
const N = 32;
const billows = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    v = new Float32Array(N * N * N).fill(0);
  // Round lumps of three sizes, each the distance to the nearest of a scatter of points
  for (const [cells, part] of [[3, 0.55], [6, 0.3], [11, 0.15]]) {
    const pts = new Float32Array(cells ** 3 * 3).map(rnd),
      w = N / cells;
    for (let z = 0, j = 0; z < N; z++)
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++, j++) {
          const px = x / w, py = y / w, pz = z / w, cx = px | 0, cy = py | 0, cz = pz | 0;
          let best = 9;
          for (let c = -1; c < 2; c++)
            for (let b = -1; b < 2; b++)
              for (let a = -1; a < 2; a++) {
                const k = (((cz + c + cells) % cells) * cells * cells + ((cy + b + cells) % cells) * cells + ((cx + a + cells) % cells)) * 3,
                  dx = cx + a + pts[k] - px, dy = cy + b + pts[k + 1] - py, dz = cz + c + pts[k + 2] - pz,
                  d = dx * dx + dy * dy + dz * dz;
                if (d < best) best = d;
              }
          v[j] += part * Math.max(0, 1 - Math.sqrt(best) * 1.05);
        }
  }
  let low = 9, high = 0;
  for (const q of v) (low = Math.min(low, q)), (high = Math.max(high, q));
  for (let i = 0; i < v.length; i++) v[i] = Math.min(1, ((v[i] - low) / (high - low)) * 1.25);
  const out = new Uint8Array(v.length * 4),
    at = (x, y, z) => v[((z + N) % N) * N * N + ((y + N) % N) * N + ((x + N) % N)],
    half = q => Math.max(0, Math.min(255, 127.5 - q * 340));
  for (let z = 0, j = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, j += 4) {
        out[j] = half(at(x + 1, y, z) - at(x - 1, y, z));
        out[j + 1] = half(at(x, y + 1, z) - at(x, y - 1, z));
        out[j + 2] = half(at(x, y, z + 1) - at(x, y, z - 1));
        out[j + 3] = at(x, y, z) * 255;
      }
  const t = new T.Data3DTexture(out, N, N, N);
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();

const own = { billows: { value: billows }, px: { value: 0.002 } };
const material = new T.ShaderMaterial({
  // The light and the fires are the very same ones the puffs of smoke use, so the two always match.
  uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...own, ...air },
  defines: { STEPS: 2 },
  fog: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `
// For each end: where and how wide, the plane it shares with its neighbour and how torn it is, how thick and how hot, its colour,
// and, in the gaps between those, the place it was made, which is where its lumps are read from, so they ride along with it.
attribute vec4 a0, a1, a2, a3, b0, b1, b2, b3;
uniform float px; uniform vec4 lampAt[${LAMPS}]; uniform vec3 lampCol[${LAMPS}];
varying vec3 vAt;
flat varying vec4 fA, fB, fa, fb; flat varying vec3 fnA, fnB, fcA, fcB, flA, flB, foA, foB;
#include <fog_pars_vertex>
vec3 lit(vec3 p){
  vec3 sum = vec3(0.);
  for (int i = 0; i < ${LAMPS}; i++) { vec3 d = lampAt[i].xyz - p; float k = lampAt[i].w * lampAt[i].w; k = k / (k + dot(d, d) * 6.); sum += lampCol[i] * k * k; }
  return sum;
}
void main(){
  gl_Position = vec4(2., 2., 2., 1.);
  if (a2.x < 0. || b2.x < 0. || (a2.x + b2.x) < .0005) return;
  vec3 A = (viewMatrix * vec4(a0.xyz, 1.)).xyz, B = (viewMatrix * vec4(b0.xyz, 1.)).xyz;
  if (A.z > -.5 && B.z > -.5) return;
  // Never thinner than a dot or so, or it would twinkle far off. What it gains in width it loses in thickness.
  float la = length(A), lb = length(B), ra = max(a0.w, px * la), rb = max(b0.w, px * lb);
  // Smoke right in front of the lens fades away.
  vec3 D = B - A; float k = clamp(-dot(A, D) / max(dot(D, D), 1e-4), 0., 1.), near = smoothstep(1.5, 13., length(A + D * k) - mix(ra, rb, k) * .5);
  // Looking along a trail from close by, you would see nothing else, and not the missile either. So there it is thin.
  float from = length(A + B) * .5; near *= mix(1., .14, smoothstep(.72, .96, abs(dot(normalize(A + B), normalize(D)))) * (1. - smoothstep(35., 80., from)));
  if (near <= 0.) return;
  fA = vec4(A, ra); fB = vec4(B, rb); fnA = mat3(viewMatrix) * a1.xyz; fnB = mat3(viewMatrix) * b1.xyz;
  if (dot(fnA, D) < 0.) fnA = -fnA;
  if (dot(fnB, D) < 0.) fnB = -fnB;
  fa = vec4(a2.x * near * a0.w / ra, 0., a2.z, a1.w); fb = vec4(b2.x * near * b0.w / rb, 0., b2.z, b1.w);
  foA = vec3(a2.y, a2.w, a3.w); foB = vec3(b2.y, b2.w, b3.w);
  fcA = a3.rgb; fcB = b3.rgb; flA = lit(a0.xyz); flB = lit(b0.xyz);
  // A flat piece that covers it, whichever way it is seen from.
  float cut = -.5;
  vec3 P = A.z > cut ? mix(A, B, (A.z - cut) / (A.z - B.z)) : A, Q = B.z > cut ? mix(B, A, (B.z - cut) / (B.z - A.z)) : B;
  vec2 d = Q.xy / -Q.z - P.xy / -P.z; float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.);
  vec3 E = position.x < 0. ? P : Q; float w = (position.x < 0. ? ra : rb), e = length(E);
  w *= 1.04 / sqrt(max(.12, 1. - w * w / (e * e))); // a ball close to you covers more than its own width
  E.xy += (d * position.x + vec2(-d.y, d.x) * position.y) * w;
  vAt = E;
  vec4 mvPosition = vec4(E, 1.); gl_Position = projectionMatrix * mvPosition;
  float far = length(E); vec4 g = projectionMatrix * vec4(E * (1. - min(.5, w * .6 / far)), 1.); gl_Position.z = g.z / g.w * gl_Position.w;
  #include <fog_vertex>
}`,
  fragmentShader: `
precision highp sampler3D;
uniform sampler3D billows; uniform float px; uniform vec3 sunAt, sunCol, over, under;
varying vec3 vAt;
flat varying vec4 fA, fB, fa, fb; flat varying vec3 fnA, fnB, fcA, fcB, flA, flB, foA, foB;
#include <common>
#include <fog_pars_fragment>
void main(){
  mat3 turn = transpose(mat3(viewMatrix)); // from the camera's terms to the world's, whichever camera this is
  vec3 ray = normalize(vAt), D = fB.xyz - fA.xyz; float L = length(D); vec3 ax = D / L;
  // Where this line of sight goes into the pipe and comes out.
  float along = dot(ray, ax), q = max(1. - along * along, 1e-4); vec3 m = -fA.xyz + ax * dot(fA.xyz, ax), n = ray - ax * along;
  float tc = -dot(m, n) / q, mid = clamp(dot(ray * tc - fA.xyz, ax) / L, 0., 1.);
  mid = mix(.5, mid, smoothstep(.02, .3, q)); // looking straight down it, the middle will do
  float R = mix(fA.w, fB.w, mid), b2 = dot(m + n * tc, m + n * tc), h = R * R - b2;
  if (h <= 0.) discard;
  h = sqrt(h / q); float t0 = tc - h, t1 = tc + h, slice = (t1 - t0) / float(STEPS), first = t0;
  // cut off at the planes it shares with its neighbours
  float c = dot(ray, fnA); if (abs(c) < 1e-5) c = 1e-5; float t = dot(fA.xyz, fnA) / c; if (c > 0.) t0 = max(t0, t); else t1 = min(t1, t);
  c = dot(ray, fnB); if (abs(c) < 1e-5) c = 1e-5; t = dot(fB.xyz, fnB) / c; if (c > 0.) t1 = min(t1, t); else t0 = max(t0, t);
  t0 = max(t0, .5);
  if (t1 <= t0) discard;
  float through = 1.; vec3 sum = vec3(0.), axw = turn * ax; float heat = 0.;
  vec3 side = sunAt - axw * dot(sunAt, axw); float facing = length(side); side /= max(facing, 1e-3);
  float glowing = .7 + .6 * pow(.5 + .5 * dot(turn * ray, sunAt), 4.); // smoke lights up round the edges with the sun behind it
  // How blurred to read the lumps, worked out here: left to the chip, it guesses wrong where two lengths meet, and a line shows.
  float blur = log2(max(1., px * max(t0, tc) * .27 / R * ${N}.));
  for (int i = 0; i < STEPS; i++) {
    // The whole pipe is cut into slices, as if it had no ends, and this length only takes its share of each. Its neighbour takes the
    // rest and looks at the same spot, so no line shows where they meet.
    float u0 = max(t0, first + slice * float(i)), u1 = min(t1, first + slice * float(i + 1)), dt = u1 - u0;
    if (dt <= 0.) continue;
    vec3 p = ray * clamp(first + slice * (float(i) + .5), u0 - R, u1 + R) - fA.xyz; float k = dot(p, ax);
    vec3 off = turn * (p - ax * k) / R; k = clamp(k / L, -1., 2.);
    vec4 f = max(mix(fa, fb, k), 0.); vec3 o = mix(foA, foB, k); // thickness, nothing, heat, how torn
    float r2 = dot(off, off);
    vec4 z = textureLod(billows, off * .27 + o, blur);
    #if STEPS > 2
      vec4 y = textureLod(billows, off * .7 + o * 2.7, blur + 1.4); z = mix(z, textureLod(billows, off * .2 + o * .4, blur), f.w * .6); z = mix(z, y, .26);
    #endif
    // Solid in the middle, lumpy at the edge, and eaten away into wisps as it gets old.
    float body = clamp((1. - r2) * (1.35 + f.w * .5) - (1. - z.a) * (.75 + f.w * .9), 0., 1.) * f.x;
    float a = 1. - exp(-body * dt);
    vec3 lump = z.rgb * 2. - 1.;
    // How much smoke the sun has come through to get here, and which side of its lump this is.
    float s = dot(off, side), deep = sqrt(max(0., 1. - r2 + s * s)) - s, sun = exp(-deep * min(3., f.x * R * .55) * facing) * (.55 + .9 * clamp(dot(lump, sunAt) * .8 + .5, 0., 1.)) + .12;
    vec3 light = sunCol * sun * 1.15 * glowing + mix(under, over, clamp(.5 + .42 * off.y + .4 * lump.y, 0., 1.)) * (.5 + .4 * z.a) + mix(flA, flB, k) * (.45 + .5 * z.a);
    sum += through * a * mix(fcA, fcB, k) * light; heat += through * a * f.z * (.2 + .8 * z.a) * (1. - .6 * r2);
    through *= 1. - a;
  }
  float cover = 1. - through;
  if (cover < .004) discard;
  gl_FragColor = vec4(sum / cover, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  vec3 body = gl_FragColor.rgb;
  heat /= cover; // how hot it is, and not how much there is of it
  gl_FragColor.rgb = vec3(pow(heat, 1.3) * 5., pow(heat, 1.6) * 2.6, pow(heat, 2.8) * .8);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    gl_FragColor.rgb *= 1. - .75 * smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  float shine = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  gl_FragColor = vec4((body * (1. - .92 * shine) + gl_FragColor.rgb) * cover, cover);
}`,
});
// The same as in smoke.js: film.js wants to know how much of what is behind still shows. A computer also looks closer.
onLook(({ film }) => {
  material.blendSrcAlpha = film ? T.ZeroFactor : null;
  material.blendDstAlpha = film ? T.OneMinusSrcAlphaFactor : null;
  const steps = film ? 4 : 2;
  if (material.defines.STEPS !== steps) (material.defines.STEPS = steps), (material.needsUpdate = true);
});
const quad = new T.InstancedBufferGeometry();
quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
quad.setIndex([0, 1, 2, 0, 2, 3]);
// One length of pipe reads two beads that lie next to each other in the list.
for (let i = 0; i < 4; i++) quad.setAttribute('a' + i, new T.InterleavedBufferAttribute(buf, 4, i * 4)), quad.setAttribute('b' + i, new T.InterleavedBufferAttribute(buf, 4, SIZE + i * 4));
quad.instanceCount = 0;
const pipes = new T.Mesh(quad, material);
pipes.frustumCulled = false;
pipes.renderOrder = 1.9; // under the puffs
scene.add(pipes);

const trails = [];
let count = 0; // beads in the air
/**
 * Lay smoke behind something that moves. Call it every frame that it makes any.
 * s: keeps the trail, one object for each thing that leaves one. x, y, z: where the smoke comes out now. back: how it leaves, in metres a second.
 * like: what the smoke is like, from plume.js: { r, wide, soon, life, thick, c, to, hot, curl, gap, torn }. size: 1 is a small missile.
 */
export function lay(s, x, y, z, back, like, size = 1) {
  let t = s.smoke;
  // A jump means it is another missile, or another time, so it is another trail.
  if (t && (t.gone || Math.hypot(x - t.tip.x, y - t.tip.y, z - t.tip.z) > 80)) t = null;
  if (!t) {
    t = s.smoke = { beads: [], tip: null, run: 0, seed: Math.random() * 99, live: true, over: 0, tidy: 0.5 };
    trails.push(t);
  }
  const was = t.beads.at(-1),
    tip = { x, y, z, vx: back[0], vy: back[1], vz: back[2], t: 0, size, like, run: t.run, in: t.run / 7, ox: x, oy: y, oz: z };
  t.live = true;
  t.idle = t.over = 0;
  if (!was) t.beads.push({ ...tip });
  else {
    const far = Math.hypot(x - was.x, y - was.y, z - was.z),
      gap = like.gap * size * (t.far || 1),
      from = t.tip;
    // however far it went this frame, the beads are laid evenly
    if (far >= gap) {
      const n = Math.min(24, Math.floor(far / gap));
      for (let i = 1; i <= n; i++) {
        const k = (i * gap) / far;
        t.run += gap / size;
        const X = was.x + (x - was.x) * k, Y = was.y + (y - was.y) * k, Z = was.z + (z - was.z) * k;
        t.beads.push({ ...tip, x: X, y: Y, z: Z, ox: X, oy: Y, oz: Z, run: t.run, in: t.run / 7, t: from ? 0.016 * (1 - k) : 0 });
      }
      count += n;
    }
    const last = t.beads.at(-1);
    tip.run = last.run + Math.hypot(x - last.x, y - last.y, z - last.z) / size;
  }
  t.tip = tip;
}

const tints = new Map(),
  tint = c => tints.get(c) || (tints.set(c, new T.Color(c)), tints.get(c)),
  C = new T.Color();
let n = 0;
function write(b, t, nx, ny, nz) {
  const o = n++ * SIZE,
    { like, size } = b,
    k = b.t / like.life,
    R = (like.r + (like.wide - like.r) * (1 - Math.exp(-b.t / like.soon)) + like.wide * 0.35 * k) * size * (1 + Math.min(1, b.t) * (0.2 * Math.sin(b.run * 0.19 + t.seed) + 0.16 * Math.sin(b.run * 0.43 - t.seed * 2)));
  // Thin right behind the nozzle. Once the engine has stopped, the end it leaves hanging frays away to nothing.
  const since = Math.max(0, t.tip.run - b.run),
    hot = like.hot ? 0.04 : 0.3, // none of it shows inside the flame
    fresh = (hot + Math.min(1, (since / (like.hot ? 5 : 2)) ** 1.5)) * (1 - t.over) + (hot + 1) * Math.min(1, since / 14) ** 1.5 * t.over;
  C.copy(tint(like.c)).lerp(tint(like.to), Math.min(1, k * 1.8));
  data[o] = b.x;
  data[o + 1] = b.y;
  data[o + 2] = b.z;
  data[o + 3] = R;
  data[o + 4] = nx;
  data[o + 5] = ny;
  data[o + 6] = nz;
  data[o + 7] = Math.min(1, (like.torn || 0) + k);
  // The same smoke in a wider pipe is thinner. Written as how much there is across it, so the numbers in plume.js mean what you see.
  data[o + 8] = k >= 1 ? 0 : ((like.thick * (1 - k ** 2) ** 1.5) / R) * Math.min(1, b.in) * fresh;
  data[o + 9] = (b.ox * 0.06) / size;
  data[o + 10] = like.hot ? like.hot * Math.exp(-b.t * 8 - (t.tip.run - b.run) * 0.4) : 0;
  data[o + 11] = (b.oy * 0.06) / size;
  data[o + 12] = C.r;
  data[o + 13] = C.g;
  data[o + 14] = C.b;
  data[o + 15] = (b.oz * 0.06) / size;
}
export function tick(dt, cam, clock, high) {
  own.px.value = (0.9 * 2 * Math.tan((cam.fov * Math.PI) / 360)) / (high || 800);
  const e = cam.position;
  count = 0;
  for (let i = trails.length; i--; ) {
    const t = trails[i],
      { beads } = t;
    for (const b of beads) {
      b.t += dt;
      const k = 1 - Math.exp(-(b.like.drag ?? 2.2) * dt),
        // Eddies: slow swirls a few dozen metres across that old smoke goes along with. Each trail is in a patch of its own.
        w = (b.like.curl ?? 1) * Math.min(1, b.t * 0.5),
        q = clock * 0.35 + t.seed,
        m = b.run * 0.021 + t.seed, // and no stretch of it bends as much as the last
        u = Math.sin(b.y * 0.11 + b.z * 0.053 + q + Math.sin(m) * 2) + 0.55 * Math.sin(b.z * 0.16 - b.y * 0.05 - q * 1.7),
        v = (0.6 + 0.6 * Math.sin(m * 2.3)) * Math.sin(b.x * 0.061 - b.z * 0.071 + q * 1.3 + Math.sin(m * 1.7) * 2) + 0.5 * Math.sin(b.x * 0.17 + b.z * 0.12 + q * 0.6),
        g = Math.sin(b.x * 0.051 + b.y * 0.13 - q * 0.9 + Math.sin(m * 1.3) * 2) + 0.55 * Math.sin(b.y * 0.21 - b.x * 0.14 + q * 1.9);
      b.vx += (wind.x + u * 1.7 * w - b.vx) * k;
      b.vy += (wind.y + (b.like.rise || 0) + v * 1.2 * w - b.vy) * k;
      b.vz += (wind.z + g * 1.7 * w - b.vz) * k;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
    }
    while (beads.length && beads[0].t >= beads[0].like.life) beads.shift();
    const far = t.tip ? Math.hypot(t.tip.x - e.x, t.tip.y - e.y, t.tip.z - e.z) : 0;
    t.far = far > 1800 ? 4 : far > 600 ? 2 : 1;
    // Old smoke is wide, so it needs fewer beads to hold its shape. Every other one goes, where the string is nearly straight.
    if ((t.tidy -= dt) < 0) {
      t.tidy = 0.4;
      for (let j = beads.length - 2; j > 1; j -= 2) {
        const a = beads[j - 1], b = beads[j], c = beads[j + 1],
          R = b.like.wide * b.size;
        if (b.t < 1.2 || Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) > R * (1.1 + far / 400)) continue;
        if (Math.hypot(b.x - (a.x + c.x) / 2, b.y - (a.y + c.y) / 2, b.z - (a.z + c.z) / 2) < R * 0.22) beads.splice(j, 1);
      }
    }
    if (!t.live && !beads.length) t.gone = true, trails.splice(i, 1);
    count += beads.length;
  }
  // Too many altogether: the oldest smoke goes first.
  const room = Math.min(MAX - 5 * trails.length, MAX * look.crowd);
  for (let over = count - room; over > 0 && trails.length; ) {
    const t = trails.reduce((a, b) => (b.beads.length > a.beads.length ? b : a));
    t.beads.splice(0, Math.min(over, 8));
    over -= 8;
  }
  // The furthest first. Each is drawn from both its ends towards the spot nearest you, so that near smoke always covers far smoke.
  const d = q => Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z);
  for (const t of trails) {
    if (!t.live) t.over = Math.min(1, t.over + dt / 0.7);
    t.list = t.live ? [...t.beads, t.tip] : t.beads;
    t.d = Infinity;
    t.list.forEach((b, i) => d(b) < t.d && ((t.d = d(b)), (t.near = i)));
    if ((t.idle += dt) > 0.0035) t.live = false; // the same moment drawn again, as when the game stands still, keeps its end
  }
  trails.sort((a, b) => b.d - a.d);
  n = 0;
  for (const t of trails) {
    const { list, near } = t,
      put = i => {
        const p = list[Math.max(0, i - 1)], q = list[Math.min(list.length - 1, i + 1)],
          x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, l = Math.hypot(x, y, z) || 1;
        write(list[i], t, x / l, y / l, z / l);
      },
      // the end of a run: nothing joins it to the next
      stop = () => (data.fill(0, n * SIZE, (n + 1) * SIZE), (data[n++ * SIZE + 8] = -1));
    if (near > 0) {
      for (let i = 0; i <= near; i++) put(i);
      stop();
    }
    if (near < list.length - 1) {
      for (let i = list.length - 1; i >= near; i--) put(i);
      stop();
    }
  }
  // Always at least one, if only an empty one: then the chip has made ready before the first missile goes, not as it does.
  if (!n) data[8] = -1;
  quad.instanceCount = Math.max(1, n - 1);
  buf.clearUpdateRanges();
  buf.addUpdateRange(0, n * SIZE);
  buf.needsUpdate = true;
}
/** All of it gone at once, for a cut to another time or place. */
export function clear() {
  for (const t of trails) t.gone = true;
  trails.length = 0;
}
/** For the tools: how many beads there are, in how many trails. */
export const load = () => ({ beads: n, trails: trails.length });
