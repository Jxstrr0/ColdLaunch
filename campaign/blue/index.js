// The Western campaign, act by act. It is its own story with its own save, on some of the same nights as the Eastern one.
import w1 from './1-return-call.js';
import w2 from './2-open-channel.js';
import w3 from './3-something-in-the-mud.js';
import w4 from './4-two-orders.js';
import w5 from './5-the-picture.js';
import w6 from './6-two-sources.js';
import w7 from './7-snow-day.js';
import w8 from './8-a-tow-line.js';
import w9 from './9-weather-station.js';
import w10 from './10-one-of-ours.js';
import w11 from './11-switching-off.js';
import w12 from './12-the-same-night.js';
import { everyday, sunk } from './everyday.js';
import { act1 } from './endings-act1.js';
import { act2 } from './endings-act2.js';
import { act3 } from './endings-act3.js';
import { named } from '../names.js';
export const BLUE = {
  acts: [
    { title: 'Fair Weather', missions: [w1, w2, w3, w4], endings: act1 },
    { title: 'The Picture', later: 'Eleven years later', opens: 'A bigger ship, the same captain, and a screen that knows what everything is.', missions: [w5, w6, w7, w8], endings: act2 },
    { title: 'Confirmed', later: 'Nine years after that', opens: 'The quiet one comes aboard. It never guesses. It asks the Picture.', missions: [w9, w10, w11, w12], endings: act3 },
  ],
  everyday,
  sunk,
};

// Who speaks. `ship` people are on the bridge with you. `net` people are on the radio.
export const PEOPLE = named({
  captain: { name: 'Commander {blue}', on: 'ship' },
  radar: { name: '{blueradar}, radar', on: 'ship' },
  expert: { name: '{expert}, systems', on: 'ship' },
  shore: { name: '{shore}, shore command', on: 'net' },
  kolodets: { name: 'Kolodets, salvage ship', on: 'net' },
  east: { name: 'Captain {captain}', on: 'net' },
});
