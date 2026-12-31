// What the game is doing right now, and what it remembers between visits.
import { BASIC } from './data/weapons.js';
import { SHIPS } from './data/ships.js';
import { newLab } from './sim/research.js';
import { fresh } from '../campaign/campaign.js';

const KEY = 'cold-launch-1';
// Saved on this phone.
export const save = {
  story: fresh(), // where the campaign is up to
  lab: newLab(), // parts you know, and data to learn more
  load: [], // one build per hatch
  flown: 0, // missiles flown, ever
};
try {
  Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}'));
} catch {}
export const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {}
};
// The build in each hatch, with the motor that fits it.
// A ship you have not loaded before gets the best missile you have in her long hatches.
export const loadFor = ship => {
  const all = SHIPS[ship].hatches,
    was = save.load.length === all.length ? save.load : [],
    best = save.lab.own.includes('route') ? { frame: 'topolka', brain: 'route' } : {};
  return all.map((h, i) => ({ ...BASIC, ...(h.long ? best : {}), ...was[i], motor: h.long ? was[i]?.motor || 'long' : 'std' }));
};

export const game = {
  run: null, // the mission being sailed, from startRun()
  heard: {}, // radio lines already used this mission
  paused: true, // stops the ship, the shells and the missiles
  fast: false, // the captain gets on with it
  f: null, // the missile you are watching
  nose: false, // through its own camera
  target: null, // the site picked on the ship screen
  hatch: 0, // and the hatch
};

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
