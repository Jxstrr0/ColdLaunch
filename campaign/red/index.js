// The Eastern campaign, act one: "Cold Water".
import m1 from './1-open-the-door.js';
import m2 from './2-thick-walls.js';
import m3 from './3-past-the-ridge.js';
import m4 from './4-slow-lift.js';
import m5 from './5-what-the-tape-says.js';
import { everyday } from './everyday.js';
import { endings } from './endings.js';
import { named } from '../names.js';
export const RED = { title: 'Cold Water', missions: [m1, m2, m3, m4, m5], everyday, endings };

// Who speaks. `ship` people are on the bridge with you. `net` people are on the radio.
export const PEOPLE = named({
  captain: { name: 'Captain {captain}', on: 'ship' },
  radar: { name: '{radar}, radar', on: 'ship' },
  fonar: { name: 'Fonar, shore command', on: 'net' },
  kolodets: { name: 'Kolodets, salvage ship', on: 'net' },
  blue: { name: 'Open channel', on: 'net' },
});
