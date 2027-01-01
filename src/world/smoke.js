// Smoke, fire and spray. Each puff is a flat picture turned to the camera, playing a short film of real rolling gas that
// tools/fx/bake.py worked out in 3D. The film knows how the gas looks lit from every side, so puffs take the light of the
// sky you are under, and glow beside a burning engine. One draw call for all of them, however many there are.
import * as T from 'three';
import { scene } from './kit.js';
import { now as sky } from './sky.js';
import { loader } from './models.js';
import { look, onLook } from '../quality.js';

export const LAMPS = 3;
const MAX = 1100,
  SIZE = 16,
  data = new Float32Array(MAX * SIZE),
  buf = new T.InstancedInterleavedBuffer(data, SIZE).setUsage(T.DynamicDrawUsage),
  live = []; // the puffs in the air, in no order
// Which film a puff plays, and how many frames each one has.
// blaze is a whole explosion in one piece. It has pictures of its own, which come later: has.blaze says when.
const FILM = { burst: 0, smoke: 1, spray: 2, blaze: 3 },
  FRAMES = [16, 32, 32, 36];
export const has = { blaze: false };
/** Smoke goes where the wind takes it. Metres a second, the same way the sea's streaks run. */
export const wind = { x: -3.6, y: 0.5, z: -2.4 };

