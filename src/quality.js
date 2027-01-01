// How hard to work the graphics chip. A phone starts with the full picture, a computer with the grand one. A phone that can't keep up is eased down a
// step at a time until it can, and tries the better picture again later. Nothing here may change how the game plays.
//
// look.crowd: 0.5 to 1. Multiply by it when you decide how many of something small to draw: smoke, sparks, trees.
// look.dots:  picture dots for each point on the screen, as a share of the full picture.
// look.soft:  shadows with soft edges.
// look.shade: how many dots wide the shadow picture is.
// look.film:  the finish in film.js: shade in corners, glow, rays. Only ever on a computer.
// onLook(fn): calls fn(look) now, and again whenever the level changes.
import { set, onSet } from './settings.js';

const LEVELS = [
  { name: 'light', dots: 0.5, crowd: 0.5, soft: false, shade: 1024 },
  { name: 'easy', dots: 0.68, crowd: 0.75, soft: false, shade: 1024 },
  { name: 'high', dots: 0.85, crowd: 1, soft: true, shade: 1024 },
  { name: 'full', dots: 1, crowd: 1, soft: true, shade: 1024 },
  { name: 'grand', dots: 1, crowd: 1, soft: true, shade: 3072, film: true },
];
// A mouse and a big screen mean a computer. ?look=grand forces it anywhere.
const computer = !!globalThis.matchMedia?.('(pointer: fine)').matches && Math.min(screen.width, screen.height) >= 700,
  TOP = LEVELS.length - (computer ? 1 : 2),
  SLOW = 1 / 48, // seconds a frame may take before it counts as slow
  BATCH = 60, // frames looked at together. The middle one decides, so a single hitch never does
  REST = 20, // frames to skip after a change, while the phone gets used to it
  AGAIN = 45, // seconds of smooth running before trying a better picture
  KEY = 'cold-launch-look-2';

// What the player can ask for in the settings. Anything else means it picks for itself. save also draws only 30 pictures a
// second (main.js), which is most of what keeps a phone cool.
const WISH = { save: 1, full: 3, grand: 4 };
/** Is there a finer picture than full here? */
export const grand = computer;

const told = [];
let best = TOP, // the best level still worth trying
  asked = false, // chosen in the address: ?look=light, easy, high, full or grand
  fixed = false, // chosen there or in the settings, so leave it alone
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
  const n = LEVELS.findIndex(l => l.name === new URLSearchParams(location.search).get('look')),
    kept = localStorage.getItem(KEY);
  if (n >= 0) (fixed = asked = true), (level = n);
  else if (set.look in WISH) (fixed = true), (level = Math.min(TOP, WISH[set.look]));
  else if (kept !== null && LEVELS[kept]) level = Math.min(TOP, +kept);
  look = LEVELS[level];
} catch {}

export const onLook = fn => (told.push(fn), fn(look));
function to(n, keep = true) {
  level = n;
  look = LEVELS[n];
  times = [];
  skip = REST;
  smooth = 0;
  if (keep) try {
    localStorage.setItem(KEY, n);
  } catch {}
  for (const fn of told) fn(look);
}
let pinned = -1; // the level to go back to, while one is held for a test
/** Hold the level called name, whatever the phone makes of it, so that a test is fair. pin() goes back to how it was. */
export function pin(name) {
  const n = name ? LEVELS.findIndex(l => l.name === name) : pinned;
  if (n < 0) return;
  pinned = name ? level : -1;
  slope = null;
  trying = false;
  to(n, false);
}
/** Tell it how long each real frame took, in seconds. */
export function watch(dt) {
  if (fixed || pinned >= 0 || dt > 0.25 || dt <= 0) return; // the game was away, or loading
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
    return to(from);
  }
  if (slow) {
    if (trying) best = level - 1;
    trying = false;
    if (level) (slope ??= { from: level, was: took }), to(level - 1);
    return;
  }
  slope = null;
  smooth += took * BATCH;
  if (trying && smooth > 10) trying = false;
  if (smooth > AGAIN && level < best) (trying = true), to(level + 1);
}
// Asked for in the settings, or back to picking for itself, from the top.
onSet(() => {
  if (asked) return;
  const n = set.look in WISH ? Math.min(TOP, WISH[set.look]) : fixed ? (best = TOP) : level;
  fixed = set.look in WISH;
  slope = null;
  trying = false;
  if (n !== level) to(n);
});
