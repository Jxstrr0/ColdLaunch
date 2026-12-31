import { part } from '../src/data/weapons.js';

// Every invented name in the story, in one place. Mission files write {boat}, {lost}, {west} and so on, and the
// name is filled in when the mission opens, so changing a name here changes it everywhere.
// Kelbo picked this set on 31 December 2026.
export const NAMES = {
  east: 'Dravina',
  west: 'Halmere',
  // Red
  boat: 'Osinka',
  lost: 'Zimovka',
  cruiser: 'Chernobor',
  captain: 'Gorelsky',
  captainFull: 'Anton Gorelsky',
  radar: 'Luchin',
  radarFull: 'Pavel Luchin',
  engineer: 'Malek',
  engineerFull: 'Viktor Malek',
  big: part('frame', 'kochan').name, // missile names live with the weapons
  // Blue
  blueship: 'Fairholm',
  blue: 'Holloway',
  blueFull: 'Grace Holloway',
  blueradar: 'Ashdown',
  blueradarFull: 'Ben Ashdown',
};

// Fill the names into a piece of text, or into every piece of text inside a list or object.
export function named(x) {
  if (typeof x === 'string') return x.replace(/\{(\w+)\}/g, (all, k) => NAMES[k] ?? all);
  if (Array.isArray(x)) return x.map(named);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, named(v)]));
  return x;
}
