// What a ship's paint does close up, worked out by the graphics chip so it stays sharp however near you get: plates and welds,
// steel that sags between its frames, dirt and rust running down, a wet band above the water, windows that catch the
// sky, and lamplight after dark. The model's own picture still decides the colours.
import * as T from 'three';
import { noise } from './sea.js';
import { now } from './sky.js';
import { patch as scars } from './scars.js';

export const LAMPS = 6; // how many deck lamps can light one ship
const shared = { blot: { value: noise }, uNight: { value: 0 }, uHigh: { value: now.zenith }, uLow: { value: now.horizon } };
export const tick = () => (shared.uNight.value = now.lamps);

const HEAD = `
varying vec3 vAt, vFace;
uniform sampler2D blot;
uniform float uNight, uRust, uPlates;
uniform vec3 uHigh, uLow;
uniform vec4 uPane, uLamp[${LAMPS}];
uniform mat3 normalMatrix;
float shipHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// A thin line at every whole number. It fades out, instead of flickering, once it is narrower than a dot on the screen.
float shipLine(float v, float gap, float wide) { float d = abs(fract(v / gap + .5) - .5) * gap, a = fwidth(v); return (1. - smoothstep(wide, wide + a, d)) * min(1., wide * 1.6 / a); }
vec3 shipGlow = vec3(0.), shipLean = vec3(0.);
float shipShine = 1., shipWet = 0.;`,
  PAINT = `
bool strip = vMapUv.y > uPane.z && vMapUv.y < uPane.w, pane = strip && vMapUv.x < uPane.y && vMapUv.x > uPane.x;
vec3 face = normalize(vFace), size = abs(face);
bool wall = size.y < .62;
if (pane) shipShine = 0.;
else if (!strip) {
  vec2 q = wall ? vec2(size.z > size.x ? vAt.x : vAt.z, vAt.y) : vAt.xz; // along and up a wall, or along and across a deck
  float big = texture2D(blot, q * .031 + face.zx * .3).b, mid = texture2D(blot, q * .17).b, fine = texture2D(blot, q * .9).b;
  diffuseColor.rgb *= 1. + (mid - .5) * .16 + (fine - .5) * .14;
  float brown = 0.;
  if (wall) {
    float run = texture2D(blot, vec2(q.x * .23, q.y * .012 + big * .1)).b * .6 + texture2D(blot, vec2(q.x * .71 + .3, q.y * .024)).b * .4;
    brown = smoothstep(.6, .8, run) * smoothstep(.35, .65, big) * uRust;
    diffuseColor.rgb *= 1. - (.1 + .2 * uRust) * smoothstep(.48, .72, run); // plain dirt
  }
  if (uPlates > 0.) {
    vec2 plate = wall ? vec2(5.4, 1.9) : vec2(6.2, 2.1);
    float row = floor(q.y / plate.y), along = q.x + mod(row, 2.) * plate.x * .5;
    float weld = max(shipLine(along, plate.x, .022), shipLine(q.y, plate.y, .022));
    diffuseColor.rgb *= 1. + (shipHash(vec2(floor(along / plate.x + .5), row)) - .5) * .13 * uPlates;
    diffuseColor.rgb *= 1. - weld * .38 * uPlates;
    brown = max(brown, weld * smoothstep(.55, .75, mid) * uRust * .8);
    if (wall) { // the hollows between frames
      vec2 a = vec2(q.x / 1.35, q.y / .95) * 3.1416;
      vec2 g = vec2(cos(a.x) * sign(sin(a.x)) * abs(sin(a.y)), cos(a.y) * sign(sin(a.y)) * abs(sin(a.x))) * (.35 + mid) * .085 * uPlates;
      g *= 1. - smoothstep(.1, .5, max(fwidth(q.x), fwidth(q.y)));
      shipLean = size.z > size.x ? vec3(g, 0.) : vec3(0., g.y, g.x);
    }
  }
  float scab = smoothstep(.66, .74, mid * .45 + fine * .3 + big * .35) * uRust;
  brown = min(1., max(brown, scab));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.12, .04, .018), vec3(.3, .115, .04), fine), brown * .75);
  shipWet = HULL_WET * smoothstep(3.4 + (mid - .5) * 3., .9, vAt.y) * step(-20., vAt.y);
  diffuseColor.rgb *= 1. - .3 * shipWet;
  shipShine = 1. + brown * .3 - (mid - .5) * .3;
}`,
  ROUGH = `
if (pane) roughnessFactor = .12;
roughnessFactor = clamp(mix(roughnessFactor * max(.5, shipShine), .3, shipWet * .8), .08, 1.);`,
  LEAN = `
if (!strip) normal = normalize(normal - normalMatrix * shipLean);`,
  LIGHT = `
if (pane) { // glass: the sky by day, a dim lit room by night
  vec3 up = normalize((vec4(reflect(-normalize(vViewPosition), normal), 0.) * viewMatrix).xyz);
  float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.);
  shipGlow += mix(uLow, uHigh, sqrt(max(0., up.y))) * (.05 + .55 * rim);
  float room = shipHash(floor(vAt.xz * .55) + floor(vAt.y * .4));
  shipGlow += uNight * step(.3, room) * mix(vec3(.75, .36, .1), vec3(.55, .5, .32), fract(room * 7.)) * (vAt.y > 9. ? .5 : 1.1);
}
if (uNight > .02) for (int i = 0; i < ${LAMPS}; i++) { // pools of light under the deck lamps
  if (uLamp[i].w <= 0.) break;
  vec3 d = uLamp[i].xyz - vAt; float r = length(d);
  shipGlow += diffuseColor.rgb * vec3(1., .72, .4) * uNight * uLamp[i].w * (.25 + .75 * max(0., dot(face, d / r))) / (1. + r * r * .09) * smoothstep(22., 8., r);
}
totalEmissiveRadiance += shipGlow;`;

