// A ship on the open sea with nothing to do but roll along: the title screen, and the years between acts.
import { startRun } from '../sim/mission.js';
import { basic } from '../data/weapons.js';
import { game, loadFor, save } from '../game.js';
import * as show from '../show.js';
import * as W from '../world/index.js';

const FAR = 9000; // where her missiles are sent: past the haze
/** Puts her there. Resolves once her model is aboard. */
export function adrift(ship, light, sea) {
  const mission = {
      ship,
      side: save.story.side,
      light,
      sea,
      open: true,
      route: [[-1500, 0], [-1500, 1e6]], // prettier-ignore
      targets: [{ id: 'far', name: '', kind: 'hut', L: FAR, z: FAR, seed: 1 }],
      threats: [],
      radio: [],
    },
    run = startRun(
      mission,
      loadFor(ship).map(b => ({ ...b, brain: basic(save.lab.side).brain })),
    );
  run.demo = true; // nobody talks, and nothing counts
  Object.assign(game, { run, paused: false, fast: false, f: null, nose: false, target: null });
  const there = W.setShip(ship);
  show.open(run);
  W.leave(); // the harbour, if she was in it
  W.setWeather({ light, sea }, 0);
  return there;
}
