// Runs the gun range page: one short mission with nothing to do but shoot.
import * as T from 'three';
import * as W from '../src/world/index.js';
import * as A from '../src/audio.js';
import { startRun, stepRun } from '../src/sim/mission.js';
import { leadOn } from '../src/sim/defence.js';
import { SIGHTS } from '../src/data/guns.js';
import { BASIC } from '../src/data/weapons.js';
import first from '../src/missions/first.js';
import { gunView } from '../src/screens/gun.js';
const ask = new URLSearchParams(location.search),
  shot = (kind, delay) => ({ on: 'start', from: kind === 'drone' ? undefined : 'radar', kind, delay }),
  WAVES = { low: [shot('skimmer', 2)], high: [shot('diver', 2)], both: [shot('skimmer', 2), shot('diver', 4)], drone: [shot('drone', 2)] };
const R = new T.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: true });
R.shadowMap.enabled = true;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
const cam = new T.PerspectiveCamera(60, 1, 0.5, 6000),
  size = () => (R.setPixelRatio(Math.min(devicePixelRatio, 2)), R.setSize(innerWidth, innerHeight, false), (cam.aspect = innerWidth / innerHeight), cam.updateProjectionMatrix());
addEventListener('resize', size);
size();
const gun = gunView(document.body);
let run, built;
function again() {
  const inGun = !run || gun.active;
  gun.close();
  run = startRun({ ...first, route: first.route.slice(1), targets: first.targets.map(t => ({ ...t, shells: 0 })), threats: WAVES[ask.get('wave') || 'both'] }, Array(6).fill(BASIC));
  run.gun.sight = SIGHTS[ask.get('sight') || 'ring'];
  if (!built) W.build(run.sites), (built = run.sites);
  if (inGun) gun.open(run);
}
again();
const v = document.querySelector('#v');
v.onclick = () => (gun.active ? gun.close() : gun.open(run), (v.textContent = gun.active ? 'Outside view' : 'Gun view'));
addEventListener('pointerdown', A.wake);
let quiet = 0;
function frame(dt, draw = true) {
  if (gun.active) gun.frame(dt, run, cam);
  else {
    if (cam.fov !== 60) (cam.fov = 60), cam.updateProjectionMatrix();
    const a = run.ship.heading + 2.5;
    cam.position.set(run.ship.x + 75 * Math.cos(a), 24, run.ship.z + 75 * Math.sin(a));
    cam.lookAt(run.ship.x, 8, run.ship.z);
  }
  const n = run.gun.fired;
  stepRun(run, dt);
  if (run.gun.fired > n) A.cannon();
  for (const e of run.ev) {
    W.gunEvent(e);
    gun.on(e);
    if (e.on === 'incoming') A.alarm();
    if (e.on === 'gun-hit') A.tink();
    if (e.on === 'stopped' || e.on === 'drone-down') A.boom(0.6);
    if (e.on === 'struck') A.boom(1);
  }
  run.ev.length = 0;
  W.shine(run.ship.x, 0, run.ship.z);
  W.tick(dt, run.ship, [], cam, run);
  if (draw) R.render(W.scene, cam);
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
