// The captain and the radar room talking. The words are the campaign's; this decides when each line shows.
import { radio, people } from './story.js';
import { game } from './game.js';
import { frame } from './ui.js';
import * as A from './audio.js';
import * as voice from './voice.js';
import { set } from './settings.js';
let lines = [],
  left = 0,
  lit = null; // the key they are talking about
export function hush() {
  lines = [];
  left = 0;
  voice.hush();
  glow();
  frame.say();
}
// Something happened. detail: { n, target, self } to match lines meant for one leg, one target, or a missile that flies itself.
export function call(event, detail) {
  const now = radio(game.run.mission, event, game.heard, detail);
  if (event !== 'launch') lines.push(...now);
  // Stale chatter is worse than none: keep what is showing, then the newest few. A lesson always gets its turn.
  lines = lines.filter((l, i) => l.key !== undefined || i >= lines.length - 4);
  if (event !== 'launch') return;
  // What is said over a launch can't wait. Whatever they were asking for has just been done, too.
  lines.unshift(...now);
  if (lit) left = 0;
}
// One of the crew's lessons, ahead of any chatter. key: what should glow while it is said, or null.
export const queue = l => lines.unshift(l);
function glow(key) {
  if (lit !== key) document.querySelector('.teach')?.classList.remove('teach');
  if ((lit = key)) document.querySelector(key)?.classList.add('teach');
}
export function tick(dt) {
  if ((left -= dt) > 0) return lit && glow(lit); // again, in case the key was drawn anew
  const l = lines.shift();
  glow(l?.key);
  if (!l) return frame.say();
  const who = people()[l.who];
  // With words turned off, only what nobody can hear is written out.
  const write = () => frame.say(who?.name || l.who, l.say),
    heard = !set.words && !l.quiet && A.on && set.voices > 0;
  heard ? frame.say() : write();
  const read = (left = 1.6 + l.say.length * 0.045); // long enough to read it
  voice.say(l).then(secs => {
    if (!secs && heard) write();
    // the voice brings its own click. The words stay up until it has finished.
    if (secs) left = Math.max(1.6, secs + 0.5);
    else if (left > read - 1) A.squelch(who?.on === 'net', read - 0.6);
  });
}
