// The captain and the radar room talking. The words are the campaign's; this decides when each line shows.
import { radio, PEOPLE } from './story.js';
import { game } from './game.js';
import { frame } from './ui.js';
import * as A from './audio.js';
import * as voice from './voice.js';
let queue = [],
  left = 0;
export function hush() {
  queue = [];
  left = 0;
  voice.hush();
  frame.say();
}
// Something happened. detail: { n, target, self } to match lines meant for one leg, one target, or a missile that flies itself.
export function call(event, detail) {
  const lines = radio(game.run.mission, event, game.heard, detail);
  // Stale chatter is worse than none: keep what is showing, then the newest few.
  queue = [...queue, ...lines].slice(-4);
}
export function tick(dt) {
  if ((left -= dt) > 0) return;
  const l = queue.shift();
  if (!l) return frame.say();
  const who = PEOPLE[l.who];
  frame.say(who?.name || l.who, l.say);
  const read = (left = 1.6 + l.say.length * 0.045); // long enough to read it
  voice.say(l).then(secs => {
    // the voice brings its own click. The words stay up until it has finished.
    if (secs) left = Math.max(1.6, secs + 0.5);
    else if (left > read - 1) A.squelch(who?.on === 'net', read - 0.6);
  });
}
