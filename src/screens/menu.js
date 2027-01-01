// Stopping the clock: the Menu plate, or Escape. The world holds still beside it. Your orders, the settings, and the way out.
import { makeGauges } from '../ui/gauges.js';
import { game, screen, go } from '../game.js';
import { $, frame, on, onMenu, late } from '../ui.js';
import { letGo } from '../input.js';
import * as A from '../audio.js';
import { turnHome } from '../sim/mission.js';
import { bridge } from './bridge.js';
import { port } from './port.js';
import { title } from './title.js';
import { settings } from './settings.js';
import { howTo } from './handbook.js';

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
  game.held = true;
  letGo();
  A.air(0, 0);
  first();
}
// What you were sent to do, and how it stands. On a few patrols you were told to shoot at something that doesn't have to go.
function orders(run) {
  const must = run.sites.filter(m => (run.mission.hold ? m.ordered : m.must) && !m.hidden),
    left = run.hatches.filter(h => h.state === 'ready').length;
  return `<div class="con-screen facts"><span>Patrol</span><b>${run.mission.title}</b>${must.map(m => `<span>${m.name}</span><b>${m.dead ? 'Destroyed' : 'Still standing'}</b>`).join('')}
    <span>Hatches ready</span><b>${left} of ${run.hatches.length}</b></div>`;
}
function first() {
  const { run } = game,
    out = run?.t > 0 && !run.done, // on patrol, so leaving gives it up
    early = out && screen.desk && !run.mission.hold && run.home === null && run.damage.lost === null; // she could turn for home now, done or not
  const box = frame.menu(
    `<div class="body"><h1 class="con-plate">Paused</h1>${out ? orders(run) : ''}
      <div class="row"><button class="con-key" id="mn-set">Settings</button><button class="con-key" id="mn-photo">Photo mode</button><button class="con-key" id="mn-how">How to play</button></div>
      <div class="row">${out ? '<button class="con-key" id="mn-again">Start again<small>From the briefing</small></button>' : ''}${early ? '<button class="con-key" id="mn-home">Head home<small>As things stand</small></button>' : ''}<button class="con-key" id="mn-title">Title screen<small>${out ? 'Gives up this patrol' : 'Your story is saved'}</small></button></div></div>
    <div class="keys"><button class="con-key red" id="mn-on">Carry on</button></div>`,
  );
  box.firstChild.after(gauges);
  on('#mn-on', close, box);
  on('#mn-set', () => settings(frame.menu(' '), first), box);
  on('#mn-photo', () => late($('#mn-photo'), import('../photo.js'), q => q.openPhoto(first)), box);
  on('#mn-how', () => on('#mn-back', first, frame.menu(`<div class="body">${howTo()}</div><div class="keys"><button class="con-key red" id="mn-back">Back</button></div>`)), box);
  const leave = to => () => (close(), frame.plan(false), $('#plan').replaceChildren(), go(to)),
    ask = '<b>Give up this patrol?</b><small>Press again</small>';
  if (!out) return on('#mn-title', leave(title), box);
  if (early) sure($('#mn-home'), '<b>Leave the job undone?</b><small>Press again</small>', () => (close(), turnHome(run), screen !== bridge && go(bridge))); // from a card, back to the ship to watch her turn
  sure($('#mn-again'), ask, leave(port));
  sure($('#mn-title'), ask, leave(title));
}
onMenu(open);
// Put the phone away in the middle of a patrol and it is waiting, stopped, when you come back.
document.addEventListener('visibilitychange', () => document.hidden && screen.desk && open());
