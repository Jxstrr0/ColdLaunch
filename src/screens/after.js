// The moment a missile ends, then the card that shows why. If others are still flying, on to the next one instead.
import { game, go } from '../game.js';
import { $, sheet, on, topBar } from '../ui.js';
import { circle } from '../camera.js';
import { floorAt, spot } from '../sim/land.js';
import { WHY, side, verdict } from '../charts.js';
import { puff } from '../world/index.js';
import { tumble, forget } from '../show.js';
import { armed } from '../sim/mission.js';
import { flight } from './flight.js';
import { deck } from './deck.js';
import { loadout } from './loadout.js';
let t = 0,
  f = null,
  card = false;
export const after = {
  name: 'after',
  enter(q) {
    [f, t, card] = [q, 0, false];
    sheet('');
    topBar([], false);
  },
  leave() {
    forget(f);
    game.slow = 1;
  },
  frame(dt) {
    t += dt;
    game.slow = t < 1.5 ? 0.35 : 0.8;
    tumble(f, dt * game.slow, floorAt(f.m, f.x, f.z));
    if (f.end === 'hit' && Math.random() < 0.3) {
      const [x, , z] = spot(f.m),
        r = () => (Math.random() - 0.5) * 16;
      puff(x + r(), 9, z + r(), 1.6, 3, '#4a433c', '#a39b8d', [2, 9, 0], 2.4);
    }
    if (card) return;
    const others = game.run.flights;
    if (others.length ? t > 2 : t > 3.4) others.length ? go(flight, others[0]) : why();
  },
  camera: () => circle(f, t, card ? -18 : 8),
};
function why() {
  card = true;
  game.paused = true; // the ship waits while you read
  const win = f.end === 'hit';
  topBar();
  sheet(`<h1>${WHY[f.end][0]}</h1><p>${verdict(f)}</p>
    <canvas id="chart" role="img" aria-label="Side view of the flight: the land, the height where radar could see you, and your path"></canvas>
    <p>${f.taught.got} data${f.taught.first && !win ? ', most of it for learning something new' : ''}.</p>
    <div class="row">${armed(game.run) ? `<button id="refit" style="flex:.8">${win ? 'Refit' : 'Change the next one'}</button>` : ''}<button class="go" id="bk">Back to the ship</button></div>`);
  side($('#chart'), f);
  on('#bk', () => go(deck));
  on('#refit', () => go(loadout, true));
}
