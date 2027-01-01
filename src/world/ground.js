// The ground: hills, cliffs and beaches, on the coast and round the home port. A sheet of points follows a height function,
// and the paint works out for itself what is grass, bare rock, sand or forest floor from the slope and the height.
// The pictures come from tools/blender/land.py: land.webp holds four kinds of ground one above the other (land-big.webp is
// the same, sharper, for computers), worn.webp is how rain wears a hill into gullies. Without them the land is plain.
import * as T from 'three';
import { noise } from './sea.js';
import { loader } from './models.js';
import { look } from '../quality.js';

const KINDS = 4, // turf, mossy crag, bare stone, gravel
  one = (c, kind) => Object.assign(new kind(new Uint8Array(c), 1, 1, c.length / 4), { needsUpdate: true }),
  soil = { value: one(Array(KINDS).fill([110, 104, 84, 180]).flat(), T.DataArrayTexture) },
  worn = { value: one([128, 128, 128, 255], T.DataTexture) },
  picture = n => loader.turn().then(() => new T.TextureLoader().loadAsync(new URL(`../../assets/models/${n}.webp`, import.meta.url).href));
worn.value.format = T.RGBAFormat;
export const ready = picture(look.film ? 'land-big' : 'land')
  .then(async ({ image }) => {
    const hills = await picture('worn'); // after, so it isn't in the way of what the title needs
    // Stacked in one picture so they travel as one file. A graphics chip wants them as separate layers, or they bleed at the edges.
    const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }),
      g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(image, 0, 0);
    const t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer), c.width, c.height / KINDS, KINDS);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = hills.wrapS = hills.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = t.needsUpdate = true;
    t.anisotropy = look.film ? 8 : 4;
    soil.value = t;
    worn.value = hills;
    return true;
  })
  .catch(e => (console.warn('The pictures of the ground did not load.', e), false));

