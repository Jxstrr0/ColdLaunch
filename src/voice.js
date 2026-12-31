// The crew's recorded voices. Each line of the story has its own small file in assets/voices, named by clip() in
// campaign/campaign.js. A line with no recording is only shown.
import { onAir, clip, PEOPLE } from './story.js';
import { onScreen } from './game.js';
import * as A from './audio.js';

const files = new Map(); // name -> a promise of its bytes, or of null
function get(line) {
  if (line.quiet) return Promise.resolve(null); // never recorded
  const n = clip(line);
  if (!files.has(n))
    files.set(
      n,
      fetch(new URL(`../assets/voices/${n}.mp3`, import.meta.url))
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .catch(() => (files.delete(n), null)), // no signal: try again next time
    );
  return files.get(n);
}
// Fetch what might be said on this mission, one after another, and let go of the last one's.
let fetching = null;
export async function ready(mission) {
  fetching = mission;
  const need = onAir(mission),
    keep = new Set(need.map(clip));
  for (const n of files.keys()) if (!keep.has(n)) files.delete(n);
  for (const l of need) {
    if (fetching !== mission) return;
    await get(l);
  }
}

let turn = 0, // goes up when somebody new talks, so whoever was about to knows to stop
  now = null, // what is playing
  card = [], // the lines on the card
  reading = false; // and whether they are being read out
export function hush() {
  turn++;
  now?.stop();
  now = null;
  if (reading) light(-1);
  reading = false;
}
async function start(line, my) {
  const net = PEOPLE[line.who]?.on === 'net',
    bytes = await get(line),
    b = bytes && (await A.decode(bytes));
  if (!b || my !== turn) return null;
  now = A.speak(b, net);
  A.squelch(net, b.duration);
  return b.duration;
}
/** One line on the radio. Gives back how many seconds it lasts, or null if there is nothing to hear. */
export function say(line) {
  hush();
  return start(line, turn);
}
/** Read a card's lines out in order, lighting each one. It waits for the first tap, because browsers do. */
export async function read(lines, from = 0) {
  hush();
  card = lines;
  reading = true;
  const my = turn;
  lines.slice(from).forEach(get);
  for (let i = from; i < lines.length; i++) {
    await A.awake();
    if (my !== turn) return;
    if (await start(lines[i], my)) {
      light(i);
      await now.done;
    }
    if (my !== turn) return;
    light(-1);
    await new Promise(f => setTimeout(f, 300));
  }
  if (my === turn) reading = false;
}
const shown = () => [...document.querySelectorAll('#sheet .talk p')],
  light = n => shown().forEach((p, i) => p.classList.toggle('on', i === n));
// Tap a line to hear it again, and the ones after it.
addEventListener('click', e => {
  const p = e.target.closest?.('#sheet .talk p');
  if (p && card.length) read(card, shown().indexOf(p));
});
// Leaving the card stops the reading. Lines on the radio carry on from screen to screen.
onScreen(() => reading && hush());
