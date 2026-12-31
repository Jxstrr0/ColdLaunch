// The heartbeat: move the mission, show it, place the camera, draw.
import * as W from './world/index.js';
import * as S from './sim/flight.js';
import { stepRun } from './sim/mission.js';
import { game, save, screen, go } from './game.js';
import { R, cam, feel, onTarget, settle } from './camera.js';
import { watch } from './quality.js';
import { turnNeedles } from './ui/console.js';
import { inp, thumb, dive, extra } from './input.js';
import * as show from './show.js';
import * as radio from './radio.js';
import { calm, frame } from './ui.js';
import { open } from './story.js';
import { spot } from './sim/land.js';
import { port } from './screens/port.js';
import { debrief } from './screens/debrief.js';
import { lost } from './screens/lost.js';
import { bridge, tv } from './screens/bridge.js';
import './keys.js';

const STEP = 1 / 60;
let t = 0,
  acc = 0,
  last = 0;
export function tick(dt) {
  t += dt;
  settle(dt);
  const run = game.run;
  if (run && !game.paused) {
    acc += dt * (game.fast ? 5 : 1);
    while (acc > STEP) {
      stepRun(run, STEP, game.f, thumb());
      acc -= STEP;
    }
    show.frame(run, dt);
    radio.tick(dt);
    if (run.damage.lost > 0.8 && screen !== lost) go(lost); // whatever you were doing
    else if (run.done && screen === bridge) go(debrief);
  }
  screen.frame?.(dt);
  const at = run?.ship || { x: -1500, z: -900, heading: 0.8 };
  // where the sunlight's shadows fall
  const f = game.f,
    end = f?.end && onTarget(f) ? spot(f.m) : f && [f.x, f.y, f.z];
  W.shine(...(f ? end : [at.x, 0, at.z]));
  W.tick(dt * (screen.name === 'after' ? game.slow || 1 : 1), at, run?.flights || [], cam, run, R.domElement.height);
  screen.camera?.(dt, t);
  rattle(dt);
  if (!GAME.blind) draw();
}
// A bang shakes the desk too, and every needle on it jumps.
let shaken = 0;
function rattle(dt) {
  const k = calm ? 0 : Math.min(1, feel.quake);
  turnNeedles(dt, k * 420);
  if (!k && !shaken) return;
  shaken = k;
  const by = () => ((Math.random() - 0.5) * 5 * k).toFixed(1);
  frame.el.querySelector('#station').style.transform = k ? `translate(${by()}px, ${by()}px)` : '';
}
function draw() {
  R.render(W.scene, cam);
  if (tv.on) {
    // it may be looking at something 40 km away, which needs a sea and a sky of its own
    W.around(tv.cam);
    tv.draw(R, W.scene);
    W.around(cam);
  }
}
// A new size empties the picture, so fill it again before anyone sees.
frame.onsize(() => last && draw());
function loop(n) {
  requestAnimationFrame(loop);
  if (document.hidden) return void (last = n);
  const raw = (n - last) / 1000;
  last = n;
  watch(raw);
  if (!GAME.hold) tick(Math.min(0.05, raw || 0.016));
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
  screens: { port, bridge, debrief },
  hold: false,
  blind: false,
  get view() {
    return screen.name;
  },
});
await W.setShip(open(save.story)?.ship || 'boat'); // or a plain one, if she can't load. The rest arrives while you read
go(port);
document.querySelector('#boot').remove();
requestAnimationFrame(n => {
  last = n;
  loop(n);
});
