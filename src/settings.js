// What the player has set for themselves, kept apart from the story. screens/settings.js draws the controls.
//
//   set.all                0 to 1: everything you can hear
//   set.voices, set.sound, set.music, set.sea   0 to 1: the crew; weapons, keys and bangs; the music; waves, wind and the ship
//   set.steer, set.aim     0.5 (slow) to 2 (quick): how far a missile, or the gun, turns for the same drag of your thumb
//   set.flip               pull back to climb, like an aircraft
//   set.shake              0 to 1: how much a bang shakes the picture and the desk
//   set.tilt               the picture leans when a missile banks or the ship rolls
//   set.lens               rain and spray gather on the camera
//   set.bright             0.6 to 1.67: how bright the picture is
//   set.look               auto, save, full or grand: see quality.js
//   set.fps                show how many pictures a second you are getting
//   set.words, set.big     show what is said over the radio, and make the words bigger
//   set.awake              keep the screen on at sea
//   onSet(fn)              calls fn now, and again after every change
const KEY = 'cold-launch-settings';
export const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
export const set = {
  all: 1, voices: 1, sound: 1, music: 1, sea: 1,
  steer: 1, aim: 1, flip: false,
  shake: calm ? 0 : 1, tilt: !calm, lens: true, bright: 1, look: 'auto', fps: false,
  words: true, big: false, awake: true,
}; // prettier-ignore
const usual = { ...set };
try {
  const was = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (was.sound === 0 && !('all' in was)) Object.assign(was, { all: 0, sound: 1 }); // that one used to turn off everything
  for (const k in set) if (typeof was[k] === typeof set[k]) set[k] = was[k];
} catch {}
const told = [];
export const onSet = fn => (told.push(fn), fn());
export function change(k, v) {
  set[k] = v;
  store();
}
/** Everything back to how it came. */
export function reset() {
  Object.assign(set, usual);
  store();
}
function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(set));
  } catch {}
  for (const fn of told) fn();
}