/** Dress a ship's paint. own: the ship you are aboard, whose paint also shows damage. rust: 0 to 1. plates: 0 where the
 *  model's own picture has them already. pane: the corner of her picture that is window glass. lamps: { x, y, z, power },
 *  from her middle. hull: false for the moving parts of a target, which don't know where on her they sit. more: changes to the
 *  shader after these, for silo.js. */
export function shipPaint(material, { own = false, rust = 0.5, plates = 1, pane = [0, 0, 2, 2], lamps = [], hull = true, more }) {
  const mine = {
    ...shared,
    uRust: { value: rust },
    uPlates: { value: plates },
    uPane: { value: new T.Vector4(...pane) },
    uLamp: { value: Array.from({ length: LAMPS }, (_, i) => (lamps[i] ? new T.Vector4(lamps[i].x, lamps[i].y, lamps[i].z, lamps[i].power) : new T.Vector4())) },
  };
  material.onBeforeCompile = s => {
    if (own) scars(s);
    Object.assign(s.uniforms, mine);
    s.vertexShader =
      'varying vec3 vAt, vFace;\n' +
      s.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvFace = objectNormal;')
        .replace('#include <project_vertex>', `#include <project_vertex>\nvAt = ${own ? `(uShip * modelMatrix * ${more ? 'instanceMatrix * ' : ''}vec4(transformed, 1.)).xyz` : 'transformed'};`);
    const swap = (at, code) => (s.fragmentShader = s.fragmentShader.replace(at, at + code));
    swap('#include <map_fragment>', PAINT.replace('HULL_WET', hull ? '1.' : '0.'));
    swap('#include <roughnessmap_fragment>', ROUGH);
    swap('#include <normal_fragment_maps>', LEAN);
    swap('#include <emissivemap_fragment>', LIGHT);
    s.fragmentShader = HEAD + '\n' + s.fragmentShader;
    more?.(s);
  };
  material.customProgramCacheKey = () => `ship ${own} ${hull} ${!!more}`;
  return material;
}
