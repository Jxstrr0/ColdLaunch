// Light you can see: engine glare, flashes, sparks and tracer. Each is a soft bright line from one point to another, or a
// round glare when both ends are the same. It never gets thinner than a set number of pixels, so it still shows far away.
import * as T from 'three';
import { scene } from './kit.js';

const MAX = 420,
  SIZE = 12,
  data = new Float32Array(MAX * SIZE),
  buf = new T.InstancedInterleavedBuffer(data, SIZE).setUsage(T.DynamicDrawUsage);
let n = 0,
  shown = 0;
const material = new T.ShaderMaterial({
  uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), px: { value: 0.002 } },
  fog: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  vertexShader: `
attribute vec4 a, b, col; uniform float px; varying vec2 v; varying vec3 vC; varying float vLong, vCore;
#include <fog_pars_vertex>
void main(){
  // a: one end, half width. b: other end, thinnest it may look in pixels. col: colour times strength, how small its white heart is.
  vec3 A = (viewMatrix * vec4(a.xyz, 1.)).xyz, B = (viewMatrix * vec4(b.xyz, 1.)).xyz;
  A.z = min(A.z, -.6); B.z = min(B.z, -.6);
  vec2 d = B.xy / -B.z - A.xy / -A.z; float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.);
  vec3 E = position.x < 0. ? A : B; float w = max(a.w, b.w * px * -E.z);
  vLong = length(B - A) / w; vC = col.rgb * min(1., pow(a.w / w, .6)); vCore = col.a;
  v = vec2(position.x < 0. ? -1. : vLong + 1., position.y);
  vec4 mvPosition = vec4(E, 1.); mvPosition.xy += (d * position.x + vec2(-d.y, d.x) * position.y) * w;
  gl_Position = projectionMatrix * mvPosition;
  float far = length(E); vec4 g = projectionMatrix * vec4(E * (1. - min(.6, w / far)), 1.); gl_Position.z = g.z / g.w * gl_Position.w;
  #include <fog_vertex>
}`,
  fragmentShader: `
varying vec2 v; varying vec3 vC; varying float vLong, vCore;
#include <common>
#include <fog_pars_fragment>
void main(){
  float d = length(vec2(v.x - clamp(v.x, 0., vLong), v.y)), k = max(0., 1. - d); k *= k;
  gl_FragColor = vec4(vC * (k * k * k * .5 + pow(k, vCore * 1.6) * 2.5), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= smoothstep(0., .1, k);
  #ifdef USE_FOG
    gl_FragColor.rgb *= 1. - .6 * smoothstep(fogNear, fogFar, vFogDepth);
  #endif
}`,
});
const quad = new T.InstancedBufferGeometry();
quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
quad.setIndex([0, 1, 2, 0, 2, 3]);
['a', 'b', 'col'].forEach((k, i) => quad.setAttribute(k, new T.InterleavedBufferAttribute(buf, 4, i * 4)));
quad.instanceCount = 0;
const lines = new T.Mesh(quad, material);
lines.frustumCulled = false;
lines.renderOrder = 3;
scene.add(lines);

const tints = new Map();
const tint = c => tints.get(c) || (tints.set(c, new T.Color(c)), tints.get(c));
/** Draw one for this frame. w: half its width. c, power: colour and strength. px: thinnest it may look. core: bigger is a smaller white heart. */
export function line(x, y, z, X, Y, Z, w, c, power = 1, px = 1, core = 8) {
  if (n >= MAX || power <= 0) return;
  const q = tint(c);
  data.set([x, y, z, w, X, Y, Z, px, q.r * power, q.g * power, q.b * power, core], n++ * SIZE);
}
export const spot = (x, y, z, w, c, power = 1, px = 1, core = 10) => line(x, y, z, x, y, z, w, c, power, px, core);

// Sparks and flashes that look after themselves.
const sparks = [];
/** A flash that dies away over life seconds. */
export const flash = (x, y, z, w, life, c = '#ffc070', power = 3) => sparks.push({ x, y, z, w, life, t: 0, c, power, still: true });
/** A spark: a burning speck that falls, slows and leaves a streak. */
export function spark(x, y, z, v, life, w = 0.12, c = '#ff9a3c', power = 2.4) {
  if (sparks.length < 260) sparks.push({ x, y, z, vx: v[0], vy: v[1], vz: v[2], w, life, t: 0, c, power });
}
export const clear = () => void (sparks.length = 0);
export function tick(dt, cam, high) {
  material.uniforms.px.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (high || 800);
  for (let i = sparks.length; i--; ) {
    const s = sparks[i];
    if (s.t > s.life) {
      sparks[i] = sparks[sparks.length - 1];
      sparks.pop();
      continue;
    }
    const k = 1 - s.t / s.life;
    s.t += dt || 0.001;
    if (s.still) {
      spot(s.x, s.y, s.z, s.w * (1.25 - 0.25 * k), s.c, s.power * k * k, 3, 6);
      continue;
    }
    const d = Math.exp(-0.9 * dt);
    s.vx *= d;
    s.vz *= d;
    s.vy = s.vy * d - 15 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    line(s.x, s.y, s.z, s.x - s.vx * 0.045, s.y - s.vy * 0.045, s.z - s.vz * 0.045, s.w, s.c, s.power * k, 1.1, 4);
  }
  quad.instanceCount = shown = n;
  n = 0;
  buf.clearUpdateRanges();
  buf.addUpdateRange(0, shown * SIZE);
  buf.needsUpdate = true;
}
