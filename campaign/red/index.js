// The Eastern campaign, act by act.
import m1 from './1-open-the-door.js';
import m2 from './2-thick-walls.js';
import m3 from './3-past-the-ridge.js';
import m4 from './4-slow-lift.js';
import m5 from './5-what-the-tape-says.js';
import m6 from './6-new-paint.js';
import m7 from './7-decoy-fleet.js';
import m8 from './8-the-long-way-round.js';
import m9 from './9-signed-for.js';
import m10 from './10-four-contacts.js';
import m11 from './11-two-aboard.js';
import m12 from './12-crowded-water.js';
import m13 from './13-a-clear-road.js';
import m14 from './14-the-same-night.js';
import { everyday, sunk } from './everyday.js';
import { endings as act1 } from './endings.js';
import { act2 } from './endings-act2.js';
import { act3 } from './endings-act3.js';
import { named } from '../names.js';
export const RED = {
  // later, opens: what the screen says as the years go by, and who and what is aboard when the lamps come up again.
  acts: [
    { title: 'Cold Water', missions: [m1, m2, m3, m4, m5], endings: act1 },
    { title: 'Long Reach', later: 'Eleven years later', opens: 'A bigger ship, the same captain, and missiles that find their own way.', missions: [m6, m7, m8, m9, m10], endings: act2 },
    { title: 'Cold Launch', later: 'Nine years after that', opens: 'The big one comes aboard. It is very fast, and it makes up its own mind.', missions: [m11, m12, m13, m14], endings: act3 },
  ],
  everyday,
  sunk,
};

// Who speaks. `ship` people are on the bridge with you. `net` people are on the radio.
export const PEOPLE = named({
  captain: { name: 'Captain {captain}', on: 'ship' },
  radar: { name: '{radar}, radar', on: 'ship' },
  watch: { name: 'Radar, second watch', on: 'ship' },
  engineer: { name: '{engineer}, the bureau', on: 'ship' },
  fonar: { name: 'Fonar, shore command', on: 'net' },
  kolodets: { name: 'Kolodets, salvage ship', on: 'net' },
  blue: { name: 'Open channel', on: 'net' },
});
