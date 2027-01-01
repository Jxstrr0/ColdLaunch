// Water on the glass of the camera: rain that gathers and runs down, and spray when a sea breaks near it. The speed of a
// missile blows it off again. It keeps to the sides, so there is never a drop over what you are aiming at.
// film.js puts it on the picture last. The small monitor has none.
import * as T from 'three';
import { AIR } from './air.js';
import { onLook } from '../quality.js';
import { set } from '../settings.js';

const MOST = 170,
  drops = [], // x, y: across and up the picture, both counted in its heights. r: size. v: how fast it runs down
  eye = new T.Vector3(),
  was = new T.Vector3(),
  R = Math.random;
let wide = 1,
  crowd = 1,
  owed = 0,
  speed = 0,
  fresh = true;
onLook(look => (crowd = look.crowd));

// tall: how much longer than wide. wet: how solid it looks. seed: its own shape.
const shape = new T.InstancedBufferGeometry(),
  at = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(T.DynamicDrawUsage),
  how = new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(T.DynamicDrawUsage);
shape.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
shape.setIndex([0, 1, 2, 0, 2, 3]);
shape.setAttribute('at', at);
shape.setAttribute('how', how);
shape.instanceCount = 0;
const glass = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { horizon: AIR.horizon, zenith: AIR.zenith, sunCol: AIR.sunCol, sun: AIR.sun, water: { value: new T.Color() }, picture: { value: null }, real: { value: 0 }, wide: { value: 1 }, cut: { value: new T.Vector2(1, 1) } },
    vertexShader: `attribute vec4 at; attribute vec3 how; uniform float wide; uniform vec2 cut; varying vec2 p, mid; varying vec3 h;
void main(){ p = position.xy * 1.25; h = how; mid = (vec2(at.x / wide, at.y) - .5) / cut + .5; vec2 q = vec2(at.x, at.y) + p * at.z * vec2(1., how.x); gl_Position = vec4((vec2(q.x / wide, q.y) * 2. - 1.) / cut, 0., 1.); }`,
    // A drop is a tiny fisheye lens: it shows the whole view upside down, with the sky at its foot.
    fragmentShader: `uniform vec3 horizon, zenith, sunCol, water; uniform float sun, real, wide; uniform vec2 cut; uniform sampler2D picture; varying vec2 p, mid; varying vec3 h;
void main(){
  float a = atan(p.y, p.x), edge = 1. + .1 * sin(a * 2. + h.z * 40.) + .06 * sin(a * 3. + h.z * 90.), d = length(p) / edge; if (d > 1.) discard;
  float bend = d * d; vec2 look = -p * (.55 + .6 * bend); vec3 c;
  if (real > .5) c = texture2D(picture, clamp(mid + look * vec2(.34 / wide, .34) / cut, .003, .997)).rgb;
  else c = mix(water, mix(horizon, zenith, clamp(look.y * .9, 0., .8)), smoothstep(-.3, .3, look.y));
  c *= 1. - .62 * smoothstep(.45, 1., d) * smoothstep(-.9, .5, p.y); // dark round the top
  c += (horizon * .22 + sunCol * sun * .05) * smoothstep(.35, .0, length(p - vec2(-.3, .42))) + horizon * .16 * smoothstep(.5, .95, d) * smoothstep(.1, -.9, p.y);
  gl_FragColor = vec4(c, h.y * smoothstep(1., .6, d) * mix(.72, 1., real));
  if (real < .5) gl_FragColor = linearToOutputTexel(gl_FragColor);
}`,
  }),
  room = new T.Scene(),
  flat = new T.Camera(),
  sheet = new T.Mesh(shape, glass);
sheet.frustumCulled = false;
room.add(sheet);
/** Draw only the middle of the picture from now on: what share of its width and height. photo.js cuts its photos out of the window. */
export const crop = (x = 1, y = 1) => glass.uniforms.cut.value.set(x, y);
/** What the sea looks like in a drop. Weather sets it. */
export const tint = (deep, lit) => glass.uniforms.water.value.lerpColors(deep, lit, 0.35);