/** Paint for land and for boulders. Shapes need a "wood" attribute: 0 to 1 is how thick the forest is, -1 is a loose rock. */
export const earth = new T.MeshLambertMaterial({ color: '#fff' });
if (look.film) earth.defines = { FINE: '' }; // a computer looks at the ground twice, close and from afar, so it never seems to repeat
earth.onBeforeCompile = s => {
  s.uniforms.soil = soil;
  s.uniforms.worn = worn;
  s.uniforms.blotch = { value: noise };
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float wood; varying float vWood; varying vec3 vAt, vUp;')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
  vec4 at4 = vec4(transformed, 1.); vec3 up3 = objectNormal;
  #ifdef USE_INSTANCING
    at4 = instanceMatrix * at4; up3 = mat3(instanceMatrix) * up3;
  #endif
  vAt = (modelMatrix * at4).xyz; vUp = normalize(mat3(modelMatrix) * up3); vWood = wood;`,
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
uniform sampler2DArray soil; uniform sampler2D worn, blotch; varying float vWood; varying vec3 vAt, vUp; float bump; vec3 upNow;
// One kind of ground, its height in the last number.
vec4 kind(float n, vec2 at) { return texture(soil, vec3(at, n)); }
// The same laid on a slope. Each patch of hill gets the picture square on, from whichever of a few fixed directions it faces
// best, so nothing is stretched however steep it is. Where two meet, the higher stones of each show through.
// Even directions are always looked up first and odd ones second, so one only gives way to another where it doesn't show. Then the chip can tell by
// itself how sharp a picture each dot needs. Being told (textureGrad) takes it several times as long.
vec2 turnAt, tipAt, turnBy, tipBy;
void face(vec3 up) {
  float turn = atan(up.z, up.x) * 1.27324 + 8., tip = acos(clamp(up.y, -1., 1.)) * 2.54648; // eighths of a circle, quarters of upright
  vec2 at = floor(vec2(turn, tip)), k = smoothstep(.37, .63, vec2(turn, tip) - at), odd = mod(at, 2.);
  turnAt = odd.x > .5 ? vec2(at.x + 1., at.x) : vec2(at.x, at.x + 1.); turnBy = odd.x > .5 ? vec2(k.x, 1. - k.x) : vec2(1. - k.x, k.x);
  tipAt = odd.y > .5 ? vec2(at.y + 1., at.y) : vec2(at.y, at.y + 1.); tipBy = odd.y > .5 ? vec2(k.y, 1. - k.y) : vec2(1. - k.y, k.y);
}
vec4 wrap(float n, float size) {
  vec3 p = vAt / size; vec4 c = vec4(0.); float all = 0.;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
    float tip = tipAt[j], turn = tip < .5 ? 0. : mod(turnAt[i], 8.), a = turn * .785398, b = tip * .392699, w = turnBy[i] * tipBy[j];
    vec3 along = vec3(-sin(a), 0., cos(a)), down = vec3(cos(a) * cos(b), -sin(b), sin(a) * cos(b)); vec2 at = vec2(dot(p, along) + turn * .37, dot(p, down) + tip * .61);
    if (w < .002) continue;
    vec4 q = kind(n, at);
    w *= .04 + q.a * q.a * q.a * q.a; c += q * w; all += w;
  }
  return c / all;
}`,
    )
    .replace(
      '#include <color_fragment>',
      `{
  vec3 p = vAt, u = normalize(vUp); float far = length(cameraPosition - p), loose = step(vWood, -.5), close = smoothstep(260., 40., far);
  float big = texture2D(blotch, p.xz / 640.).b, mid = texture2D(blotch, p.zx / 137.).b;
  // Gullies: they lean the surface and steer what grows where, but the shape the flights are judged by stays as it is.
  float slope = 1. - u.y, hill = (1. - loose) * smoothstep(.004, .07, slope) * smoothstep(3., 16., p.y);
  vec3 w1 = texture2D(worn, p.xz / 820.).rgb; vec2 lean = (w1.rg - .5) * 1.7; float gully = w1.b;
  #ifdef FINE
  vec3 w2 = texture2D(worn, p.zx / 270. + .3).rgb; lean += (w2.gr - .5) * .8; gully = mix(gully, w2.b, .35);
  #endif
  u = normalize(u - vec3(lean.x, 0., lean.y) * hill); upNow = u;
  float steep = mix(slope, 1. - u.y, .45);
  // Each kind is only looked up where some of it could show. None of the numbers below can bring it back anywhere else.
  float ledge = steep + (big - .5) * .07 + smoothstep(80., 190., p.y) * .04;
  vec4 crag = vec4(0., 0., 0., .7), stone = crag, turf = crag, grit = crag;
  if (loose < .5 && ledge < .19) turf = mix(kind(0., p.zx / 61.), kind(0., p.xz / 11.), .25 + .6 * close);
  if (loose < .5 && p.y < 7.2) grit = kind(3., p.zx / 7.);
  // Rock is the dearest to paint, so flat ground, which shows none, goes without.
  bool rock = loose > .5 || ledge > .02;
  if (rock) { face(normalize(vUp)); if (loose < .5) crag = wrap(1., 58.); }
  #ifdef FINE
  if (rock) crag = mix(crag, wrap(1., 173.), .15 + .5 * smoothstep(300., 1500., far));
  grit = mix(kind(3., p.xz / 23.), grit, .2 + .7 * close);
  #endif
  // dry on the ridges and the south, green where the water runs
  float dry = smoothstep(.25, .8, big * .5 + mid * .25 + (1. - gully) * .45);
  vec3 grass = turf.rgb * mix(vec3(.92, 1.08, .74), vec3(1.72, 1.50, 1.06), dry);
  grass = mix(grass, turf.rgb * vec3(1.45, 1.18, .9), smoothstep(60., 140., p.y + (big - .5) * 60.) * .7);
  grass = mix(grass, turf.rgb * vec3(.52, .56, .36), smoothstep(.12, .7, vWood + (turf.a - .7) * .8));
  ledge += (crag.a - .7) * .16; float isCrag = smoothstep(.07, .14, ledge), isStone = max(loose, smoothstep(.27, .42, ledge + (mid - .5) * .12));
  if (isStone > 0.) stone = wrap(2., mix(21., 3.4, loose));
  vec3 cliff = crag.rgb * mix(vec3(1.05, 1.12, 1.02), vec3(1.45, 1.36, 1.24), dry); cliff = mix(cliff, stone.rgb * (.55 + crag.a * .7) * 1.35, isStone * .75);
  cliff = mix(cliff, stone.rgb * mix(1.5, 1., mid), loose);
  float near = 0., grain = 0.;
  #ifdef FINE
  // Right up close, the grain of the rock.
  near = smoothstep(150., 30., far) * (1. - loose);
  if (near > 0. && isCrag > 0.) { vec4 fine = wrap(2., 4.7); grain = fine.a - .7; cliff *= mix(1., .45 + dot(fine.rgb, vec3(1.1)) + grain * .5, near * .8); }
  #endif
  float beach = smoothstep(5.2, 3., p.y + (mid - .5) * 2.6 + (grit.a - .7) * 2.) * (1. - loose) * (1. - isStone * .7);
  vec3 c = mix(grass, cliff, max(isCrag, loose)); c = mix(c, grit.rgb * vec3(1.18, 1.12, 1.), beach);
  c *= mix(1., mix(.62, 1.1, smoothstep(.95, .3, gully)), hill); // little light reaches the bottom of a gully
  c *= mix(.42, 1., smoothstep(-.2, 1.9, p.y + (mid - .5) * .9)); // and where the sea wets it, it is dark
  diffuseColor.rgb = c;
  bump = mix(mix(turf.a * .5, mix(crag.a * 4.5, stone.a * 2.2, isStone * .6) + grain * near * .5, isCrag), grit.a * .45, beach); bump = mix(bump, stone.a * .5, loose) * smoothstep(1100., 250., far);
}`,
    )
    // Dents: lean the surface by how fast the height changes from one dot of the screen to the next.
    .replace(
      '#include <normal_fragment_maps>',
      `{ normal = normalize((viewMatrix * vec4(upNow, 0.)).xyz);
  vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), x = cross(b, normal), y = cross(normal, a); float d = dot(a, x);
  vec3 lean = sign(d) * (dFdx(bump) * x + dFdy(bump) * y); lean /= abs(d) + length(lean) * .55 + 1e-9; normal = normalize(normal - lean); } // a steep step only leans so far, or its edge breaks up into dots`,
    );
};

