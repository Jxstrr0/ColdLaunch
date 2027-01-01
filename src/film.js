// The finish on the picture for a computer that can spare the work: soft shade where things meet, light that spills out of
// fire and sun, rays through the cloud, and a little grading. A phone skips all of it and draws straight to the screen.
// The world is drawn exactly as it is for a phone first, so both look like the same game.
import * as T from 'three';
import { onLook } from './quality.js';
import { AIR } from './world/air.js';
import { draw as wet } from './world/lens.js';

let on = false;
onLook(look => (on = !!look.film));
/** Is the finish on? */
export const filming = () => on;

const film = (w, h, o) => new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }),
  room = new T.Scene(),
  flat = new T.Camera(),
  quad = new T.Mesh(new T.PlaneGeometry(2, 2));
quad.frustumCulled = false;
room.add(quad);
const pass = (fragmentShader, uniforms, o) =>
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 v;\n' + fragmentShader,
    uniforms,
    ...o,
  });
const u = value => ({ value });
// Shared by every step that needs to know how far off a dot is.
const lens = { deep: u(null), lens: u(new T.Vector4()), dots: u(new T.Vector2()) },
  FAR_OFF = `uniform sampler2D deep; uniform vec4 lens; uniform vec2 dots; // lens: near, far, and how wide the view is
// These steps are drawn at half size, so p falls right on the edge between two dots of deep. The nudge makes it always take the
// same one: left to rounding, flat ground gets dark lines across it.
float away(vec2 p){ return lens.x * lens.y / (lens.y - texture2D(deep, p + dots * .1).r * (lens.y - lens.x)); }
vec3 place(vec2 p){ float z = away(p); return vec3((p * 2. - 1.) * lens.zw * z, -z); }`;

