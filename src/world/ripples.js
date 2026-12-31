// The small waves on top of the big ones: about 50 of them, from 12 metres down to half a metre, added up afresh each frame
// into one little repeating picture. They all move at their own proper speed, so the water never looks like a sliding
// sheet. The sea lays the picture over itself twice, at two sizes and two angles, which hides that it repeats.
import * as T from 'three';

const SIZE = 256,
  COUNT = 48;
/** How many metres the picture covers, and the steepest slope it can hold. */
export const ACROSS = 37,
  STEEP = 0.75;
const list = [];
{
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    used = new Set();
  let sum = 0;
  while (list.length < COUNT) {
    const n = 3 * Math.pow(17, list.length / COUNT) * (0.9 + rnd() * 0.2),
      a = 3.62 + (rnd() - 0.5) * (2.6 + (3 * list.length) / COUNT), // the long ones down the wind, the short ones every which way
      x = Math.round(Math.cos(a) * n),
      y = Math.round(Math.sin(a) * n),
      high = Math.pow(n, -0.12) * (0.6 + rnd() * 0.8); // how steep it is
    if (used.has(x + ':' + y) || (!x && !y)) continue;
    used.add(x + ':' + y);
    list.push([x, y, Math.sqrt((9.8 * 2 * Math.PI * Math.hypot(x, y)) / ACROSS), high, rnd() * 6.28]);
    sum += (high * high) / 2;
  }
  for (const w of list) w[3] *= 0.215 / Math.sqrt(sum); // as steep, all together, as a fresh wind makes it
}
const f = n => n.toFixed(4),
  target = new T.WebGLRenderTarget(SIZE, SIZE, {
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy: 2,
    depthBuffer: false,
  }),
  time = { value: 0 },
  paint = new T.ShaderMaterial({
    uniforms: { time },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 at; void main(){ at = uv * 6.2831853; gl_Position = vec4(position.xy, 0., 1.); }',
    // Red and green: the slope. Blue: the slope squared, which tells how rough the water is once the ripples are too far to see.
    fragmentShader: `varying vec2 at; uniform float time;
void main(){
  vec2 s = vec2(0.); float a;
${list.map(([x, y, w, high, p]) => `  a = dot(at, vec2(${x}., ${y}.)) - ${f(w)} * time + ${f(p)}; s += ${f(high)} * cos(a) * exp(.55 * sin(a) - .08) * vec2(${f(x / Math.hypot(x, y))}, ${f(y / Math.hypot(x, y))});`).join('\n')}
  s = clamp(s / ${f(STEEP)}, -1., 1.); gl_FragColor = vec4(s * .5 + .5, dot(s, s) * .5, 1.);
}`,
  }),
  quad = new T.Mesh(new T.PlaneGeometry(2, 2), paint),
  eye = new T.Camera();
quad.frustumCulled = false;
export const ripples = target.texture;
let drawn = -1;
/** Work the ripples out for this moment. Call it before drawing the world, not in the middle. */
export function stir(renderer, clock) {
  if (clock === drawn) return;
  drawn = clock;
  time.value = clock % 3600;
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(quad, eye);
  renderer.setRenderTarget(was);
}