const U = {
  a: { value: null },
  b: { value: null },
  a2: { value: null },
  b2: { value: null },
  sunAt: { value: sky.dir },
  sunCol: { value: new T.Color() },
  over: { value: new T.Color() },
  under: { value: new T.Color() },
  lampAt: { value: [...Array(LAMPS)].map(() => new T.Vector4()) }, // where, and how far its light carries
  lampCol: { value: [...Array(LAMPS)].map(() => new T.Color(0, 0, 0)) },
};
/** The light that smoke is in: trail.js takes the very same. */
export const air = { sunAt: U.sunAt, sunCol: U.sunCol, over: U.over, under: U.under, lampAt: U.lampAt, lampCol: U.lampCol };
const material = new T.ShaderMaterial({
  uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...U },
  fog: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `
attribute vec4 at, how, tint, more;
uniform vec3 sunAt; uniform vec4 lampAt[${LAMPS}]; uniform vec3 lampCol[${LAMPS}];
varying vec4 uvs; varying vec3 vSun, vUp, vLamp, vLit, vTint, vFade; varying vec3 vEdge;
#include <fog_pars_vertex>
vec2 cell(float film, float f, vec2 c){
  if (film > 2.5) return (vec2(mod(f, 6.), floor(f / 6.)) + .5 + c * vec2(.5, -.5)) / 6.;
  float n = film < .5 ? 8. : 16.; vec2 q = (vec2(mod(f, n), floor(f / n)) + .5 + c * vec2(.5, -.5)) / n;
  return vec2(q.x, q.y * 2. + (film < .5 ? 0. : .25 + film * .25));
}
void main(){
  // at: where, half size. how: frame, turn, cover, heat. tint: colour, height of the ground. more: film, mirror, upright, wispiness.
  vec3 to = cameraPosition - at.xyz; float far = length(to); to /= far;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  if (more.z > .5) { U = vec3(0., 1., 0.); R = normalize(cross(U, to) + vec3(1e-4, 0., 0.)); }
  float c = cos(how.y), s = sin(how.y);
  vec3 r = (R * c + U * s) * more.y, u = U * c - R * s, f = normalize(cross(R, U));
  vec3 p = at.xyz + at.w * (r * position.x + u * (position.y + (more.z > .5 ? .93 : 0.)));
  float n = min(floor(how.x), more.x < .5 ? 14. : more.x > 2.5 ? 34. : 30.); vec2 q = position.xy;
  uvs = vec4(cell(more.x, n, q), cell(more.x, n + 1., q));
  vSun = vec3(dot(sunAt, r), dot(sunAt, u), dot(sunAt, f)); vUp = vec3(r.y, u.y, f.y);
  // The fires nearby, added up into one light from one side.
  vec3 way = vec3(0.); vLit = vec3(0.);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = lampAt[i].xyz - at.xyz; float l = length(d) + .01, k = lampAt[i].w * lampAt[i].w; k = k / (k + l * l * 6.); k *= k;
    vLit += lampCol[i] * k; way += d / l * k * (lampCol[i].r + .001);
  }
  if (more.x > 2.5) vLit *= .3; // it is as tall as a house, so a fire at its foot only lights some of it
  way = normalize(way + f * .0005); vLamp = vec3(dot(way, r), dot(way, u), dot(way, f));
  vTint = tint.rgb;
  // Puffs right in front of the lens fade, and puffs sink softly into the water or the ground.
  float near = smoothstep(2., 15., far - at.w * .4);
  vFade = vec3(how.z * near, how.w, clamp(how.x - n, 0., 1.)); vEdge = vec3((p.y - tint.w) / min(4., .4 * at.w + .3), more.w, more.x);
  vec4 mvPosition = viewMatrix * vec4(p, 1.);
  // Drawn a little nearer than it is, so it wraps round what it touches instead of being sliced by it.
  vec4 pulled = mvPosition; pulled.xyz *= 1. - min(.5, at.w * .4 / far);
  gl_Position = projectionMatrix * mvPosition; vec4 g = projectionMatrix * pulled; gl_Position.z = g.z / g.w * gl_Position.w;
  if (near * how.z < .004) gl_Position = vec4(2., 2., 2., 1.);
  #include <fog_vertex>
}`,
  fragmentShader: `
uniform sampler2D a, b, a2, b2; uniform vec3 sunCol, over, under;
varying vec4 uvs; varying vec3 vSun, vUp, vLamp, vLit, vTint, vFade; varying vec3 vEdge;
#include <common>
#include <fog_pars_fragment>
float from(vec3 d, vec3 p, float low, float front, float back){
  vec3 k = d * d; return k.x * (d.x > 0. ? p.r : p.g) + k.y * (d.y > 0. ? p.b : low) + k.z * (d.z > 0. ? front : back);
}
void main(){
  vec3 p, q;
  if (vEdge.z > 2.5) p = mix(texture2D(a2, uvs.xy).rgb, texture2D(a2, uvs.zw).rgb, vFade.z), q = mix(texture2D(b2, uvs.xy).rgb, texture2D(b2, uvs.zw).rgb, vFade.z);
  else p = mix(texture2D(a, uvs.xy).rgb, texture2D(a, uvs.zw).rgb, vFade.z), q = mix(texture2D(b, uvs.xy).rgb, texture2D(b, uvs.zw).rgb, vFade.z);
  // Thinning gas breaks into wisps before it goes.
  float cover = max(0., q.g - vEdge.y) / max(.05, 1. - vEdge.y); cover *= vFade.x * smoothstep(0., 1., vEdge.x);
  float mid = (p.r + p.g + p.b + q.r) * .25, front = .25 + .75 * mid, back = .3 + .3 * (1. - q.g);
  vec3 light = sunCol * from(vSun, p, q.r, front, back) + mix(under, over, .5 + .5 * from(vUp, p, q.r, mid, mid) - .25) * (.55 + .6 * mid);
  light += vLit * from(vLamp, p, q.r, front, back + .3);
  float hot = max(0., q.b * q.b * 3. * vFade.y - .035);
  if (vEdge.z > 2.5) hot *= .3 + 1.05 * smoothstep(.1, .5, mid); // the big one is deeply creased, and the creases are dark
  gl_FragColor = vec4(vTint * light, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  vec3 body = gl_FragColor.rgb;
  gl_FragColor.rgb = vec3(pow(hot, 1.4) * 5., pow(hot, 1.75) * 2.7, pow(hot, 2.9) * 1.05);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    gl_FragColor.rgb *= 1. - .75 * smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  float shine = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  gl_FragColor = vec4(body * cover * (1. - .7 * shine) + gl_FragColor.rgb * vFade.x * smoothstep(0., 1., vEdge.x), cover);
}`,
});
// For film.js, alpha is left holding how much of what is behind the smoke still shows. On the plain screen it would make a hole.
onLook(({ film }) => {
  material.blendSrcAlpha = film ? T.ZeroFactor : null;
  material.blendDstAlpha = film ? T.OneMinusSrcAlphaFactor : null;
});
const quad = new T.InstancedBufferGeometry();
quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
quad.setIndex([0, 1, 2, 0, 2, 3]);
['at', 'how', 'tint', 'more'].forEach((n, i) => quad.setAttribute(n, new T.InterleavedBufferAttribute(buf, 4, i * 4)));
quad.instanceCount = 0;
const puffs = new T.Mesh(quad, material);
puffs.frustumCulled = false;
puffs.renderOrder = 2;
scene.add(puffs);

/** Resolves once the films are in. Until then nothing is drawn, and the game goes on without. */
export const ready = Promise.all(
  ['a', 'b'].map(async n =>
    (await loader.turn(), new T.TextureLoader()).loadAsync(new URL(`../../assets/fx/${n}.jpg`, import.meta.url).href).then(t => {
      t.flipY = false;
      t.anisotropy = 2;
      U[n].value = t;
    }),
  ),
).catch(e => (console.warn('The smoke pictures did not load.', e), (puffs.visible = false)));

