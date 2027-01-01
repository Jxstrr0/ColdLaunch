// The camera and its shots. Each shot places the camera for one frame.
import * as T from 'three';
import { floorAt, spot } from './sim/land.js';
import { from, ship, kit, heightAt, scene, onModel, prepare } from './world/index.js';
import { loader } from './world/models.js';
import { $, calm, frame } from './ui.js';
import { onLook } from './quality.js';
import { searching } from './sim/guidance.js';
import { set, onSet } from './settings.js';
import { is } from './data/weapons.js';

export const R = new T.WebGLRenderer({
  canvas: frame.canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
R.shadowMap.enabled = true;
R.toneMapping = T.ACESFilmicToneMapping;
onSet(() => (R.toneMappingExposure = 1.05 * set.bright));
export const cam = new T.PerspectiveCamera(60, 1, 0.5, 6000);
const dots = Math.min(devicePixelRatio || 1, 2);
let share = 1;
const size = () => {
  const { w, h } = frame.size();
  R.setPixelRatio(Math.max(0.66, dots * share));
  R.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
};
frame.onsize(size);
/** Take a picture at a size of its own: take() draws it, and the copy comes back on a canvas. wide, high: in dots. */
export function snap(wide, high, take) {
  R.setPixelRatio(1);
  R.setSize(wide, high, false);
  cam.aspect = wide / high;
  take();
  const c = Object.assign(document.createElement('canvas'), { width: wide, height: high });
  c.getContext('2d').drawImage(R.domElement, 0, 0);
  size();
  return c;
}
// A phone that struggles gets a softer picture rather than a jerky one.
onLook(({ soft, dots }) => {
  share = dots;
  size();
  const type = soft ? T.PCFShadowMap : T.BasicShadowMap;
  if (type === R.shadowMap.type) return;
  R.shadowMap.type = type;
  scene.traverse(o => o.material && [o.material].flat().forEach(m => (m.needsUpdate = true)));
});
// Get the paint ready ahead of time, for the window and for the small monitor, which needs its own. Otherwise the picture
// stops for a moment when something is first seen, or when the monitor first comes on.
const film = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }); // the same kind as the monitor's
export function warm(what = scene) {
  prepare(R); // steel is painted one way with a sky to mirror and another without
  R.compile(what, cam, scene);
  R.setRenderTarget(film);
  R.compile(what, cam, scene);
  R.setRenderTarget(null);
}
// A model has arrived. Hand its pictures to the graphics chip one at a time, each unpacked beforehand, so nothing stutters.
// Some models come with pictures of half the size, to be seen sooner, and the full ones follow (tools/blender/split.py). On a phone
// some keep the small ones, because you never see them big enough to tell: every missile, the launch cells, the Western side's shore targets, and
// the boat and the cruiser when they are targets and not the ship you are on.
const phone = Math.min(screen.width, screen.height) < 600,
  rest = () => new Promise(done => setTimeout(done, 30)),
  unpacked = image => image?.decode?.().catch(() => {});
const SMALLER = /(kolun|verstak|zhernov|drover|tollgate|kingbolt|shore|shore_west|silos_red|silos_blue)\.glb/;
onModel(async (model, url, aboard, big) => {
  const maps = new Set();
  model.traverse(o => o.material && Object.values(o.material).forEach(v => v?.isTexture && maps.add(v)));
  const small = !big || (phone && (SMALLER.test(url) || (!aboard && /(boat|cruiser)\.glb/.test(url)))),
    full = new Map(small ? [] : [...maps].filter(t => big[t.name]).map(t => [t, loader.picture(big[t.name], aboard).catch(() => null)]));
  await rest(); // whoever asked for it has it now, and has set it up
  warm(model);
  for (const t of maps) await unpacked(t.image), R.initTexture(t), await rest();
  for (const [t, coming] of full) {
    const image = await coming;
    if (!image) continue; // the small one will do
    t.dispose(); // its place on the chip has the old size
    t.image = image;
    t.needsUpdate = true;
    R.initTexture(t);
    await rest();
  }
});

