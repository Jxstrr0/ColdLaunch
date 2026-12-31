// Between acts, years go by. She sails off, the desk goes dark, and the lamps come up on the next one.
import { PEOPLE, open } from '../story.js';
import { save, keep, go, game } from '../game.js';
import { $, frame, sheet, on } from '../ui.js';
import { aroundShip } from '../camera.js';
import { orbit } from '../input.js';
import * as A from '../audio.js';
import { adrift } from './adrift.js';
import { port } from './port.js';

const LONG = 6; // seconds of the old ship going away
let t = 0,
  part = 0, // 0 the old ship, 1 in the dark, 2 the new one
  next = null;
export const leap = {
  name: 'port',
  enter() {
    next = open(save.story);
    const was = open({ ...save.story, at: save.story.at - 1 });
    t = part = 0;
    frame.era = next.act.n - 1;
    frame.status.innerHTML = '';
    adrift(was.ship, 'dusk', 'moderate');
    frame.over.append(Object.assign(document.createElement('div'), { id: 'leap', innerHTML: '<b></b>' }));
    $('#leap b').textContent = next.act.later;
    sheet(
      `<h1 class="con-plate">${was.act.title}</h1><div class="con-screen leapt"></div>`,
      '<button class="con-key red" id="next">Go on</button>',
    );
    on('#next', dark);
    frame.el.classList.add('unlit');
    A.clunk();
  },
  leave() {
    $('#leap').remove();
    frame.el.classList.remove('unlit');
    game.paused = true;
  },
  frame(dt) {
    t += dt;
    $('#leap').classList.toggle('told', part < 2 && t > 1.2);
    if (part === 0 && t > LONG) dark();
  },
  camera() {
    if (part < 2)
      aroundShip(Math.PI - 0.35 + orbit.a, 60 + t * t * 5, 9 + t * 1.5); // left behind, astern
    else aroundShip(0.55 + t * 0.03 + orbit.a, 52 + 16 * Math.min(1, t / 9), 6 + Math.min(5, t * 0.5));
  },
};
// The window goes black while the ship and the desk are changed over.
async function dark() {
  if (part) return light(true);
  part = 1;
  $('#leap').className = 'told black';
  const go = ++turn;
  await new Promise(r => setTimeout(r, 900));
  if (go === turn) light();
}
let turn = 0;
async function light(now) {
  if (part === 2) return;
  part = 2;
  turn++;
  const { act } = next,
    box = $('#leap');
  frame.era = act.n;
  sheet(
    `<h1 class="con-plate">Act ${act.n}, ${act.title}</h1><div class="con-screen">${act.opens}</div>`,
    '<button class="con-key red" id="next">Go aboard</button>',
  );
  on('#next', () => {
    save.story.act = act.n; // seen
    keep();
    go(port);
  });
  t = 0;
  await adrift(next.ship, next.light, next.sea);
  if (!box.isConnected) return; // gone aboard already
  t = 0;
  box.className = '';
  box.innerHTML = '';
  frame.el.classList.remove('unlit');
  A.clunk();
  A.tube(true);
}
