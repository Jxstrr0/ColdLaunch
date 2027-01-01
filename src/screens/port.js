// Ashore: the scene in port, then the briefing. Also the act's ending, when there are no missions left.
import { people, open, closing } from '../story.js';
import { placed } from '../data/places.js';
import { grant, node } from '../sim/research.js';
import { reach } from '../sim/flight.js';
import { startRun } from '../sim/mission.js';
import { game, save, keep, go, loadFor } from '../game.js';
import { $, frame, sheet, on, ashore, talk } from '../ui.js';
import * as show from '../show.js';
import * as voice from '../voice.js';
import * as W from '../world/index.js';
import { map } from '../charts.js';
import { aroundShip, warm } from '../camera.js';
import { orbit } from '../input.js';
import { loadout, setSail } from './loadout.js';
import { newcomer } from '../teach.js';
import { leap } from './leap.js';
import { title } from './title.js';

export const port = {
  name: 'port',
  enter() {
    if (!game.replay && closing(save.story)) return go(actEnd);
    const due = open(game.replay || save.story),
      mission = due && placed(due);
    if (!mission) return noMore();
    if (mission.act.first && mission.act.n > 1 && !game.replay && save.story.act !== mission.act.n) return go(leap);
    const had = save.lab.own.length;
    const back = []; // what you had already built yourself: the story brings another, so its data comes back
    for (const g of mission.grants || []) {
      const n = grant(save.lab, g); // the story hands these over
      if (n) back.push(`${node(g).name}, ${n} data back`);
    }
    const extras = save.lab.own.slice(had).map(id => node(id).name),
      news = (extras.length ? `<p><b>New aboard:</b> ${extras.join(', ')}</p>` : '') + (back.length ? `<p><b>You had already built this:</b> ${back.join('. ')}</p>` : '');
    keep();
    const far = closest(mission);
    game.run = startRun(mission, loadFor(mission.ship, far), { fit: save.lab.own });
    Object.assign(game, {
      heard: {},
      paused: true,
      fast: false,
      f: null,
      nose: false,
      target: null,
      hatch: game.run.hatches.reduce((a, h) => (reach(h.b) > reach(a.b) ? h : a)).i, // the one that gets there first
    });
    W.setShip(mission.ship);
    frame.era = mission.act?.n || 1; // each act jumps ahead some years, and so does the desk
    show.open(game.run);
    voice.ready(mission);
    W.dock(game.run.ship, /night|dusk|dawn|storm|fog/.test(mission.light));
    for (const h of game.run.hatches) W.loadMissile(h.b.frame); // so they are here before the first hatch opens
    W.setWeather?.({ light: mission.light, sea: mission.sea }, 0);
    warm();
    ashore();
    if (newcomer()) return castOff(mission);
    mission.port?.length ? scene(mission, news) : briefing(mission, news);
  },
  camera(dt, t) {
    aroundShip(1.02 + Math.sin(t * 0.12) * 0.2 + orbit.a, 78, 21);
  },
};
const next = label => `<button class="con-key red" id="next">${label}</button>`;
function scene(m, news) {
  sheet(`<h1 class="con-plate">${m.title}</h1>${talk(m.port, people())}`, next('Briefing'));
  voice.read(m.port);
  on('#next', () => briefing(m, news));
}
// The very first time: why we are here, and straight to sea. The first missile is loaded and in reach.
function castOff(m) {
  sheet(`<h1 class="con-plate">${m.title}</h1><p class="where">${m.brief.place}</p>${talk(m.brief.lines, people())}`, next('To your station'));
  voice.read(m.brief.lines);
  on('#next', setSail);
}
// news: what the story has just handed over, ready to show
function briefing(m, news) {
  sheet(
    `<h1 class="con-plate">${m.title}</h1><p class="where">${m.brief.place}</p>${news}
    <div class="con-screen chart"><canvas id="map" role="img" aria-label="Chart of the coast, the ship's route and the targets"></canvas></div>
    ${talk(m.brief.lines, people())}
    <div class="slip"><h2>What we know</h2><ul class="intel">${m.brief.intel.map(i => `<li${i.sure ? '' : ' class="unsure"'}><span>${i.say}${i.sure ? '' : ' <em>Not confirmed.</em>'}</span></li>`).join('')}</ul></div>`,
    next('Load the hatches'),
  );
  map($('#map'), game.run);
  voice.read(m.brief.lines);
  on('#next', () => go(loadout));
}
// The closing scene of an act, over the ship you came home in.
const actEnd = {
  name: 'port',
  enter() {
    const e = closing(save.story);
    if (game.run) W.dock(game.run.ship, true);
    ashore();
    sheet(`<h1 class="con-plate">${e.title}</h1>${talk(e.lines, people())}`, next('Go on'));
    voice.read(e.lines);
    on('#next', () => {
      save.story.closed = save.story.at; // only now, so closing the game on this scene doesn't lose it
      keep();
      go(port);
    });
  },
  camera: port.camera,
};
// The story is over, or written further than the game is built.
function noMore() {
  ashore();
  sheet(
    `<h1 class="con-plate">That is as far as she sails</h1><div class="con-screen">You can sail any of it again, or tell it all again and make other choices.</div>`,
    next('Title screen'),
  );
  on('#next', () => go(title));
}
// How near her route takes her to what must be destroyed, in metres. The furthest of them counts.
// Where nothing has to be destroyed, it is whatever you were ordered to shoot at.
const closest = m => Math.max(...m.targets.filter(t => (m.hold ? t.ordered : t.must)).map(t => Math.min(...m.route.map(([x, z]) => Math.hypot(t.L - x, (t.z || 0) - z)))));
