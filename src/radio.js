// The captain and the radar room talking. The words are the campaign's; this decides when each line shows.
import { radio, PEOPLE } from './story.js';
import { game } from './game.js';
import { $ } from './ui.js';
import * as A from './audio.js';
let queue = [],
  left = 0;
export function hush() {
  queue = [];
  left = 0;
  $('#radio').className = '';
}
// Something happened. detail: { leg, target } to match lines meant for one leg or one target.
export function call(event, detail) {
  const lines = radio(game.run.mission, event, game.heard, detail);
  // Stale chatter is worse than none: keep what is showing, then the newest few.
  queue = [...queue, ...lines].slice(-4);
}
export function tick(dt) {
  if ((left -= dt) > 0) return;
  const l = queue.shift(),
    box = $('#radio');
  if (!l) return void (box.className = '');
  const who = PEOPLE[l.who];
  box.innerHTML = '<b></b><span></span>';
  box.firstChild.textContent = who?.name || l.who;
  box.lastChild.textContent = l.say;
  box.className = 'show';
  left = 1.6 + l.say.length * 0.045;
  A.squelch(who?.on === 'net');
}
