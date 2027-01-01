// The air: what colour the sky is in any direction. The sky is painted with it and the sea reflects it, so they always agree.
// The clouds are assets/fx/sky.webp, made by tools/fx/sea.py. Until it has loaded the sky is an even grey.
import * as T from 'three';
import { loader } from './models.js';

const even = new T.DataTexture(new Uint8Array([140, 140, 60, 255]), 1, 1);
even.needsUpdate = true;
/** One of the pictures from tools/fx/sea.py goes into u.value once the ship is in. */
export const fetchInto = (u, name, sharp = 1) =>
  loader
    .turn()
    .then(() => new T.TextureLoader().loadAsync(new URL(`../../assets/fx/${name}.webp`, import.meta.url).href))
    .then(t => {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = sharp;
      u.value = t;
    })
    .catch(e => console.warn(`The ${name} picture did not load.`, e));
export const AIR = {
  zenith: { value: new T.Color() },
  horizon: { value: new T.Color() },
  sunCol: { value: new T.Color() },
  dir: { value: new T.Vector3(0, 1, 0) }, // towards the sun
  cloud: { value: 0 },
  dark: { value: 0 },
  sun: { value: 0 },
  blown: { value: new T.Vector2() }, // how far the clouds have drifted, and how far the camera has gone under them
  scud: { value: 0 }, // torn low cloud, racing along under the rest
  veil: { value: 0 }, // rain hanging under the cloud far off
  heaps: { value: even },
};
export const ready = fetchInto(AIR.heaps, 'sky');
/** The clouds are a flat sheet this many metres up, and TILE is how much of their picture a metre covers. */
export const HIGH = 1400,
  TILE = 0.15 / HIGH;
// sunny(p): how much of the sun gets through the cloud to a spot on the water. It is the same cloud you see overhead, so a
// dark patch on the sea has a cloud above it. 1 is an even day, more is in the sun, less is in the shade. sky.js has it too.
export const SUNNY = `
uniform vec3 dir; uniform float cloud, dark; uniform vec2 blown; uniform sampler2D heaps;
float sunny(vec2 p){
  float lo = max(1.02 - cloud * 1.02, .4), n = textureLod(heaps, (p - cameraPosition.xz) * ${TILE.toFixed(8)} + dir.xz / (dir.y + .13) * .15 + blown, 2.).r;
  return 1. + smoothstep(.1, .5, cloud) * (1. - .5 * dark) * .9 * (.5 - smoothstep(lo - .16, lo + .2, n));
}`;
// air(d): clear sky and haze. skyAt(d, blur): with clouds. Define FINE for the sky itself; the sea makes do with fewer looks.
export const GLSL = `
uniform vec3 zenith, horizon, sunCol, dir; uniform float cloud, dark, sun, scud, veil; uniform vec2 blown; uniform sampler2D heaps;
vec3 air(vec3 d){
  float h = max(d.y, 0.), g = max(dot(d, dir), 0.);
  return mix(horizon, zenith, 1. - exp(-3.1 * h)) + sunCol * sun * (pow(g, 5.) * .055 + pow(g, 24.) * .1) * exp(-1.6 * h);
}
vec3 skyAt(vec3 d, float blur){
  float h = max(d.y, 0.), g = max(dot(d, dir), 0.); vec3 c = air(d);
  // Clouds are a flat sheet overhead, so they bunch up towards the horizon like real ones.
  vec2 q = d.xz / (h + .13) * .15 + blown; vec3 m = texture2D(heaps, q, blur).rgb; float n = m.r, lean = 0.;
#ifdef FINE
  float fine = texture2D(heaps, q * 3.7 + blown * .5).r - .5; n += fine * (.3 + .2 * cloud); n += (texture2D(heaps, q * 11.3 - blown * .5).r - .5) * .1;
  lean = (m.g - texture2D(heaps, q + dir.xz / (dir.y + .35) * .03).g) * 1.3 + fine * (.22 + .3 * dark);
#endif
  float bare = 1.02 - cloud * 1.02, sheet = smoothstep(bare - .16, bare + .2, n), thick = clamp((mix(m.g, n, .55) - bare * .85) / (1.1 - bare * .6), 0., 1.);
  float show = smoothstep(.0, .22, h), rim = sunCol.r * sun * (pow(g, 6.) * .22 + .05);
  vec3 bright = horizon * 1.12 + sunCol * sun * (.035 + pow(g, 6.) * .2 * (1. - thick)), heavy = mix(horizon, zenith, .8) * (1. - dark * .62);
  c = mix(c, bright, smoothstep(.45, 1., m.b) * .5 * show * (1. - .6 * cloud));
#ifdef FINE
  c += sunCol * sun * pow(g, 1500.) * 5. * (1. - sheet);
#endif
  c = mix(c, mix(bright, heavy, clamp(thick * 1.15 - lean + .08, 0., 1.)), sheet * show);
#ifdef FINE
  // Low torn cloud. It is nearer, so it goes by faster.
  if (scud > 0.) {
    vec2 w = d.xz / (h + .1) * .36 + blown * 7.; float a = texture2D(heaps, w * vec2(1., .8)).g, b = texture2D(heaps, w * 3.3 + blown * 3.).r;
    float rag = smoothstep(.56, .98, a * .72 + b * .38) * smoothstep(.03, .2, h);
    c = mix(c, mix(heavy, bright, .18 + .4 * (1. - a) + .5 * pow(g, 8.)) * (1. - .25 * dark), rag * scud * .8);
  }
  // Rain under the cloud, far off: grey curtains that lean with the wind.
  if (veil > 0. && h < .4) {
    float a = atan(d.z, d.x) * .15915, k = textureLod(heaps, vec2(a + h * .1 + blown.x * .3, .31 + blown.y * .2), 4.).g, fall = textureLod(heaps, vec2(a * 9. + h * .9, h * .12 + .7), 2.5).g;
    float hang = smoothstep(.48, .95, k) * (.72 + .4 * fall) * smoothstep(.36, .12, h) * smoothstep(-.02, .07, h);
    c = mix(c, mix(horizon, zenith, .7) * (1. - .3 * dark), min(1., hang * veil * .8));
  }
#endif
  return c;
}`;
