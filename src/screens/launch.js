// Watching a launch from off the bow. Tap again to send the next one after it while the ship rolls on.
import { fire, LAUNCH } from '../sim/mission.js';
import { game, go } from '../game.js';
import { sheet, on, topBar } from '../ui.js';
import { offTheBow } from '../camera.js';
import { flight } from './flight.js';
import { deck } from './deck.js';
let t = 0,
  hurry = false,
  first = 0; // the missile to ride once the launches are done
export const launch = {
  name: 'launch',
  enter() {
    t = 0;
    hurry = false;
    first = game.run.shots.length;
    Object.assign(game, { f: null, paused: false });
    topBar([['view', 'Sensor view', skip]], false);
    draw();
  },
  frame(dt) {
    t += dt;
    if (!game.run.launches.length || (hurry && game.run.shots.length > first)) ride();
  },
  camera: () => offTheBow(t),
};
// The next hatch to use: one loaded the same way if there is one, else any.
function next() {
  const H = game.run.hatches,
    b = JSON.stringify(H[game.hatch].b),
    ready = H.filter(h => h.state === 'ready');
  return ready.find(h => JSON.stringify(h.b) === b) || ready[0];
}
function draw() {
  const h = next();
  sheet(h && !game.target.dead ? `<button class="go wide" id="more">Fire another<small style="display:block;font:400 14px 'PT Sans',Arial">${h.long ? 'Long' : 'Short'}, at ${game.target.name}</small></button>` : '');
  on('#more', () => {
    if (fire(game.run, h.i, game.target)) game.hatch = h.i;
    draw();
  });
}
function ride() {
  const f = game.run.shots.slice(first).find(f => !f.end) || game.run.flights[0];
  f ? go(flight, f) : go(deck);
}
// Straight to the missile's own camera.
function skip() {
  const l = game.run.launches[0];
  game.nose = hurry = true;
  if (l) l.t = Math.max(l.t, LAUNCH.clear);
}
