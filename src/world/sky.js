// Sky, haze and light.
import * as T from 'three';
import { scene } from './kit.js';
const fogC = '#d9cdb4';
scene.fog = new T.Fog(fogC, 500, 3300);
const dome = new T.Mesh(
  new T.SphereGeometry(4200, 24, 14),
  new T.ShaderMaterial({
    side: 1,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.85,.80,.70),vec3(.36,.56,.62),pow(h,.45));float s=max(dot(p,normalize(vec3(.5,.28,-.72))),0.);c+=vec3(1.,.72,.38)*(pow(s,9.)*.28+pow(s,900.)*2.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
  }),
);
dome.frustumCulled = false;
scene.add(dome);
scene.add(new T.HemisphereLight('#dfeef0', '#6b6a4c', 1.7));
const sun = new T.DirectionalLight('#ffdca8', 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 });
sun.shadow.bias = -0.002;
scene.add(sun, sun.target);
// Keep the sun's shadow box around whatever we are watching.
export function shine(x, y, z) {
  sun.target.position.set(x, y, z);
  sun.position.set(x + 100, y + 95, z - 130);
}
export function tick(dt, clock, cam) {
  dome.position.copy(cam.position);
}
