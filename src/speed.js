// How smoothly the game runs on the phone it is on. It keeps count all the time, for each kind of scene, so the numbers in Settings,
// Picture, Speed report come from real play. screens/trial.js runs the same sea battle on any phone and counts that by itself.
// Nothing leaves the phone unless the player copies the report.
import { look, onLook } from './quality.js';

const SLOW = 50, // milliseconds. A frame longer than this is a stutter you can see
  MOST = 250, // longest frame told apart from longer ones
  LAST = 8; // stutters remembered one by one
/** What each kind of scene is called in the report, in the order they are listed. */
export const PLACES = { ashore: 'Cards and port', deck: 'On the ship', launch: 'Launch', fly: 'Flying', gun: 'On the gun', after: 'A hit' };
const book = () => ({ places: {}, stalls: [], looks: [look.name], began: performance.now() });
let day = book(), // since the game was opened
  trial = null, // the test, while it runs
  skip = 0;
onLook(l => {
  for (const b of [day, trial]) if (b && b.looks.at(-1) !== l.name) b.looks.push(l.name);
});
// The game was away, so the next frames say nothing about speed.
document.addEventListener('visibilitychange', () => (skip = 3));

let busy = 0, // what the game did since the frame before this one, and where
  there = 'ashore';
/** One frame. took: milliseconds since the last one. work: how long the game itself was busy with this one. where: one of PLACES, or anything ashore. null: don't count it. */
export function count(took, work, where) {
  const was = busy,
    place = there;
  busy = work;
  there = where === null || where in PLACES ? where : 'ashore';
  if (place === null) return;
  if (skip > 0) return void skip--;
  if (!(took > 0)) return;
  for (const b of [day, trial]) {
    if (!b) continue;
    const p = (b.places[place] ??= { n: 0, ms: 0, work: 0, stuck: 0, longest: 0, by: new Uint32Array(MOST + 1) });
    p.n++;
    p.ms += took;
    p.work += was;
    p.by[Math.min(MOST, Math.round(took))]++;
    p.longest = Math.max(p.longest, took);
    if (took <= SLOW) continue;
    p.stuck++;
    b.stalls.push({ place, took: Math.round(took), work: Math.round(was), at: Math.round((performance.now() - b.began) / 1000) });
    if (b.stalls.length > LAST) b.stalls.splice(b.stalls.indexOf(b.stalls.reduce((a, q) => (q.took < a.took ? q : a))), 1); // keep the worst
  }
}
/** Start counting for a test, apart from everything else. */
export const begin = () => ((trial = book()), (skip = 3));
export const end = () => {
  const b = trial;
  trial = null;
  return b && read(b);
};
/** What has been counted since the game was opened. */
export const today = () => read(day);

// The frame that share of all frames were quicker than, in milliseconds.
function quicker(p, share) {
  let n = p.n * share;
  for (let i = 0; i <= MOST; i++) if ((n -= p.by[i]) <= 0) return Math.max(1, i);
  return MOST;
}
function read(b) {
  const rows = Object.keys(PLACES)
    .filter(k => b.places[k]?.n > 20)
    .map(k => {
      const p = b.places[k];
      return { place: k, name: PLACES[k], rate: Math.round((1000 * p.n) / p.ms), low: Math.round(1000 / quicker(p, 0.99)), stuck: p.stuck, longest: Math.round(p.longest), work: +(p.work / p.n).toFixed(1), secs: Math.round(p.ms / 1000) };
    });
  return { rows, stalls: b.stalls, looks: b.looks };
}

// The phone closes a game that takes too much memory, and starts it again from nothing. A mark is kept while the game is in front of
// you and wiped when you leave it, so finding one at the start means it was closed that way.
const HERE = 'cold-launch-here',
  FELL = 'cold-launch-fell';
/** How many times the phone has closed the game under the player. */
export let fell = 0;
const mark = () => {
  try {
    document.hidden ? localStorage.removeItem(HERE) : localStorage.setItem(HERE, 1);
  } catch {}
};
try {
  fell = +localStorage.getItem(FELL) || 0;
  if (localStorage.getItem(HERE)) localStorage.setItem(FELL, ++fell);
} catch {}
mark();
document.addEventListener('visibilitychange', mark);
addEventListener('pagehide', () => {
  try {
    localStorage.removeItem(HERE);
  } catch {}
});

let started = 0;
/** The start screen is up. */
export const up = () => (started = performance.now());
/** What the phone is and how the game started on it: a few short lines. dots: how many the picture has for each point of the screen. */
export function phone(dots, installed) {
  const ua = navigator.userAgent,
    // Safari says 18 or so for the system whatever it is, and the truth after Version.
    what = /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(ua) ? 'Android' : 'Computer',
    version = ua.match(/Version\/([\d.]+)/)?.[1] || ua.match(/(?:Chrome|Firefox)\/(\d+)/)?.[0] || '',
    files = performance.getEntriesByType('resource').filter(r => r.responseEnd <= started);
  return {
    what: [what, version, installed ? 'home screen' : 'browser'].filter(Boolean).join(', '),
    screen: `${screen.width} x ${screen.height} at ${devicePixelRatio}, drawn at ${dots.toFixed(2)}`,
    start: `${(started / 1000).toFixed(1)} s, ${files.length} files, ${(files.reduce((a, r) => a + (r.transferSize || 0), 0) / 1e6).toFixed(1)} MB`,
  };
}
