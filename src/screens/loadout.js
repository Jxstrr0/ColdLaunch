// The workshop: what goes in each hatch. Before sailing you fill all of them. At sea you can still refit any missile
// that hasn't been fired, with the clock stopped.
import { PARTS, SLOTS, limit, faults, part, weight } from '../data/weapons.js';
import { canLearn, learn } from '../sim/research.js';
import { reach } from '../sim/flight.js';
import { game, save, keep, go } from '../game.js';
import { $, sheet, on, ashore, km, calm } from '../ui.js';
import { dial } from '../ui/console.js';
import * as A from '../audio.js';
import * as W from '../world/index.js';
import { aroundShip } from '../camera.js';
import { orbit } from '../input.js';
import { hatchBoard } from './missiles.js';
import { openResearch } from './research.js';
import { bridge } from './bridge.js';

let slot = 'head',
  shown = null, // the missile floating over the deck
  sailing = false;
export const loadout = {
  name: 'loadout',
  // back: true when we came from the ship at sea
  enter(back) {
    sailing = !!back;
    game.paused = true;
    if (game.run.hatches[game.hatch].state !== 'ready')
      game.hatch = Math.max(
        0,
        game.run.hatches.findIndex(h => h.state === 'ready'),
      );
    draw();
  },
  leave() {
    shown?.remove();
    shown = null;
  },
  camera(dt, t) {
    aroundShip(1.02 + (calm ? 0 : Math.sin(t * 0.22) * 0.3) + orbit.a, innerWidth >= 900 ? 60 : 76, 23);
    const wide = innerWidth >= 900,
      s = game.run.ship;
    const big = (W.kit.long || 72) / 72; // a bigger ship is seen from further off, so the missile hangs further out and is drawn bigger
    W.from(
      (wide ? 9 : 5) * big,
      (wide ? 19.5 : 17) * Math.sqrt(big) + Math.sin(t * 0.9) * 0.3,
      9 * big,
      shown.group.position,
    );
    shown.group.scale.setScalar(1.7 * big);
    shown.group.rotation.set(0, -s.heading, 0.22);
  },
};
// Parts worth showing: the ones you have, and the ones data alone will buy. The research tree shows the rest.
const choices = s => PARTS[s].filter(p => save.lab.own.includes(p.id) || !canLearn(save.lab, p.id).locked);
// A slot with only one choice isn't a choice. Short hatches only take the short motor.
const slots = h => Object.keys(PARTS).filter(s => choices(s).length > 1 && (s !== 'motor' || h.long));

function draw() {
  const run = game.run,
    h = run.hatches[game.hatch],
    b = h.b,
    kg = weight(b),
    max = limit(b),
    wrong = faults(b, h),
    S = slots(h),
    bad = run.hatches.find(q => q.state === 'ready' && faults(q.b, q).length);
  if (!S.includes(slot)) slot = S[0];
  if (!shown) shown = W.makeMissile(b);
  shown.shape(b);
  shown.burn(0);
  ashore();
  const WORD = { opening: 'Away', empty: 'Gone', loading: 'Loading' };
  sheet(
    `<div class="bench">${hatchBoard(run.hatches, q => ({ on: q === h, off: q.state !== 'ready', kind: q.state !== 'ready' ? q.state : q.long ? 'long' : '', word: WORD[q.state] || km(reach(q.b)) }))}<div class="weight"></div></div>
    <div class="row slots">${S.map(s => `<button class="con-key${s === slot ? ' on' : ''}" data-s="${s}">${SLOTS[s]}<small>${part(s, b[s]).name}</small></button>`).join('')}</div>
    <div class="parts">${choices(slot)
      .map(p => {
        const own = save.lab.own.includes(p.id),
          c = canLearn(save.lab, p.id);
        return `<button class="con-key part${part(slot, b[slot]).id === p.id ? ' on' : ''}" data-p="${p.id}" ${own || c.ok ? '' : 'disabled'}><b>${p.name}</b><small>${p.say}</small><em>${own ? p.kg + ' kg' : c.cost + ' data'}</em></button>`;
      })
      .join('')}</div>
    <div class="con-screen strip"><span>${h.long ? 'Long' : 'Short'} hatch ${h.i + 1}</span>${wrong.length ? `<b class="bad">${wrong[0]}</b>` : bad ? `<b class="bad">Hatch ${bad.i + 1}: ${faults(bad.b, bad)[0]}</b>` : `<b>Flies about ${km(reach(b))}</b>`}</div>`,
    `<button class="con-key" id="same">Copy to all<small>${h.long ? 'long' : 'short'} hatches</small></button><button class="con-key" id="research">Research<small>${save.lab.data} data</small></button>
    <button class="con-key red" id="next" ${bad ? 'disabled' : ''}>${sailing ? 'Back' : 'Sail'}</button>`,
  );
  const top =
    [100, 200, 300, 400, 600, 800, 1200, 2000].find(n => n > max * 1.1) || Math.ceil(max / 1000) * 1200;
  dial($('.weight'), { label: 'Weight', unit: 'kilograms', max: top, big: top / 4, red: max })(
    Math.min(top, kg),
    kg + ' kg',
  );
  on('#research', () => {
    const page = document.body.appendChild(document.createElement('div')),
      done = () => (page.remove(), draw());
    openResearch(page, save.lab, done, () => (keep(), A.good()));
  });
  on('[data-h]', d => {
    game.hatch = +d.h;
    draw();
  });
  on('[data-s]', d => {
    slot = d.s;
    draw();
  });
  on('[data-p]', d => {
    const p = part(slot, d.p);
    if (!save.lab.own.includes(p.id)) learn(save.lab, p.id) && A.good();
    b[slot] = p.id;
    remember();
    draw();
  });
  on('#same', () => {
    for (const q of run.hatches) if (q.long === h.long && q.state === 'ready') q.b = { ...b };
    remember();
    A.good();
    draw();
  });
  on('#next', () => go(bridge));
}
function remember() {
  save.load = game.run.hatches.map(h => ({ ...h.b }));
  keep();
}
