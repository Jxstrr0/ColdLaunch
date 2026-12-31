// Every invented name in the story, in one place. Mission files write {boat}, {lost}, {west} and so on, and the
// name is filled in when the mission opens, so changing a name here changes it everywhere.
// Two sets while Kelbo picks one.
const SETS = {
  A: { east: 'Karsova', west: 'Wexmoor', boat: 'Burelom', lost: 'Stuzha', captain: 'Reshko', captainFull: 'Bogdan Reshko', radar: 'Tarsova', radarFull: 'Mila Tarsova', blueship: 'Thornhaven', blue: 'Renwick', blueFull: 'Alice Renwick', blueradar: 'Colby', blueradarFull: 'Jack Colby' },
  B: { east: 'Dravina', west: 'Halmere', boat: 'Osinka', lost: 'Zimovka', captain: 'Gorelsky', captainFull: 'Anton Gorelsky', radar: 'Luchin', radarFull: 'Pavel Luchin', blueship: 'Fairholm', blue: 'Holloway', blueFull: 'Grace Holloway', blueradar: 'Ashdown', blueradarFull: 'Ben Ashdown' },
};
export const NAMES = SETS.A;

// Fill the names into a piece of text, or into every piece of text inside a list or object.
export function named(x) {
  if (typeof x === 'string') return x.replace(/\{(\w+)\}/g, (all, k) => NAMES[k] ?? all);
  if (Array.isArray(x)) return x.map(named);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, named(v)]));
  return x;
}
