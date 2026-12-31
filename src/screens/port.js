// Ashore: the scene in port, then the briefing. Also the act's ending, when there are no missions left.
import { PEOPLE, open, ending, fresh } from '../story.js';
import { placed } from '../data/places.js';
import { grant } from '../sim/research.js';
import { startRun } from '../sim/mission.js';
import { game, save, keep, go, loadFor } from '../game.js';
import { $, sheet, on, topBar, talk } from '../ui.js';
import * as show from '../show.js';
import * as W from '../world/index.js';
import { map } from '../charts.js';
import { aroundShip } from '../camera.js';
import { orbit } from '../input.js';
import { loadout } from './loadout.js';
import { visitLab } from './lab.js';

export const port = {
  name: 'port',
  enter() {
    const next = open(save.story),
      mission = next && placed(next);
    if (!mission) return noMore();
    for (const g of mission.grants || []) grant(save.lab, g); // the story hands these over
    keep();
    ready(mission);
    W.setWeather?.({ light: mission.light, sea: mission.sea }, 0);
    topBar();
    mission.port?.length ? scene(mission) : briefing(mission);
  },
  camera(dt, t) {
    aroundShip(1.02 + Math.sin(t * 0.12) * 0.2 + orbit.a, 78, 21);
  },
};
// Set the patrol up. Done again if you fit something to the ship before sailing.
function ready(m) {
  game.run = startRun(m, loadFor(m.ship), { fit: [...save.lab.own] });
  Object.assign(game, { heard: {}, paused: true, fast: false, f: null, nose: false, target: null, hatch: 0 });
  W.setShip(m.ship);
  show.open(game.run);
  for (const h of game.run.hatches) W.loadMissile(h.b.frame); // so they are here before the first hatch opens
}
function scene(m) {
  sheet(`<h1>${m.title}</h1>${talk(m.port, PEOPLE)}<button class="go wide" id="next">Briefing</button>`);
  on('#next', () => briefing(m));
}
function briefing(m) {
  sheet(`<h1>${m.title}</h1><p>${m.brief.place}</p>
    <canvas id="map" role="img" aria-label="Chart of the coast, the ship's route and the targets"></canvas>
    ${talk(m.brief.lines, PEOPLE)}
    <h2>What we know</h2>
    <ul class="intel">${m.brief.intel.map(i => `<li>${i.say}${i.sure ? '' : ' <em>Not confirmed.</em>'}</li>`).join('')}</ul>
    <div class="row"><button id="lab-open" style="flex:.7">Research<small>${save.lab.data} data</small></button><button class="go" id="next">Load the hatches</button></div>`);
  map($('#map'), game.run);
  on('#lab-open', () => visitLab(() => (ready(m), topBar(), briefing(m))));
  on('#next', () => go(loadout));
}
// The closing scene of an act, over the ship you came home in.
export const actEnd = {
  name: 'port',
  enter() {
    const e = ending(save.story);
    topBar();
    sheet(`<h1>${e.title}</h1>${talk(e.lines, PEOPLE)}<button class="go wide" id="next">Go on</button>`);
    on('#next', () => go(port));
  },
  camera: port.camera,
};
// The story is written further than the game is built.
function noMore() {
  topBar();
  sheet(`<h1>That is as far as she sails</h1><p>The next patrols are still being built. You can sail these again, and you keep your parts and your data.</p>
    <button class="go wide" id="again">Start again</button>`);
  on('#again', () => {
    save.story = fresh();
    keep();
    go(port);
  });
}