const shadeMaker = pass(
    `${FAR_OFF}
void main(){
  vec3 p = place(v); float z = -p.z;
  if (z > 520.) { gl_FragColor = vec4(1.); return; }
  // Which way the surface faces, from whichever neighbours lie on the same surface.
  vec3 l = place(v - vec2(dots.x, 0.)), r = place(v + vec2(dots.x, 0.)), d = place(v - vec2(0., dots.y)), t = place(v + vec2(0., dots.y));
  vec3 a = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, b = abs(d.z - p.z) < abs(t.z - p.z) ? p - d : t - p, n = normalize(cross(a, b));
  // Look about on a spiral, near and far, and count what stands above the surface.
  float wide = clamp(2.6 + z * .012, 1., 6.), turn = fract(52.9829 * fract(gl_FragCoord.x * .06711056 + gl_FragCoord.y * .00583715)) * 6.2832, sum = 0.;
  vec2 reach = wide / (z * lens.zw) * .5; reach *= min(1., .16 / max(reach.x, reach.y));
  for (int i = 0; i < 14; i++) {
    float k = (float(i) + .5) / 14., w = turn + float(i) * 2.4; vec3 q = place(v + vec2(cos(w), sin(w)) * reach * k * k) - p;
    float far2 = dot(q, q); sum += max(0., dot(q, n) - .02 - z * .0009) / (far2 + .12) * smoothstep(wide * wide * 1.6, wide * wide * .3, far2);
  }
  gl_FragColor = vec4(vec3(mix(exp(-sum * .2 * wide), 1., smoothstep(260., 520., z))), 1.);
}`,
    lens,
  ),
  // The spiral leaves a grain four dots wide. Average it away, without smearing one thing over another.
  smoother = pass(
    `${FAR_OFF}
uniform sampler2D shade;
void main(){
  float z = away(v), sum = 0., all = 0.;
  for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) {
    vec2 q = v + (vec2(i, j) + .5) * dots; float w = max(.001, 1. - abs(away(q) - z) / (.4 + z * .012)); sum += texture2D(shade, q).r * w; all += w;
  }
  gl_FragColor = vec4(vec3(sum / all), 1.);
}`,
    { ...lens, shade: u(null) },
  ),
  // What is bright enough to spill. Open sky hardly does, unless the sun is in it. Alpha keeps the sky for the rays.
  bright = pass(
    `uniform sampler2D from, deep; uniform vec2 dots;
void main(){
  vec3 c = vec3(0.); float sky = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 q = v + (vec2(i & 1, i >> 1) - .5) * 2. * dots; vec3 a = min(texture2D(from, q).rgb, 1.); float s = step(.99999, texture2D(deep, q).r), m = max(a.r, max(a.g, a.b));
    float fire = smoothstep(.06, .4, a.r - a.b);
    c += a * a * smoothstep(mix(.9, .6, fire * (1. - s)), 1., m) * mix(.55 + .45 * fire, .22, s); sky += s * smoothstep(.55, 1., m);
  }
  gl_FragColor = vec4(c * .25, sky * .25);
}`,
    { from: u(null), deep: lens.deep, dots: u(new T.Vector2()) },
  ),
  down = pass(
    `uniform sampler2D from; uniform vec2 dots;
void main(){
  vec4 c = texture2D(from, v) * .25; for (int i = 0; i < 4; i++) c += texture2D(from, v + (vec2(i & 1, i >> 1) * 2. - 1.) * dots) * .1875; gl_FragColor = c;
}`,
    { from: u(null), dots: u(new T.Vector2()) },
  ),
  up = pass(
    `uniform sampler2D from; uniform vec2 dots; uniform float much;
void main(){
  vec3 c = texture2D(from, v).rgb * .25;
  for (int i = 0; i < 4; i++) { vec2 k = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(from, v + k * dots).rgb * .0625 + texture2D(from, v + vec2(k.x * float(i < 2), k.x * float(i > 1)) * dots).rgb * .125; }
  gl_FragColor = vec4(c * much, 1.);
}`,
    { from: u(null), dots: u(new T.Vector2()), much: u(1) },
    { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor },
  ),
  // Light streaming past the edges of cloud, ship and hill, away from the sun.
  rays = pass(
    `uniform sampler2D from; uniform vec3 sunAt;
void main(){
  vec2 step2 = (sunAt.xy - v) / 26.; vec2 q = v + step2 * fract(52.9829 * fract(gl_FragCoord.x * .0671 + gl_FragCoord.y * .00584)); float sum = 0., k = 1.;
  for (int i = 0; i < 24; i++) { vec2 w = (q - sunAt.xy) * vec2(1.6, 1.); sum += texture2D(from, q).a * k * exp(-dot(w, w) * 9.); q += step2; k *= .965; }
  gl_FragColor = vec4(vec3(sum / 24. * sunAt.z), 1.);
}`,
    { from: u(null), sunAt: u(new T.Vector3()) },
  ),
  finish = pass(
    `uniform sampler2D from, deep, shade, spill, beam; uniform vec2 dots; uniform vec3 sunCol; uniform float t;
void main(){
  vec4 a = texture2D(from, v); vec3 c = a.rgb;
  float m = dot(c, vec3(.3, .59, .11)), ao = texture2D(shade, v).r;
  // Shade in the corners. Smoke in front of them (kept in alpha) and anything burning stays clean.
  c *= mix(vec3(1.), pow(vec3(ao), vec3(.92, 1., 1.06)), a.a * smoothstep(.95, .6, m));
  // Bring back the edge that smoothing takes off.
  vec3 soft = (texture2D(from, v + dots * vec2(.9, .9)).rgb + texture2D(from, v - dots * vec2(.9, .9)).rgb + texture2D(from, v + dots * vec2(-.9, .9)).rgb + texture2D(from, v + dots * vec2(.9, -.9)).rgb) * .25;
  c = max(c + clamp(a.rgb - soft, -.06, .06) * .45, 0.);
  vec3 more = texture2D(spill, v).rgb * .8 + sunCol * texture2D(beam, v).r;
  c = 1. - (1. - min(c, 1.)) * (1. - min(more, 1.));
  // The grade: a firmer curve, cold in the darks and warm in the lights, and the corners held back.
  m = dot(c, vec3(.3, .59, .11));
  c = mix(c, c * c * (3. - 2. * c), .22);
  c += mix(vec3(-.01, .0, .014), vec3(.006, .002, -.006), smoothstep(.1, .8, m)) * smoothstep(0., .06, m);
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.07);
  vec2 e = v - .5; c *= 1. - dot(e, e) * .38;
  c += (fract(sin(dot(gl_FragCoord.xy + t, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012;
  gl_FragColor = vec4(c, 1.);
}`,
    { from: u(null), deep: lens.deep, shade: u(null), spill: u(null), beam: u(null), dots: u(new T.Vector2()), sunCol: u(new T.Color()), t: u(0) },
  );

