// Taking the ship's gun while something is coming in. Your missiles fly on by themselves.
import { makeGunStation } from './gun.js';
import { paint } from '../ui/console.js';
import { game, go } from '../game.js';
import { $, sheet, topBar } from '../ui.js';
import { cam } from '../camera.js';
import { flight } from './flight.js';
import { deck } from './deck.js';
paint();
// The sight goes over the 3D picture, and the gun's own controls into the card below.
const view = $('#over'),
  desk = Object.assign(document.createElement('div'), { className: 'con-panel gun-desk' }),
  station = desk.appendChild(document.createElement('div'));
export const gun = makeGunStation(station, { view });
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
    $('#sheet').append(desk);
    view.hidden = false;
    topBar([['bk', 'Leave the gun', leave]], false);
    gun.open(game.run);
  },
  leave() {
    gun.close();
    view.hidden = true;
  },
  frame(dt) {
    // hand it back once the sky has been clear for a moment
    quiet = game.run.threats.length ? 0 : quiet + dt;
    if (quiet > 2.5) leave();
  },
  camera(dt) {
    gun.frame(dt, cam);
  },
};
