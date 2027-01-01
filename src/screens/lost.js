// The end of a ship. First you watch: she stops, leans and burns, and the rafts go away. Then sail it again, or carry on.
import { game, go } from '../game.js';
import { $, sheet, on, ashore, plates } from '../ui.js';
import { aroundShip } from '../camera.js';
import { orbit } from '../input.js';
import { port } from './port.js';
import { debrief } from './debrief.js';
let card = false,
  from = 0;
export const lost = {
  name: 'lost',
  desk: true, // until the card is up, so you still hear the captain
  enter() {
    Object.assign(game, { f: null, fast: false, nose: false });
    card = false;
    from = null;
    sheet('');
    $('#desk').inert = true; // the power is gone
    plates(`<span class="con-plate bad">Hull 0 of ${game.run.kit.hull}</span>`);
  },
  leave() {
    $('#desk').inert = false;
  },
  frame() {
    if (!game.run.sunk || card) return;
    card = true;
    ashore();
    sheet(
      `<h1 class="con-plate">Abandon ship</h1>
      <div class="slip"><p>Everybody got off in time. The rafts are together, and a boat is on its way to pick them up.</p>
      <p>Sail this patrol again from the briefing and keep what your missiles learned. Or carry on: ${game.run.mission.hold ? 'the story goes on without her.' : 'a tug brings her in, the yard puts her right, and the patrol counts as failed.'}</p></div>`,
      '<button class="con-key" id="on">Carry on</button><button class="con-key red" id="again">Sail it again</button>',
    );
    on('#on', () => go(debrief));
    on('#again', () => go(port));
  },
  camera(dt, t) {
    from ??= t;
    // from the side she leans to, so you see her decks and the rafts
    const side = game.run.damage.side || 1;
    aroundShip(side * (0.95 + (t - from) * 0.018) + orbit.a, 74, 24);
  },
};
