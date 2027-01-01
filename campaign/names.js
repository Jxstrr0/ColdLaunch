import { part } from '../src/data/weapons.js';

// Every invented name in the story, in one place. Mission files write {boat}, {lost}, {west} and so on, and the
// name is filled in when the mission opens, so changing a name here changes it everywhere.
// Kelbo picked these one by one on 31 December 2026, except escort, shore, expert and the Western missiles, which are stand-ins until he does.
export const NAMES = {
  east: 'Karsova',
  west: 'Halmere',
  // Red
  boat: 'Kremenka',
  lost: 'Yelanka',
  cruiser: 'Staroverets',
  captain: 'Dubrovin',
  captainFull: 'Matvei Dubrovin',
  radar: 'Tarsova',
  radarFull: 'Mila Tarsova',
  engineer: 'Zolin',
  engineerFull: 'Arkady Zolin',
  big: part('frame', 'kochan').name, // missile names live with the weapons
  // Blue
  blueship: 'Thornhaven',
  thornhaven: 'Thornhaven', // the same ship, by the name the player's ships go by
  escort: 'Wrenmoor',
  blue: 'Renwick',
  blueFull: 'Alice Renwick',
  blueradar: 'Pryce',
  blueradarFull: 'Owen Pryce',
  shore: 'Steeple', // shore command, as Fonar is for the East
  expert: 'Tolliver',
  expertFull: 'Robin Tolliver',
  bigblue: part('frame', 'kingbolt').name,
};

// Fill the names into a piece of text, or into every piece of text inside a list or object.
export function named(x) {
  if (typeof x === 'string') return x.replace(/\{(\w+)\}/g, (all, k) => NAMES[k] ?? all);
  if (Array.isArray(x)) return x.map(named);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, named(v)]));
  return x;
}