function add(r, v = 0, near) {
  if (drops.length >= MOST * crowd) return;
  let x, y;
  if (near) ({ x, y } = near);
  else
    do (x = R() * wide), (y = R());
    while (Math.hypot((x / wide - 0.5) * 1.3, y - 0.5) < 0.24 + R() * 0.16);
  drops.push({ x, y, r, v, t: 0, life: near ? 1.5 + R() * 2.5 : 5 + R() * 8, seed: R(), tall: 1, left: 0 });
}
/** Water thrown up at x, z. k: how much, where 1 drenches a camera right beside it. reach: how far it carries, in metres. */
export function spray(x, z, k, reach) {
  const dx = eye.x - x,
    dz = eye.z - z,
    far = Math.hypot(dx, dz);
  if (far > reach || eye.y > 45) return;
  const down = (-0.82 * dx - 0.57 * dz) / (far || 1); // 1 straight down the wind, where most of it goes
  const n = 90 * k * (1 - far / reach) * (0.55 + 0.45 * down) * crowd;
  for (let i = 0; i < n; i++) R() < 0.2 ? add(0.015 + R() * 0.02, 0.03) : add(0.003 + R() ** 2 * 0.012);
}
/** rain: 0 to 1. blow: the wind, 0 to 1.5. high: how far the camera is above the water. splashes: fx.js's rings. */
export function tick(dt, cam, rain, blow, high, splashes) {
  if (dt <= 0) return;
  eye.copy(cam.position);
  wide = glass.uniforms.wide.value = cam.aspect;
  const went = eye.distanceTo(was);
  was.copy(eye);
  // A jump means another camera, with other water on it.
  const cut = fresh || went > 30 + 500 * dt;
  fresh = false;
  if (cut) {
    drops.length = 0;
    speed = 0;
    for (let i = rain * 34 * crowd; i > 0; i--) add(0.003 + R() ** 2 * 0.011);
    for (const d of drops) d.t = R() * 4;
  } else speed += (Math.min(400, went / dt) - speed) * Math.min(1, dt * 4);
  const rush = Math.max(0, Math.min(1, (speed - 25) / 90));
  for (const q of splashes) if (q.t < dt * 1.01) spray(q.x, q.z, 0.35 * q.k, 30 + 28 * q.k);
  const skim = rush * Math.max(0, 1 - high / 10);
  owed += dt * crowd * (rain * (7 + 18 * rush) + skim * 14 + Math.max(0, blow - 1.1) * 14 * Math.max(0, 1 - high / 22));
  for (; owed > 1; owed--) R() < 0.1 * (1 - rush) ? add(0.012 + R() * 0.011) : add(0.003 + R() ** 2 * 0.009);
  for (let i = drops.length; i--; ) {
    const d = drops[i];
    d.t += dt;
    // A heavy one hangs, lets go, and runs down in fits and starts. It leaves beads behind and gets smaller.
    if (d.r > 0.0115) {
      if (R() < dt * (d.v ? 1.6 : 0.5)) d.v = R() < 0.35 ? 0.01 : 0.06 + R() * 9 * d.r;
      const y = d.v * dt;
      d.y -= y;
      d.x += Math.sin(d.y * 60 + d.seed * 9) * y * 0.22;
      if ((d.left += y) > 0.028 + d.seed * 0.03) (d.left = -R() * 0.05), (d.r *= 0.955), add(d.r * (0.22 + R() * 0.25), 0, { x: d.x + (R() - 0.5) * d.r, y: d.y + d.r * 1.5 });
      d.tall += (1 + Math.min(0.9, d.v * 5) - d.tall) * Math.min(1, dt * 6);
      for (const o of drops) if (o !== d && o.r < d.r && o.t > 0.4 && Math.abs(o.x - d.x) < d.r && Math.abs(o.y - d.y) < d.r) (o.life = 0), (d.r = Math.min(0.033, Math.cbrt(d.r ** 3 + o.r ** 3)));
    }
    // At speed the air pushes it outwards and off.
    if (rush) {
      const dx = d.x - wide / 2,
        dy = d.y - 0.5,
        k = rush * dt * (0.5 + d.r * 90);
      d.x += dx * k;
      d.y += dy * k;
      d.life -= dt * rush * 5;
    }
    if (d.t > d.life || d.y < -0.05 || d.y > 1.05 || d.x < -0.05 || d.x > wide + 0.05) drops.splice(i, 1);
  }
}
/** Put it on the picture. picture: the frame so far, for the drops to show upside down. Without one they make do with the
 *  colours of the sky and the sea. */
let ready = false;
export function draw(renderer, picture) {
  if (!ready) (ready = true), renderer.compile(room, flat); // now, and not at the first drop
  const n = set.lens ? drops.length : 0;
  if (!n) return;
  for (let i = 0; i < n; i++) {
    const d = drops[i];
    at.setXYZW(i, d.x, d.y, d.r * Math.min(1, 0.4 + d.t * 8), 0);
    how.setXYZ(i, d.tall, Math.min(1, (d.life - d.t) / 1.2) * 0.9, d.seed);
  }
  at.needsUpdate = how.needsUpdate = true;
  shape.instanceCount = n;
  glass.uniforms.picture.value = picture || null;
  glass.uniforms.real.value = picture ? 1 : 0;
  const { autoClear, info } = renderer,
    reset = info.autoReset;
  renderer.autoClear = info.autoReset = false;
  renderer.render(room, flat);
  renderer.autoClear = autoClear;
  info.autoReset = reset;
}
