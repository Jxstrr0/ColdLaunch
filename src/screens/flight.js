// Flying a missile, from behind it or through its own camera.
import { game, go } from '../game.js';
import { sheet, topBar } from '../ui.js';
import * as A from '../audio.js';
import * as hud from '../hud.js';
import { behind, chase, nose } from '../camera.js';
import { letGo } from '../input.js';
import { rollOf } from '../show.js';
import { deck } from './deck.js';
import { after } from './after.js';
import { guns } from './guns.js';
let others = -1;
export const flight = {
  name: 'fly',
  enter(f) {
    Object.assign(game, { f, paused: false });
    letGo();
    sheet('');
    hud.show(f);
    behind(f);
    others = -1;
  },
  leave() {
    letGo();
    hud.hide();
    A.air(0, 0.1);
  },
  frame(dt) {
    const f = game.f;
    if (f.end) return go(after, f);
    const n = game.run.flights.length + ' ' + !!game.run.threats?.length;
    if (n !== others) (others = n), bar();
    hud.tick(f, dt);
  },
  camera(dt) {
    const f = game.f;
    game.nose ? nose(f, rollOf(f)) : chase(f, rollOf(f), dt);
  },
};
function bar() {
  const L = game.run.flights,
    buttons = [
      ['ship', 'Ship', () => go(deck)],
      [
        'view',
        game.nose ? 'Outside view' : 'Sensor view',
        () => {
          game.nose = !game.nose;
          hud.eyes();
          if (!game.nose) behind(game.f);
          bar();
        },
      ],
    ];
  if (L.length > 1) buttons.unshift(['next', 'Next missile', () => go(flight, L[(L.indexOf(game.f) + 1) % L.length])]);
  if (game.run.threats?.length) buttons[0] = ['take', 'Take the gun', () => go(guns)];
  topBar(buttons, false);
}
