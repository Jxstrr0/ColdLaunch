// The moment a missile ends, then the card that shows why. If others are still flying, on to the next one instead.
import { game, go } from '../game.js';
import { $, sheet, on } from '../ui.js';
import { circle } from '../camera.js';
import { floorAt, spot } from '../sim/land.js';
import { WHY, side, verdict } from '../charts.js';
import { tumble, forget } from '../show.js';
import { armed } from '../sim/mission.js';
import { bridge } from './bridge.js';
import { loadout } from './loadout.js';
import { kept } from '../tape.js';
let t = 0,
  f = null,
  card = false;
export const after = {
  name: 'after',
  desk: true,
  enter(q) {
    [f, t, card] = [q, 0, false];
    sheet('');
  },
  leave() {
    forget(f);
    game.slow = 1;
  },
  frame(dt) {
    t += dt;
    game.slow = t < 1.5 ? 0.35 : 0.8;
    tumble(f, dt * game.slow, floorAt(f.m, f.x, f.z));
    if (card) return;
    const others = game.run.flights;
    if (others.length ? t > 2 : t > 3.4) others.length ? go(bridge, others[0]) : why();
  },
  camera: () => circle(f, t, 6),
};
function why() {
  card = true;
  game.paused = true; // the ship waits while you read
  const win = f.end === 'hit';
  sheet(
    `<h1 class="con-plate">${WHY[f.end][0]}</h1><p class="slip">${verdict(f)}</p>
    <div class="con-screen chart"><canvas id="chart" role="img" aria-label="Side view of the flight: the land, the height where radar could see you, and your path"></canvas></div>
    <div class="con-screen strip"><span>${f.taught.first && !win ? 'Learned something new' : 'Learned'}</span><b>${f.taught.got} data</b></div>
    ${kept(game.run, f) ? '<button class="con-key" id="again">Watch it again<small>In slow motion</small></button>' : ''}`,
    `${armed(game.run) ? `<button class="con-key" id="refit">${win ? 'Refit' : 'Change the next one'}</button>` : ''}<button class="con-key red" id="bk">Back to the ship</button>`,
  );
  side($('#chart'), f);
  on('#again', () => import('../reel.js').then(q => q.play(game.run, f, { title: WHY[f.end][0] })));
  on('#bk', () => go(bridge));
  on('#refit', () => go(loadout, true));
}
