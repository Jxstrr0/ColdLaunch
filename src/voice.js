// The crew's recorded voices. Each line of the story has its own recording, named by clip() in campaign/campaign.js.
// They are kept end to end in one file for each mission: assets/voices/index.json says which file and how long each is,
// and tools/voice-pack.mjs makes them. A line with no recording is only shown.
import { onAir, clip, people } from './story.js';
import { onScreen } from './game.js';
import * as A from './audio.js';

const load = async (file, as) => {
  const r = await fetch(new URL('../assets/voices/' + file, import.meta.url));
  if (!r.ok) throw Error(file + ' ' + r.status);
  return r[as]();
};
let list = null; // a promise of: clip name -> [pack, where it starts, where it ends]
const where = () =>
  (list ??= load('index.json', 'json').then(
    packs => {
      const all = new Map();
      for (const [pack, clips] of Object.entries(packs)) {
        let from = 0;
        for (const [name, size] of clips) all.set(name, [pack, from, (from += size)]);
      }
      return all;
    },
    () => ((list = null), new Map()), // no signal: try again next time
  ));
const packs = new Map(); // pack -> a promise of its bytes, or of null
function open(pack) {
  if (!packs.has(pack))
    packs.set(
      pack,
      load(`pack-${pack}.mp3`, 'arrayBuffer').catch(() => (packs.delete(pack), null)),
    );
  return packs.get(pack);
}
async function get(line) {
  if (line.quiet) return null; // never recorded
  const at = (await where()).get(clip(line)),
    all = at && (await open(at[0]));
  return all ? all.slice(at[1], at[2]) : null;
}
// Fetch what might be said on this mission, one file after another, and let go of the last one's.
let fetching = null;
export async function ready(mission) {
  fetching = mission;
  const all = await where(),
    need = new Set(onAir(mission).flatMap(l => all.get(clip(l))?.[0] ?? []));
  if (fetching !== mission) return;
  for (const p of packs.keys()) if (!need.has(p)) packs.delete(p);
  for (const p of need) {
    if (fetching !== mission) return;
    await open(p);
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
  const net = people()[line.who]?.on === 'net',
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