// The whole explosion, once there is something to sail on. Until it is here, and if it never comes, fx.js builds one from smaller balls.
ready.then(async () => {
  await loader.turn();
  const pics = await Promise.all(['a', 'b'].map(n => new T.TextureLoader().loadAsync(new URL(`../../assets/fx/blast-${n}${look.film ? '-big' : ''}.webp`, import.meta.url).href)));
  pics.forEach((t, i) => {
    t.flipY = false;
    t.generateMipmaps = false; // soft, and never drawn much smaller than it is, so it can do without its smaller copies
    t.minFilter = T.LinearFilter;
    U[i ? 'b2' : 'a2'].value = t;
  });
  has.blaze = true;
}).catch(e => console.warn('The big explosion did not load.', e));

const ENOUGH = 2.1; // times over that smoke may fill the picture
let thick = 0; // how many times over it does now
const C = new T.Color(),
  tints = new Map(), // '#rrggbb' -> its colour, worked out once
  tint = c => tints.get(c) || (tints.set(c, new T.Color(c)), tints.get(c));
/**
 * Let one puff go. x, y, z, r (radius in metres) and life (seconds) are needed. The rest:
 * v: speed. grow: how many radii it gains by the end. c, to: colour, and what it fades to. cover: 0 to 1, how solid.
 * film, from, till: which film, and the frames it starts and ends on. heat: how hard it burns. rise: how fast it climbs. drag: how soon the
 * wind has it. floor: height of the ground or water under it. up: stands upright on its foot, like a column of water.
 * lie: (x, z) => the height of what is under it there, for heavy gas that rolls along a deck and off the edge. It replaces floor.
 * lean: tips such a column over, in radians. wait: seconds before it shows. keep: never left out, for a trail that would show a gap.
 */
export function emit(o) {
  // Already as much smoke in front of you as a phone can draw smoothly: let fewer go, so what is there stays.
  if (thick > ENOUGH && !o.heat && !o.keep && Math.random() > ENOUGH / thick) return;
  // On a struggling phone smoke and spray thin out. Fire never does, so a hit still looks like one.
  if (look.crowd < 1 && o.film !== 'burst' && Math.random() > look.crowd) return;
  if (live.length >= MAX) {
    // Full: the one nearest its end makes way.
    let k = 0;
    for (let i = 1; i < 40; i++) {
      const j = (Math.random() * MAX) | 0;
      if (live[j].t / live[j].life > live[k].t / live[k].life) k = j;
    }
    live[k] = live[live.length - 1];
    live.pop();
  }
  const [vx, vy, vz] = o.v || [0, 0, 0],
    film = FILM[o.film] ?? 1;
  live.push({
    x: o.x,
    y: o.y,
    z: o.z,
    vx,
    vy,
    vz,
    r: o.r,
    life: o.life,
    grow: o.grow ?? 2,
    a: tint(o.c || '#f2f0ea'),
    b: tint(o.to || o.c || '#c9c6bd'),
    cover: o.cover ?? 0.85,
    film,
    from: o.from ?? (film === 1 ? 5 + Math.random() * 7 : 0),
    till: o.till ?? FRAMES[film] - 1.01,
    heat: o.heat || 0,
    rise: o.rise || 0,
    drag: o.drag ?? 1.7,
    floor: o.floor ?? o.lie?.(o.x, o.z) ?? -999,
    lie: o.lie,
    up: o.up ? 1 : 0,
    flip: Math.random() < 0.5 ? -1 : 1,
    turn: o.up ? o.lean || 0 : o.turn ?? Math.random() * 6.283,
    spin: o.up ? 0 : (Math.random() - 0.5) * (o.spin ?? 0.5),
    t: -(o.wait || 0),
    d: 0,
  });
}

// Fires and flashes that light the smoke, the ship and the sea.
const lamps = [];
/** A light for life seconds, dying away. life 0 is for this frame only, for an engine that calls every frame. */
export const lamp = (x, y, z, power, reach, life = 0, c = '#ff9a45') => lamps.push({ x, y, z, power, reach, life, t: 0, c: tint(c) });
/** How much a fire lights up what is round it: nearly all of it at night, and little by day, when the sky drowns it. */
export const byNight = () => 1 - 0.96 * Math.min(1, U.over.value.g / 0.6);
/** The brightest few after each tick, strongest first: { x, y, z, now, reach, c }. */
export let bright = [];