let size = '',
  world,
  half,
  clean,
  beam,
  steps = [];
function build(w, h) {
  size = w + 'x' + h;
  for (const q of [world, half, clean, beam, ...steps]) q?.dispose();
  // It keeps the colours ready for the screen, as they would have been drawn there, so smoke and haze mix the same way.
  world = film(w, h, { depthBuffer: true, samples: 4, colorSpace: T.SRGBColorSpace, internalFormat: 'RGBA8', depthTexture: new T.DepthTexture(w, h) });
  world.isXRRenderTarget = true; // three.js's own switch for "finish the colours here too"
  const part = k => [Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))];
  half = film(...part(2));
  clean = film(...part(2));
  beam = film(...part(4));
  steps = [4, 8, 16, 32, 64].map(k => film(...part(k), { type: T.HalfFloatType }));
}
const V = new T.Vector3();
/** Draw the world as this camera sees it, onto the screen. */
export function shoot(R, scene, cam) {
  if (!on) return R.render(scene, cam), wet(R);
  const { width: w, height: h } = R.domElement;
  if (size !== w + 'x' + h) build(w, h);
  const draw = (p, to) => ((quad.material = p), R.setRenderTarget(to), R.render(room, flat)),
    texel = q => p => p.uniforms.dots.value.set(1 / q.width, 1 / q.height);
  R.setRenderTarget(world);
  R.render(scene, cam);
  const { uniforms: f } = finish;
  lens.deep.value = world.depthTexture;
  const tall = Math.tan((cam.fov * Math.PI) / 360);
  lens.lens.value.set(cam.near, cam.far, tall * cam.aspect, tall);
  lens.dots.value.set(1 / half.width, 1 / half.height);
  const info = R.info.autoReset;
  R.info.autoReset = false;
  draw(shadeMaker, half);
  smoother.uniforms.shade.value = half.texture;
  draw(smoother, clean);
  bright.uniforms.from.value = world.texture;
  texel(world)(bright);
  draw(bright, steps[0]);
  for (let i = 1; i < steps.length; i++) {
    down.uniforms.from.value = steps[i - 1].texture;
    texel(steps[i - 1])(down);
    draw(down, steps[i]);
  }
  // Where the sun stands in the picture, and how much of it there is to see.
  V.copy(AIR.dir.value).multiplyScalar(1000).add(cam.position).project(cam);
  const ahead = cam.getWorldDirection(new T.Vector3()).dot(AIR.dir.value),
    shown = Math.max(0, Math.min(1, (ahead - 0.35) * 2.4)) * Math.min(1, AIR.sun.value / 2.5);
  rays.uniforms.sunAt.value.set(V.x / 2 + 0.5, V.y / 2 + 0.5, shown);
  rays.uniforms.from.value = steps[0].texture;
  const auto = R.autoClear;
  draw(rays, beam);
  R.autoClear = false;
  for (let i = steps.length - 1; i; i--) {
    up.uniforms.from.value = steps[i].texture;
    texel(steps[i])(up);
    up.uniforms.much.value = 0.72;
    draw(up, steps[i - 1]);
  }
  R.autoClear = auto;
  f.from.value = world.texture;
  f.shade.value = clean.texture;
  f.spill.value = steps[0].texture;
  f.beam.value = beam.texture;
  f.sunCol.value.copy(AIR.sunCol.value).multiplyScalar(0.55);
  f.t.value = (performance.now() / 7) % 100;
  texel(world)(finish);
  draw(finish, null);
  R.info.autoReset = info;
  wet(R, world.texture);
}
