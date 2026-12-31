// What the player has set for themselves, kept apart from the story. menu.js draws the controls.
//
//   set.sound, set.voices  0 to 1
//   set.steer              0.5 (slow) to 2 (quick): how far a missile turns for the same drag of your thumb
//   set.shake              0 to 1: how much a bang shakes the picture and the desk
//   set.words              show what is said over the radio
//   onSet(fn)              calls fn now, and again after every change
const KEY = 'cold-launch-settings';
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const set = { sound: 1, voices: 1, steer: 1, shake: calm ? 0 : 1, words: true };
try {
  const was = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const k in set) if (typeof was[k] === typeof set[k]) set[k] = was[k];
} catch {}
const told = [];
export const onSet = fn => (told.push(fn), fn());
export function change(k, v) {
  set[k] = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(set));
  } catch {}
  for (const fn of told) fn();
}
