// The moment a missile ends, then the card that shows why. If others are still flying, on to the next one instead.
import { game, go } from '../game.js';
import { $, sheet, on, late } from '../ui.js';
import { circle } from '../camera.js';
import { floorAt, spot } from '../sim/land.js';
import { side } from '../charts.js';
import { whySlip, remedy } from '../ui/why.js';
import { tumble, forget } from '../show.js';
import { armed } from '../sim/mission.js';
import { bridge } from './bridge.js';
import { loadout } from './loadout.js';
import { kept } from '../tape.js';
let t = 0,
  f = null,
  card = false,
  back = null; // where the card leads, if not to the missiles
export const after = {
  name: 'after',
  desk: true,
  enter(q) {
    [f, t, card, back] = [q, 0, false, null];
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
// The same card later on, when you ask about one you were not watching.
export const asked = {
  name: 'asked',
  desk: true,
  enter(q) {
    [f, t, back] = [q.f, 3, q.back];
    why();
  },
  frame: dt => (t += dt * 0.5),
  camera: () => circle(f, t, 6),
};
function why() {
  card = f.read = true;
  game.paused = true; // the ship waits while you read
  const win = f.end === 'hit',
    fix = remedy(f, game.run.hatches);
  sheet(
    `<div class="why-top"><h1 class="con-plate">${f.why.title}</h1><span class="con-plate">${f.taught.first && !win ? 'Learned' : 'Worth'} ${f.taught.got} data</span></div>${whySlip(f)}
    <div class="con-screen chart"><canvas id="chart" role="img" aria-label="Side view of the flight: the land, where radar could see you, where guns could reach, and your path"></canvas></div>
    ${kept(game.run, f) ? '<button class="con-key" id="again">Watch it again<small>In slow motion</small></button>' : ''}`,
    `${armed(game.run) ? `<button class="con-key" id="refit">${win ? 'Refit' : fix ? `Try the ${fix.name}<small>on the next one</small>` : 'Change the next one'}</button>` : ''}<button class="con-key red" id="bk">Back to the ship</button>`,
  );
  side($('#chart'), f);
  on('#again', () => late($('#sheet #again'), import('../reel.js'), q => q.play(game.run, f, { title: f.why.title })));
  on('#bk', back || (() => go(bridge)));
  on('#refit', () => go(loadout, fix || true));
}
