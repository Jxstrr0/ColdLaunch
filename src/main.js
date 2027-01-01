// The heartbeat: move the mission, show it, place the camera, draw.
import * as W from './world/index.js';
import * as S from './sim/flight.js';
import { stepRun } from './sim/mission.js';
import { game, save, screen, go } from './game.js';
import { R, cam, feel, onTarget, settle } from './camera.js';
import { watch } from './quality.js';
import { counted } from './app.js';
import * as speed from './speed.js';
import { shoot } from './film.js';
import { turnNeedles } from './ui/console.js';
import { inp, thumb, dive, extra } from './input.js';
import * as show from './show.js';
import * as radio from './radio.js';
import { stage } from './stage.js';
import * as score from './score.js';
import { frame } from './ui.js';
import { set, onSet } from './settings.js';
import { open } from './story.js';
import { spot } from './sim/land.js';
import { port } from './screens/port.js';
import { debrief } from './screens/debrief.js';
import { lost } from './screens/lost.js';
import { bridge, tv } from './screens/bridge.js';
import { title } from './screens/title.js';
import { leap } from './screens/leap.js';
import './screens/menu.js';
import { turnGauges } from './ui/gauges.js';
import { turnAlarms } from './ui/alarms.js';
import './keys.js';

onSet(() => document.documentElement.classList.toggle('big', set.big));

const STEP = 1 / 60;
let t = 0,
  acc = 0,
  last = 0;
export function tick(dt) {
  score.frame(dt);
  const real = dt,
    { reel } = stage;
  if (game.held) dt *= stage.pace; // the menu is up: the same picture, standing still
  t += dt;
  if (reel) dt = reel.frame(stage.eye ? dt : real); // a replay keeps its own time, unless the camera is out
  settle(reel ? real : dt);
  const run = game.run;
  if (run && !game.paused && !reel) {
    acc += dt * (game.fast ? 5 : 1);
    while (acc > STEP) {
      stepRun(run, STEP, game.f, thumb());
      acc -= STEP;
    }
    show.frame(run, dt);
    radio.tick(dt);
    if (run.damage.lost > 0.8 && screen !== lost)
      go(lost); // whatever you were doing
    else if (run.done && screen === bridge) go(debrief);
  }
  if (!game.held || (dt && !reel)) screen.frame?.(dt);
  const at = reel?.at() || run?.ship || { x: -1500, z: -900, heading: 0.8 };
  // where the sunlight's shadows fall
  const f = game.f,
    end = f?.end && onTarget(f) ? spot(f.m) : f && [f.x, f.y, f.z];
  W.shine(...(reel ? reel.light() : f ? end : [at.x, 0, at.z]));
  W.tick(
    dt * (screen.name === 'after' && !reel ? game.slow || 1 : 1),
    at,
    reel?.flights() || run?.flights || [],
    cam,
    reel?.run() || run,
    R.domElement.height,
  );
  const eye = stage.eye || reel?.camera;
  eye ? eye(dt) : screen.camera?.(dt, t);
  rattle(dt);
  turnAlarms(run, dt);
  turnGauges(W.ship.rotation.x, -W.ship.rotation.y, run?.mission.ship || 'boat');
  if (!GAME.blind) draw();
}
// A bang shakes the desk too, and every needle on it jumps.
let shaken = 0;
function rattle(dt) {
  const k = Math.min(1, feel.quake) * set.shake;
  turnNeedles(dt, (k + Math.min(1, feel.shake) * 0.3 * set.shake) * 420); // a missile being thrown about shakes its own dials too
  if (!k && !shaken) return;
  shaken = k;
  const by = () => ((Math.random() - 0.5) * 5 * k).toFixed(1);
  frame.el.querySelector('#station').style.transform = k ? `translate(${by()}px, ${by()}px)` : '';
}
stage.draw = () => tick(0); // the same picture again, for a camera that wants it at another size
function draw() {
  W.prepare(R);
  for (let i = screen.over || 1; i; i--) shoot(R, W.scene, cam); // the speed test draws it several times over
  if (stage.eye || stage.reel) return; // the monitor is switched off
  tv.draw(R, W.scene, () => (W.around(tv.cam), () => W.around(cam)));
}
// A new size empties the picture, so fill it again before anyone sees.
frame.onsize(() => last && draw());
function loop(n) {
  requestAnimationFrame(loop);
  if (document.hidden) return void (last = n);
  if (set.look === 'save' && !screen.over && n - last < 30) return; // every other picture
  const raw = (n - last) / 1000;
  last = n;
  counted(n);
  watch(raw);
  if (GAME.hold) return;
  const was = performance.now();
  tick(Math.min(0.05, raw || 0.016));
  speed.count(raw * 1000, performance.now() - was, game.held ? '' : screen.place === undefined ? screen.name : screen.place);
}
// For tools/play.mjs, which steps the clock by hand.
const GAME = (window.GAME = {
  frame: tick,
  game,
  save,
  S,
  inp,
  dive,
  extra,
  go,
  screens: { title, port, leap, bridge, debrief, lost },
  hold: false,
  blind: false,
  get view() {
    return screen.name;
  },
});
await W.setShip(open(save.story)?.ship || 'boat'); // or a plain one, if she can't load. The rest arrives while you read
W.ready.then(() => document.documentElement.classList.add('worn')); // chips in the desk's paint: a big picture, so it comes last
W.ready.then(() => import('./reel.js')); // replays and the camera, which nobody needs yet. Fetched now, so they work with no signal
go(title);
const boot = document.querySelector('#boot');
boot.className = 'up'; // it fades
setTimeout(() => boot.remove(), 700);
speed.up();
requestAnimationFrame(n => {
  last = n;
  loop(n);
});
