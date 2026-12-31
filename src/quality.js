// How hard to work the graphics chip. Everyone starts with the full picture. A phone that can't keep up is eased down a
// step at a time until it can, and tries the better picture again later. Nothing here may change how the game plays.
//
// look.crowd: 0.5 to 1. Multiply by it when you decide how many of something small to draw: smoke, sparks, trees.
// look.dots:  picture dots for each point on the screen, as a share of the full picture.
// look.soft:  shadows with soft edges.
// onLook(fn): calls fn(look) now, and again whenever the level changes.
const LEVELS = [
  { name: 'light', dots: 0.5, crowd: 0.5, soft: false },
  { name: 'easy', dots: 0.68, crowd: 0.75, soft: false },
  { name: 'high', dots: 0.85, crowd: 1, soft: true },
  { name: 'full', dots: 1, crowd: 1, soft: true },
];
const TOP = LEVELS.length - 1,
  SLOW = 1 / 48, // seconds a frame may take before it counts as slow
  BATCH = 60, // frames looked at together. The middle one decides, so a single hitch never does
  REST = 20, // frames to skip after a change, while the phone gets used to it
  AGAIN = 45, // seconds of smooth running before trying a better picture
  KEY = 'cold-launch-look';

const told = [];
let best = TOP, // the best level still worth trying
  fixed = false, // chosen in the address: ?look=light, easy, high or full
  times = [],
  skip = REST,
  smooth = 0, // seconds since it was last slow
  slope = null, // while easing off: { from: the level it began at, was: seconds a frame then }
  trying = false, // a better picture, on trial
  pace = 0; // a slower beat that the phone keeps to by choice, such as 30 a second when saving its battery
export let level = TOP;
export let look = LEVELS[TOP];
/** Seconds the middle frame of the last batch took. */
export let took = 0;

try {
  const asked = LEVELS.findIndex(l => l.name === new URLSearchParams(location.search).get('look')),
    kept = localStorage.getItem(KEY);
  if (asked >= 0) (fixed = true), (level = asked);
  else if (kept !== null && LEVELS[kept]) level = +kept;
  look = LEVELS[level];
} catch {}

export const onLook = fn => (told.push(fn), fn(look));
function set(n) {
  level = n;
  look = LEVELS[n];
  times = [];
  skip = REST;
  smooth = 0;
  try {
    localStorage.setItem(KEY, n);
  } catch {}
  for (const fn of told) fn(look);
}
/** Tell it how long each real frame took, in seconds. */
export function watch(dt) {
  if (fixed || dt > 0.25 || dt <= 0) return; // the game was away, or loading
  if (skip > 0) return void skip--;
  times.push(dt);
  if (times.length < BATCH) return;
  took = times.sort((a, b) => a - b)[BATCH >> 1];
  times = [];
  if (pace && took < pace * 0.75) pace = 0;
  const slow = took > Math.max(SLOW, pace * 1.25);
  // Two steps down and no quicker at all: the picture isn't what holds it back, so give it back.
  if (slope && slow && slope.from - level > 1 && took > slope.was * 0.92) {
    const { from } = slope;
    pace = took;
    slope = null;
    return set(from);
  }
  if (slow) {
    if (trying) best = level - 1;
    trying = false;
    if (level) (slope ??= { from: level, was: took }), set(level - 1);
    return;
  }
  slope = null;
  smooth += took * BATCH;
  if (trying && smooth > 10) trying = false;
  if (smooth > AGAIN && level < best) (trying = true), set(level + 1);
}
