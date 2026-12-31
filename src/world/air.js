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
  blown: { value: new T.Vector2() }, // how far the clouds have drifted
  heaps: { value: even },
};
export const ready = fetchInto(AIR.heaps, 'sky');
// air(d): clear sky and haze. skyAt(d, blur): with clouds. Define FINE for the sky itself; the sea makes do with fewer looks.
export const GLSL = `
uniform vec3 zenith, horizon, sunCol, dir; uniform float cloud, dark, sun; uniform vec2 blown; uniform sampler2D heaps;
vec3 air(vec3 d){
  float h = max(d.y, 0.), g = max(dot(d, dir), 0.);
  return mix(horizon, zenith, 1. - exp(-3.1 * h)) + sunCol * sun * (pow(g, 5.) * .055 + pow(g, 24.) * .1) * exp(-1.6 * h);
}
vec3 skyAt(vec3 d, float blur){
  float h = max(d.y, 0.), g = max(dot(d, dir), 0.); vec3 c = air(d);
  // Clouds are a flat sheet overhead, so they bunch up towards the horizon like real ones.
  vec2 q = d.xz / (h + .13) * .15 + blown; vec3 m = texture2D(heaps, q, blur).rgb; float n = m.r, lean = 0.;
#ifdef FINE
  float fine = texture2D(heaps, q * 3.7 + blown * 1.3).r - .5; n += fine * (.3 + .2 * cloud); n += (texture2D(heaps, q * 11.3 - blown).r - .5) * .1;
  lean = (m.g - texture2D(heaps, q + dir.xz / (dir.y + .35) * .03).g) * 1.3 + fine * (.22 + .3 * dark);
#endif
  float bare = 1.02 - cloud * 1.02, sheet = smoothstep(bare - .16, bare + .2, n), thick = clamp((mix(m.g, n, .55) - bare * .85) / (1.1 - bare * .6), 0., 1.);
  float show = smoothstep(.0, .22, h), rim = sunCol.r * sun * (pow(g, 6.) * .22 + .05);
  vec3 bright = horizon * 1.12 + sunCol * sun * (.035 + pow(g, 6.) * .2 * (1. - thick)), heavy = mix(horizon, zenith, .8) * (1. - dark * .62);
  c = mix(c, bright, smoothstep(.45, 1., m.b) * .5 * show * (1. - .6 * cloud));
#ifdef FINE
  c += sunCol * sun * pow(g, 1500.) * 5. * (1. - sheet);
#endif
  return mix(c, mix(bright, heavy, clamp(thick * 1.15 - lean + .08, 0., 1.)), sheet * show);
}`;
