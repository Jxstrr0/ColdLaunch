// Stopping the clock: the Menu plate, or Escape. The world holds still beside it. Also the settings, which the title screen
// shows on a card of its own.
import { set, change } from '../settings.js';
import { counter } from '../ui/console.js';
import { makeGauges } from '../ui/gauges.js';
import { game, screen, go } from '../game.js';
import { $, frame, on, onMenu } from '../ui.js';
import { letGo } from '../input.js';
import * as A from '../audio.js';
import { port } from './port.js';
import { title } from './title.js';

// Each fader: its setting, its name, and how a number from 0 to 10 becomes the setting.
const FADERS = [
  ['sound', 'Sound', n => n / 10, v => v * 10],
  ['voices', 'Voices', n => n / 10, v => v * 10],
  ['steer', 'Steering', n => 2 ** (n / 5 - 1), v => (Math.log2(v) + 1) * 5], // 5 is as it was made, 10 twice as quick
  ['shake', 'Shaking', n => n / 10, v => v * 10],
];
export const faders = () => `<div class="faders">${FADERS.map(
  ([k, label]) =>
    `<label for="set-${k}">${label}</label><input class="con-fader" type="range" id="set-${k}" min="0" max="10" step="1"><span></span>`,
).join('')}</div>
  <button class="con-key" id="set-words"><i class="con-bat"></i><b>Words on screen</b><small></small></button>`;
export function wire(root) {
  for (const [k, , to, from] of FADERS) {
    const f = root.querySelector('#set-' + k),
      wheels = counter(f.nextElementSibling, 2);
    f.value = Math.round(from(set[k]));
    wheels(+f.value);
    f.style.setProperty('--at', f.value / 10);
    f.oninput = () => {
      A.wake();
      change(k, to(+f.value));
      f.style.setProperty('--at', f.value / 10);
      wheels(+f.value);
      A.tick();
    };
  }
  const words = root.querySelector('#set-words'),
    draw = () => {
      words.firstChild.classList.toggle('up', set.words);
      words.lastChild.textContent = set.words ? 'What the crew says is written out' : 'Voices only';
      words.setAttribute('aria-pressed', set.words);
    };
  words.onclick = () => (change('words', !set.words), draw());
  draw();
}
// A key that asks once more before it does something you can't take back.
export function sure(key, again, fn) {
  const was = key.innerHTML;
  let left = 0;
  key.onclick = () => {
    if (left) return (clearTimeout(left), fn());
    key.innerHTML = again;
    key.classList.add('red');
    left = setTimeout(() => ((left = 0), (key.innerHTML = was), key.classList.remove('red')), 3500);
  };
}

const gauges = makeGauges();
export function close() {
  if (!game.held) return;
  game.held = false;
  frame.menu('');
}
export function open() {
  if (game.held || screen === title) return;
  const out = game.run?.t > 0 && !game.run.done; // on patrol, so leaving gives it up
  game.held = true;
  letGo();
  A.air(0, 0);
  const box = frame.menu(
    `<div class="body"><h1 class="con-plate">Paused</h1>${faders()}
      <div class="row">${out ? '<button class="con-key" id="mn-again">Start again<small>From the briefing</small></button>' : ''}<button class="con-key" id="mn-title">Title screen<small>${out ? 'Gives up this patrol' : 'Your story is saved'}</small></button></div></div>
    <div class="keys"><button class="con-key red" id="mn-on">Carry on</button></div>`,
  );
  box.firstChild.after(gauges);
  wire(box);
  on('#mn-on', close, box);
  const leave = to => () => (close(), frame.plan(false), $('#plan').replaceChildren(), go(to)),
    ask = '<b>Give up this patrol?</b><small>Press again</small>';
  if (!out) return on('#mn-title', leave(title), box);
  sure($('#mn-again'), ask, leave(port));
  sure($('#mn-title'), ask, leave(title));
}
onMenu(open);
// Put the phone away in the middle of a patrol and it is waiting, stopped, when you come back.
document.addEventListener('visibilitychange', () => document.hidden && screen.desk && open());