export function tick(dt, cam) {
  const e = cam.position;
  for (const l of lamps) (l.now = l.power * (l.life ? (1 - l.t / l.life) ** 2 : 1)), (l.sort = (l.now * l.reach) / (60 + Math.hypot(l.x - e.x, l.y - e.y, l.z - e.z)));
  lamps.sort((a, b) => b.sort - a.sort);
  bright = lamps.slice(0, LAMPS);
  for (let i = 0; i < LAMPS; i++) {
    const l = bright[i];
    if (l) U.lampAt.value[i].set(l.x, l.y, l.z, l.reach), U.lampCol.value[i].copy(l.c).multiplyScalar(l.now);
    else U.lampCol.value[i].setRGB(0, 0, 0);
  }
  for (let i = lamps.length; i--; ) if ((lamps[i].t += dt) >= lamps[i].life) lamps.splice(i, 1);

  U.sunCol.value.copy(sky.sunCol).multiplyScalar(sky.sun * 0.46);
  U.over.value.copy(sky.sky).multiplyScalar(sky.fill * 0.4);
  U.under.value.copy(sky.ground).multiplyScalar(sky.fill * 0.4);

  const m = cam.matrixWorld.elements;
  const hurry = 1 + Math.max(0, thick - ENOUGH) * 0.35; // and what is there thins out sooner
  for (let i = live.length; i--; ) {
    const p = live[i];
    if ((p.t += p.heat || p.t < 1 ? dt : dt * hurry) >= p.life) {
      live[i] = live[live.length - 1];
      live.pop();
      continue;
    }
    if (p.t > 0) {
      const k = 1 - Math.exp(-p.drag * dt),
        w = p.up ? 0 : 1;
      p.vx += (wind.x * w - p.vx) * k;
      p.vy += (wind.y * w + p.rise - p.vy) * k;
      p.vz += (wind.z * w - p.vz) * k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.lie) p.floor += (p.lie(p.x, p.z) - p.floor) * Math.min(1, dt * 4);
      if (p.y < p.floor + p.r * 0.3 && !p.up) p.y = p.floor + p.r * 0.3;
      p.turn += p.spin * dt;
    }
    p.d = (p.x - m[12]) * m[8] + (p.y - m[13]) * m[9] + (p.z - m[14]) * m[10]; // more negative is further off
  }
  live.sort((a, b) => a.d - b.d);
  let n = 0;
  const f = 1 / Math.tan((cam.fov * Math.PI) / 360);
  thick = 0;
  for (const p of live) {
    if (p.t < 0) continue;
    const k = p.t / p.life,
      o = n++ * SIZE,
      soft = p.film === 1,
      end = p.till,
      grown = p.r * (1 + p.grow * (1 - (1 - k) ** 2)) * 1.2;
    if (p.d < 0) thick += Math.min(1, ((grown * f) / Math.max(1, -p.d)) ** 2 / cam.aspect);
    C.copy(p.a).lerp(p.b, Math.min(1, k * 1.5));
    if (p.film === 2) C.multiplyScalar(1.35); // white water throws back more light than smoke
    data[o] = p.x;
    data[o + 1] = p.y;
    data[o + 2] = p.z;
    data[o + 3] = grown;
    data[o + 4] = p.from + (end - p.from) * (p.heat ? k ** 0.8 : k);
    data[o + 5] = p.turn;
    data[o + 6] = p.cover * (soft ? Math.min(1, p.t * 14 + 0.25) * (1 - k ** 3) : 1 - Math.max(0, (k - 0.7) / 0.3) ** 2);
    data[o + 7] = p.heat * (1 - k * 0.75);
    data[o + 8] = C.r;
    data[o + 9] = C.g;
    data[o + 10] = C.b;
    data[o + 11] = p.floor;
    data[o + 12] = p.film;
    data[o + 13] = p.flip;
    data[o + 14] = p.up;
    data[o + 15] = soft ? k * 0.45 : 0;
  }
  quad.instanceCount = n;
  buf.clearUpdateRanges();
  buf.addUpdateRange(0, n * SIZE);
  buf.needsUpdate = true;
}
/** All of it gone at once, for a cut to another time or place. */
export const clear = () => void (live.length = lamps.length = bright.length = 0);
/** For the tools: how many puffs there are, and how many times over they fill the picture. */
export function load(cam, h) {
  let sum = 0;
  const f = 1 / Math.tan((cam.fov * Math.PI) / 360);
  for (let i = 0; i < quad.instanceCount; i++) {
    const o = i * SIZE,
      d = Math.hypot(data[o] - cam.position.x, data[o + 1] - cam.position.y, data[o + 2] - cam.position.z),
      k = (data[o + 3] * f) / Math.max(1, d); // half its height, where the whole picture is 2 high
    sum += Math.min(4 * cam.aspect, 4 * k * k) / (4 * cam.aspect);
  }
  return { puffs: quad.instanceCount, layers: +sum.toFixed(1) };
}