// Shaking: quake is a bang nearby, shake is the missile being thrown about.
export const feel = { quake: 0, shake: 0 };
const V = new T.Vector3(),
  aim = new T.Vector3(),
  look = new T.Vector3();
export const jog = k => (Math.random() - 0.5) * k * set.shake;
export const mix = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const lens = (fov, c = cam) => {
  c.fov = fov;
  c.updateProjectionMatrix();
  c.up.set(0, 1, 0);
};

// Round the ship, looking at it from angle a (0 is dead ahead of the bow). Further off in a tall narrow window, so the
// ends of the ship stay in it.
export function aroundShip(a, dist, high) {
  const back = Math.max(1, 1.2 / cam.aspect),
    big = (kit.long || 72) / 72, // step back for a bigger ship
    r = dist * back * big;
  from(Math.cos(a) * r, high * back * Math.sqrt(big), Math.sin(a) * r, cam.position);
  cam.position.y += jog(feel.quake);
  lens(58);
  cam.lookAt(from(3, 9 * Math.sqrt(big), 0, V));
}
// Move what the camera looks at away from the middle of the window, as a share of its width and height, to leave room for
// words: shift(0, -0.2) puts it higher up. Ask every frame, and shift() when you are done.
export function shift(x = 0, y = 0) {
  const { w, h } = frame.size();
  x || y ? cam.setViewOffset(w, h, -x * w, -y * h, w, h) : cam.clearViewOffset();
}
// The launch, seen from off the bow, from the seaward side so the coast is behind the ship.
// c: this camera, or the one behind the small monitor. shots: what is being thrown out (thrown() in show.js). The first of a
// salvo is seen from just above its hatch, looking down as the lid swings open. As the missile comes out the camera swoops back
// to its place off the bow, and leans after it as it goes, with the ship always in the picture.
export function offTheBow(t, c = cam, shots = []) {
  const { ahead = 0, up = 0 } = kit.view || {},
    side = Math.sin(-ship.rotation.y) >= 0 ? 1 : -1,
    first = shots.find(s => s.over),
    over = first?.over || 0,
    p = from(74 + ahead, 7 + up + Math.sin(t * 1.3) * 0.5, side * (34 + up), c.position);
  p.y = Math.max(p.y, heightAt(p.x, p.z) + 2.5);
  from(12 + ahead, 15 + up + Math.min(4, t * 2), 0, V);
  if (first) {
    const { hatch } = first;
    from(11, 0, side * (first.tube ? 6 : 3), look).sub(from(0, 0, 0, aim)).add(hatch);
    look.y = hatch.y + (first.tube ? 3.5 : 8);
    p.lerp(look, over);
    V.lerp(hatch, over);
  }
  p.x += jog(feel.quake);
  p.y += jog(feel.quake);
  lens(T.MathUtils.lerp((c.aspect > 1.4 ? 44 : 49) - 15 * Math.max(0, ...shots.map(s => s.near)), 50, over), c);
  V.multiplyScalar(0.8);
  let sum = 0.8;
  for (const { p, w } of shots) (V.addScaledVector(p, w), (sum += w));
  c.lookAt(V.divideScalar(sum));
}
// For the monitor: well behind a missile and a little to one side, so the target is in the picture too.
export function follow(f, c, dt) {
  if (f.end) {
    // draw back from it, so the whole of the bang is in the picture
    c.translateZ(24 * dt);
    c.position.y = Math.max(c.position.y, floorAt(f.m, c.position.x, c.position.z) + 6);
    return;
  }
  const [x, y, z] = searching(f) ? [f.plan.dest.x, 12, f.plan.dest.z] : spot(f.m),
    a = Math.atan2(z - f.z, x - f.x) + 0.2;
  c.position.set(f.x - Math.cos(a) * 52, f.y + 15, f.z - Math.sin(a) * 52);
  c.position.y = Math.max(c.position.y, floorAt(f.m, c.position.x, c.position.z) + 4);
  lens(38, c);
  c.lookAt(f.x + (x - f.x) * 0.4, f.y + (y - f.y) * 0.4, f.z + (z - f.z) * 0.4);
}
// Start the chase right behind a missile.
export function behind(f) {
  cam.position.set(f.x - Math.cos(f.yaw) * 20, f.y + 6, f.z - Math.sin(f.yaw) * 20);
  look.set(f.x + Math.cos(f.yaw) * 20, f.y, f.z + Math.sin(f.yaw) * 20);
}
export function chase(f, roll, dt) {
  const c = Math.cos(f.pitch * 0.8),
    hx = Math.cos(f.yaw),
    hz = Math.sin(f.yaw),
    D = 19 + Math.max(0, f.v - 95) * 0.07;
  V.set(f.x - hx * c * D, f.y - Math.sin(f.pitch * 0.8) * D + 4.6, f.z - hz * c * D);
  V.y = Math.max(V.y, floorAt(f.m, V.x, V.z) + 2.2);
  const p = cam.position;
  p.set(mix(p.x, V.x, 14, dt), mix(p.y, V.y, 9, dt), mix(p.z, V.z, 9, dt));
  if (p.distanceTo(V) > 40) p.copy(V);
  aim.set(f.x + hx * c * 46, f.y + Math.sin(f.pitch) * 46 + 1, f.z + hz * c * 46);
  look.set(mix(look.x, aim.x, 16, dt), mix(look.y, aim.y, 12, dt), mix(look.z, aim.z, 12, dt));
  cam.up.set(0, 1, 0);
  cam.lookAt(look);
  const low = Math.max(0, 1 - (f.y - floorAt(f.m, f.x, f.z)) / 40),
    sh = (low * 0.1 + feel.shake * 0.5) * Math.min(1, f.v / 90);
  p.x += jog(sh);
  p.y += jog(sh);
  if (set.tilt) cam.rotateZ(-roll * 0.16);
  cam.fov = mix(cam.fov, 62 + Math.min(24, Math.max(0, f.v - 60) * 0.2), 4, dt);
  cam.updateProjectionMatrix();
}
// Through the missile's own camera.
export function nose(f, roll) {
  const c = Math.cos(f.pitch),
    hx = c * Math.cos(f.yaw),
    hy = Math.sin(f.pitch),
    hz = c * Math.sin(f.yaw),
    j = is('eye', f.b.eye) === 'old' ? 0.5 : 0.12;
  cam.position.set(f.x + hx * 6, f.y + hy * 6, f.z + hz * 6);
  lens(58);
  cam.lookAt(f.x + hx * 80 + jog(j), f.y + hy * 80 + jog(j), f.z + hz * 80);
  if (set.tilt) cam.rotateZ(-roll * 0.5);
  look.set(f.x + hx * 46, f.y + hy * 46, f.z + hz * 46);
}
// Circle the place a missile ended. drop lowers the aim so a card fits underneath.
export const onTarget = f => /hit|light|flat|hurt|fooled/.test(f.end);
export function circle(f, t, drop) {
  const [x, y, z] = onTarget(f) ? spot(f.m) : [f.x, f.y, f.z],
    a = (calm ? 0 : t * 0.12) + 2.5,
    [tx, , tz] = spot(f.m),
    // A miss next to the target is seen from as far off as a hit, or the camera ends up inside a tower.
    far = onTarget(f) || Math.hypot(x - tx, z - tz) < 130,
    D = far ? Math.max(105, (f.m.hull?.long || 0) * 0.9) : 60; // a ship is longer than a battery
  V.set(x + Math.cos(a) * D, y + (far ? 40 : 14), z + Math.sin(a) * D);
  V.y = Math.max(V.y, floorAt(f.m, V.x, V.z) + 5);
  cam.position.copy(V);
  cam.position.x += jog(feel.quake * 2);
  cam.position.y += jog(feel.quake * 2);
  lens(55);
  cam.lookAt(x, y + drop, z);
}
export function settle(dt) {
  feel.quake = Math.max(0, feel.quake - dt);
  feel.shake = Math.max(0, feel.shake - dt * 1.4);
}