/**
 * A sheet of ground. xs and zs: where its rows and columns stand, in metres. high(x, z): its height. wood(x, z, y): how thick the forest is.
 * Nothing is made where the ground is deep under water.
 */
export function sheet(xs, zs, high, wood = () => 0) {
  const X = xs.length,
    Z = zs.length,
    at = new Float32Array(X * Z * 3),
    up = new Float32Array(X * Z * 3),
    trees = new Float32Array(X * Z),
    tri = [],
    e = 5;
  for (let i = 0, k = 0; i < X; i++)
    for (let j = 0; j < Z; j++, k++) {
      const x = xs[i],
        z = zs[j],
        y = high(x, z);
      at.set([x, y, z], k * 3);
      if (y < -7) {
        up[k * 3 + 1] = 1;
        continue;
      }
      const a = high(x - e, z) - high(x + e, z),
        b = high(x, z - e) - high(x, z + e),
        n = Math.hypot(a, 2 * e, b);
      up.set([a / n, (2 * e) / n, b / n], k * 3);
      trees[k] = wood(x, z, y);
    }
  const y = k => at[k * 3 + 1];
  for (let i = 0; i < X - 1; i++)
    for (let j = 0; j < Z - 1; j++) {
      const a = i * Z + j,
        b = a + 1,
        c = a + Z,
        d = c + 1;
      if (Math.max(y(a), y(b), y(c), y(d)) < -3) continue;
      // cut each square along its flatter diagonal, so ridges stay sharp
      Math.abs(y(a) - y(d)) < Math.abs(y(b) - y(c)) ? tri.push(a, b, d, a, d, c) : tri.push(a, b, c, b, d, c);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(at, 3));
  g.setAttribute('normal', new T.BufferAttribute(up, 3));
  g.setAttribute('wood', new T.BufferAttribute(trees, 1));
  g.setIndex(tri);
  const m = new T.Mesh(g, earth);
  m.receiveShadow = true;
  m.renderOrder = -3; // before the worn ground painted on it
  return m;
}

/** Places for rows of points from a to b: step metres apart near the middle, further apart towards the ends. */
export function rows(a, b, middle, step, even = 200, most = 60) {
  const go = end => {
    const out = [],
      way = Math.sign(end - middle);
    let v = middle,
      d = step;
    while ((end - v) * way > d * 1.4) {
      if (Math.abs(v - middle) > even) d = Math.min(most, d * 1.09);
      v += way * d;
      out.push(v);
    }
    return [...out, end];
  };
  return [...go(a).reverse(), middle, ...go(b)];
}
