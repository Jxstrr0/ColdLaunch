// Burnt paint and torn holes on your own ship, drawn into her paint by the graphics chip. It costs nothing until she is hit.
// Every hit is a spot in the ship's own terms. Which spots, and how hot they still are, is up to damage.js.
import * as T from 'three';
export const MOST = 8;
export const marks = {
  uScar: { value: Array.from({ length: MOST }, () => new T.Vector4()) }, // where, and how big the hole is
  uHeat: { value: new Float32Array(MOST) }, // 1 is glowing, 0 is cold
  uScars: { value: 0 },
  uShip: { value: new T.Matrix4() }, // from the world into the ship's own terms
};
const HEAD = `
varying vec3 vShip;
uniform vec4 uScar[${MOST}];
uniform float uHeat[${MOST}];
uniform int uScars;
float scarHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float scarNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(scarHash(i), scarHash(i + vec3(1,0,0)), f.x), mix(scarHash(i + vec3(0,1,0)), scarHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(scarHash(i + vec3(0,0,1)), scarHash(i + vec3(1,0,1)), f.x), mix(scarHash(i + vec3(0,1,1)), scarHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,
  PAINT = `
vec3 scarGlow = vec3(0.);
if (uScars > 0) {
  float n = scarNoise(vShip * .8 + 90.) * .55 + scarNoise(vShip * 2.9 + 90.) * .45 - .5;
  for (int i = 0; i < ${MOST}; i++) {
    if (i >= uScars) break;
    vec3 d = vShip - uScar[i].xyz;
    d.y *= d.y > 0. ? .5 : 1.3; // soot climbs
    float q = length(d) / uScar[i].w + n * 1.3;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .016, .015) + diffuseColor.rgb * .12, smoothstep(3.6, 1.1, q));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .15, .14), smoothstep(.93, .86, q) * smoothstep(.7, .8, q) * .8); // bare torn metal
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.004), smoothstep(.8, .7, q)); // the hole
    scarGlow += uHeat[i] * (vec3(1.6, .36, .05) * smoothstep(1.15, .75, q) + vec3(1.3, .6, .15) * smoothstep(.8, .2, q)) * (.6 + n);
  }
}`;
export function patch(shader) {
  Object.assign(shader.uniforms, marks);
  shader.vertexShader = 'varying vec3 vShip;\nuniform mat4 uShip;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvShip = (uShip * modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;\n#else\nvShip = (uShip * modelMatrix * vec4(transformed, 1.)).xyz;\n#endif');
  shader.fragmentShader = HEAD + '\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>' + PAINT).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += scarGlow;');
}
