// The ground: hills, cliffs and beaches, on the coast and round the home port. A sheet of points follows a height function,
// and the paint works out for itself what is grass, bare rock, sand or forest floor from the slope and the height.
// The grain comes from assets/models/land.webp (tools/blender/land.py). Without it the colours are just plainer.
import * as T from 'three';
import { noise } from './sea.js';
import { loader } from './models.js';

const plainGrain = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1),
  // red: grass, green: rock, blue: sand. Shared with the leaves in plants.js
  grain = { value: plainGrain };
plainGrain.needsUpdate = true;
export { grain };
export const ready = loader
  .turn()
  .then(() => new T.TextureLoader().loadAsync(new URL('../../assets/models/land.webp', import.meta.url).href))
  .then(t => {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    grain.value = t;
    return true;
  })
  .catch(e => (console.warn('The grain of the ground did not load.', e), false));

/** Paint for land and for boulders. Shapes need a "wood" attribute: 0 to 1 is how thick the forest is, -1 is a loose rock. */
export const earth = new T.MeshLambertMaterial({ color: '#fff' });
earth.onBeforeCompile = s => {
  s.uniforms.grain = grain;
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
    .replace('#include <common>', '#include <common>\nuniform sampler2D grain, blotch; varying float vWood; varying vec3 vAt, vUp; float bump;')
    .replace(
      '#include <color_fragment>',
      `{
  vec3 p = vAt, u = normalize(vUp); float far = length(cameraPosition - p), loose = step(vWood, -.5), close = smoothstep(420., 60., far);
  float big = texture2D(blotch, p.xz / 640.).b, mid = texture2D(blotch, p.zx / 137.).b;
  vec3 g1 = texture2D(grain, p.xz / 13.).rgb, g2 = texture2D(grain, p.zx / 71.).rgb;
  // Cliffs are painted from the side, so the beds of stone run level. Whichever side faces you most wins.
  vec2 side = abs(u.x) > abs(u.z) ? p.zy : p.xy; float r1 = texture2D(grain, side / vec2(26., 19.)).g, r2 = texture2D(grain, side / vec2(150., 88.)).g, rock = r1 * .36 + r2 * .5 + texture2D(blotch, side / vec2(74., 330.)).b * .5 - .18; // the last is gullies and water stains
  float steep = 1. - u.y, lump = (big - .5) * .5 + (mid - .5) * .4;
  float isRock = smoothstep(.085, .15, steep + lump * .1 + (r2 - .5) * .1 + smoothstep(90., 190., p.y) * .05);
  isRock *= 1. - .8 * smoothstep(.52, .66, mid * .6 + r1 * .4) * smoothstep(.34, .16, steep); // grass on the ledges
  isRock = max(isRock, loose * smoothstep(.75, .3, u.y));
  float isSand = smoothstep(4.6, 2.6, p.y + lump * 3. + (g2.b - .5) * 1.4) * (1. - loose);
  vec3 grass = mix(vec3(.150, .150, .050), vec3(.330, .262, .105), smoothstep(.3, .72, big * .55 + mid * .3 + g2.r * .3));
  grass = mix(grass, vec3(.235, .165, .085), smoothstep(55., 130., p.y + lump * 60.) * .8);
  grass *= .5 + mix(.5, g1.r, close * .8 + .1) * .55 + g2.r * .5;
  vec3 floorCol = vec3(.082, .080, .034) * (.5 + g1.r * .6 + mid * .5);
  grass = mix(grass, floorCol, smoothstep(.15, .75, vWood + (g2.r - .5) * .5) * .85);
  vec3 stone = mix(vec3(.105, .095, .080), vec3(.390, .345, .275), smoothstep(.12, .9, rock)); stone = mix(stone, vec3(.27, .17, .09), smoothstep(.55, .8, mid) * .35);
  vec3 sand = mix(vec3(.300, .245, .155), vec3(.470, .400, .275), g1.b * .55 + g2.b * .45); sand *= mix(1., .42, smoothstep(1.7, .5, p.y + (mid - .5) * .8));
  vec3 c = mix(grass, stone, isRock); c = mix(c, sand, isSand * (1. - isRock * .8));
  c *= mix(1., mix(.5, 1., smoothstep(-.3, 1.6, p.y)), max(isRock, loose)); // rock is dark where the sea wets it
  diffuseColor.rgb = c; bump = mix(mix(g1.r * .2, r1 * .35 + (r2 - .5) * 3., isRock), g1.b * .3, isSand) * smoothstep(900., 200., far);
}`,
    )
    // Dents: lean the surface by how fast the grain changes from one dot of the screen to the next.
    .replace(
      '#include <normal_fragment_maps>',
      `{ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), x = cross(b, normal), y = cross(normal, a); float d = dot(a, x);
  vec3 lean = sign(d) * (dFdx(bump) * x + dFdy(bump) * y); normal = normalize(abs(d) * normal - lean * .7); }`,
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
