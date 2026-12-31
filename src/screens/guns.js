// Taking the ship's gun while something is coming in. Your missiles fly on by themselves.
import { gunView } from './gun.js';
import { game, go } from '../game.js';
import { sheet, topBar } from '../ui.js';
import { cam } from '../camera.js';
import { flight } from './flight.js';
import { deck } from './deck.js';
export const gun = gunView(document.body);
let back = null, // the missile you were flying, if any
  quiet = 0;
const leave = () => (back && !back.end ? go(flight, back) : go(deck));
export const guns = {
  name: 'gun',
  enter() {
    back = game.f;
    quiet = 0;
    Object.assign(game, { f: null, paused: false });
    sheet('');
    topBar([['bk', 'Leave the gun', leave]], false);
    gun.open(game.run);
  },
  leave: () => gun.close(),
  frame(dt) {
    // hand it back once the sky has been clear for a moment
    quiet = game.run.threats.length ? 0 : quiet + dt;
    if (quiet > 2.5) leave();
  },
  camera(dt) {
    gun.frame(dt, game.run, cam);
  },
};
