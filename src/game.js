// What the game is doing right now, and what it remembers between visits.
import { basic, faults, kit, sideOf, suited } from './data/weapons.js';
import { SHIPS } from './data/ships.js';
import { newLab } from './sim/research.js';
import { reach } from './sim/flight.js';
import { fresh } from '../campaign/campaign.js';

const KEY = 'cold-launch-1';
// Saved on this phone. story, lab, load and old are those of the side being played. The other side's wait in away.
export const blank = () => ({
  story: fresh(), // where the campaign is up to
  lab: newLab(), // parts you know, and data to learn more
  load: [], // one build per hatch
  flown: 0, // missiles flown, ever
  told: [], // what the crew has explained, ever
  away: {}, // side -> { story, lab, load, old }
});
export const save = blank();
try {
  const was = JSON.parse(localStorage.getItem(KEY) || '{}');
  // An older save may lack something added since.
  Object.assign(save, was, { story: { ...save.story, ...was.story }, lab: { ...save.lab, ...was.lab } });
} catch {}
// Change sides. Each has a story, parts and hatches of its own, and neither touches the other's.
export function play(side) {
  const was = save.story.side;
  if (was === side) return;
  endReplay();
  const { story, lab, load, old } = save;
  save.away[was] = { story, lab, load, old };
  Object.assign(save, { story: fresh(side), lab: newLab(side), load: [], old: undefined }, save.away[side]);
  delete save.away[side];
  keep();
}
// Sailing an old mission again. The story isn't touched, and your hatches go back to how they were.
export const endReplay = () => {
  game.replay = null;
  if (save.stash) ((save.load = save.stash), delete save.stash);
};
export const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {}
};
// The build in each hatch, with the motor that fits it.
// A ship you have not loaded before gets the best missile you have in her long hatches. far is how close she gets to what must
// go, in metres: a big tube that can't throw that far gets the biggest missile, if you have it, and the
// best eye you own that it can carry, because nobody steers it from that far off. The rest of the build is yours.
export const loadFor = (ship, far = 0) => {
  const all = SHIPS[ship].hatches,
    { side } = save.lab,
    K = kit(side),
    [, long, giant] = K.frame,
    [, , route, pack] = K.brain,
    was = save.load.length === all.length && save.load.every(b => sideOf(b) === (side || 'red')) ? save.load : [],
    own = save.lab.own,
    best = own.includes(route.id) ? { frame: long.id, brain: route.id } : {};
  return all.map((h, i) => {
    const b = suited({ ...basic(side), ...(h.long ? best : {}), ...was[i], motor: h.long ? was[i]?.motor || K.motor[1].id : K.motor[0].id });
    // A hatch made for the biggest missile gets it, unless you have put one that talks in there yourself.
    const keep = h.big ? was[i]?.brain === pack.id : reach(b) >= far;
    if (!h[giant.hatch] || !own.includes(pack.id) || keep) return b;
    const big = suited({ ...b, frame: giant.id, brain: pack.id, motor: K.motor[1].id }),
      eyes = K.eye.map(e => ({ ...big, eye: e.id })).filter(q => own.includes(q.eye) && !faults(q).length && reach(q) >= far);
    return eyes.at(-1) || big;
  });
};

export const game = {
  run: null, // the mission being sailed, from startRun()
  replay: null, // the story as it stood then, while you sail an old mission again
  held: false, // the menu is up, so everything stands still
  heard: {}, // radio lines already used this mission
  paused: true, // stops the ship, the shells and the missiles
  fast: false, // the captain gets on with it
  f: null, // the missile you are watching
  nose: false, // through its own camera
  target: null, // the site picked on the ship screen
  hatch: 0, // and the hatch
};

if (save.stash) endReplay(); // the page was closed in the middle of one

// Screens. Each is { name, enter(arg), leave(), frame(dt), camera(dt) }, all optional but name. go() switches.
// desk: true keeps the ship's desk under the picture.
export let screen = { name: 'boot' };
const told = [];
export const onScreen = fn => told.push(fn);
export function go(next, arg) {
  screen.leave?.();
  screen = next;
  document.body.className = next.name;
  for (const fn of told) fn(next);
  next.enter?.(arg);
}
