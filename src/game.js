// What the game is doing right now, and what it remembers between visits.
import { STARTER, BASIC } from './data/weapons.js';
import { fresh } from '../campaign/campaign.js';

const KEY = 'cold-launch-1';
// Saved on this phone.
export const save = {
  story: fresh(), // where the campaign is up to
  data: 0, // spent on new parts
  own: [...STARTER], // part ids
  known: [], // ways a target has already been hit or missed, so new ones pay more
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
export const loadFor = kit =>
  kit.hatches.map((h, i) => ({ ...BASIC, ...save.load[i], motor: h.long ? 'long' : 'std' }));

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
export let screen = { name: 'boot' };
export function go(next, arg) {
  screen.leave?.();
  screen = next;
  document.body.className = next.name;
  next.enter?.(arg);
}
