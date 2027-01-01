// Runs the gun range page: one short mission with nothing to do but shoot.
import * as T from 'three';
import * as W from '../src/world/index.js';
import { shoot } from '../src/film.js';
import * as A from '../src/audio.js';
import { startRun, stepRun } from '../src/sim/mission.js';
import { leadOn } from '../src/sim/defence.js';
import { SHIPS } from '../src/data/ships.js';
import { BASIC } from '../src/data/weapons.js';
import { range } from './range-mission.js';
import { paint } from '../src/ui/console.js';
import { makeGunStation } from '../src/screens/gun.js';
const ask = new URLSearchParams(location.search),
  shot = (kind, delay) => ({ on: 'start', from: kind === 'drone' ? undefined : 'radar', kind, delay }),
  WAVES = { low: [shot('skimmer', 2)], high: [shot('diver', 2)], fast: [shot('fast', 2)], both: [shot('skimmer', 2), shot('diver', 4)], drone: [shot('drone', 2)], wave: [{ ...shot('fast', 2), count: 4, gap: 2.5 }] },
  // &ship=cruiser goes aboard the cruiser.
  on = ask.get('ship') || 'boat',
  // &fit=sam1,sam2,director tries out what a ship can be fitted with. The launchers here are invisible stand-ins.
  fit = (ask.get('fit') || '').split(',');
if (/sam/.test(fit)) Object.assign(SHIPS.boat, { sams: [{ x: 12, y: 7, face: 0 }, { x: -19, y: 9, face: Math.PI }], longsams: [{ x: -14, y: 8, z: 1.5 }] });
const R = new T.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: true });
R.shadowMap.enabled = true;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
const view = document.querySelector('#view'),
  cam = new T.PerspectiveCamera(60, 1, 0.5, 6000),
  size = () => (R.setPixelRatio(Math.min(devicePixelRatio, 2)), R.setSize(view.clientWidth, view.clientHeight, false), (cam.aspect = view.clientWidth / view.clientHeight), cam.updateProjectionMatrix());
addEventListener('resize', size);
size();
paint();
const gun = makeGunStation(document.querySelector('#station'), { view });
let run,
  built,
  outside = false;
function again() {
  gun.close();
  run = startRun({ ...range(WAVES[ask.get('wave') || 'both']), ship: on }, SHIPS[on].hatches.map(() => BASIC), { fit });
  if (!built) W.build(run.sites), (built = run.sites);
  gun.open(run);
}
W.setShip(on);
again();
const v = document.querySelector('#v');
v.onclick = () => ((outside = !outside), gun.look(outside ? 'outside' : 'gun'), (v.textContent = outside ? 'Sight' : 'Outside'));
addEventListener('pointerdown', A.wake);
let quiet = 0;
function frame(dt, draw = true) {
  if (outside) {
    if (cam.fov !== 60) (cam.fov = 60), cam.updateProjectionMatrix();
    const a = run.ship.heading + 2.5,
      far = 75 * Math.sqrt((W.kit.long || 72) / 72);
    cam.position.set(run.ship.x + far * Math.cos(a), 24, run.ship.z + far * Math.sin(a));
    cam.lookAt(run.ship.x, 8, run.ship.z);
  }
  A.hearFrom(cam);
  A.sail(dt);
  gun.frame(dt, cam);
  const n = run.gun.fired;
  stepRun(run, dt);
  if (run.gun.fired > n) A.cannon();
  for (const e of run.ev) {
    W.gunEvent(e);
    gun.on(e);
    if (e.on === 'incoming') A.alarm();
    if (e.on === 'gun-hit') A.tink(e.q);
    if (e.on === 'stopped' || e.on === 'drone-down') A.crack(0.9, e.q);
    if (e.on === 'struck') A.hit();
    if (e.on === 'cover') A.away(e.c);
  }
  run.ev.length = 0;
  W.shine(run.ship.x, 0, run.ship.z);
  W.tick(dt, run.ship, [], cam, run, R.domElement.height);
  if (draw) W.prepare(R), shoot(R, W.scene, cam);
  if (!run.threats.length && !run.coming.length && (quiet += dt) > 4) (quiet = 0), again();
  return { t: run.t, threats: run.threats.map(q => [q.kind, Math.round(q.d), Math.round(q.y)]), gun: [run.gun.mount, run.gun.rounds, run.gun.hot], hull: run.hull };
}
window.RANGE = { frame, lead: leadOn, get run() { return run; }, gun, cam, R };
let was = 0;
if (!ask.has('hold'))
  requestAnimationFrame(function go(t) {
    const dt = Math.min(0.05, (t - was) / 1000);
    was = t;
    frame(dt);
    requestAnimationFrame(go);
  });
