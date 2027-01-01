// The workshop: what goes in each hatch. Before sailing you fill all of them. At sea you can still refit any missile
// that hasn't been fired, with the clock stopped.
import * as T from 'three';
import { isBig, SLOTS, kit, limit, faults, part, stageOf, suited, weight } from '../data/weapons.js';
import { canLearn, learn } from '../sim/research.js';
import { reach } from '../sim/flight.js';
import { startDefence } from '../sim/defence.js';
import { game, save, keep, go } from '../game.js';
import { $, frame, sheet, on, ashore, km, calm } from '../ui.js';
import { dial } from '../ui/console.js';
import * as A from '../audio.js';
import * as voice from '../voice.js';
import * as W from '../world/index.js';
import { lamp } from '../world/smoke.js';
import { aroundShip, cam } from '../camera.js';
import { orbit } from '../input.js';
import { hatchBoard } from './missiles.js';
import { visitLab } from './lab.js';
import { bridge } from './bridge.js';
import { people } from '../story.js';
import { lesson } from '../teach.js';

// Which end of the missile each slot is on. The workshop brings that end closer, so you see the part you picked.
const END = { head: 1, eye: 1, motor: -1, fins: -1, gadget: 0, brain: 0 },
  AWAY = 15, // metres from the camera to the missile
  V = new T.Vector3();
let slot = 'head',
  shown = null, // the missile floating over the deck
  near = null, // how the picture is framed: { end, close, apart }, each easing to where the slot wants it
  open = 1, // how far its wings and fins are out
  sailing = false,
  hint = null; // the part to point out
export const loadout = {
  name: 'loadout',
  // back: true when we came from the ship at sea, or the part that would have helped the last shot: { slot, part, hatch }
  enter(back) {
    sailing = !!back;
    hint = back?.part || null;
    // An autopilot nobody has fitted is worth more than the first look round.
    const idle = save.lab.own.includes(kit(save.lab.side).brain[1].id) && !game.run.hatches.some(h => stageOf(h.b) > 1);
    let l = idle && lesson('auto');
    if (l) slot = 'brain';
    else l = lesson('parts');
    if (l) frame.say(people()[l.who].name, l.say), voice.say(l); // over the picture, to leave the card its room
    game.paused = true;
    if (game.run.hatches[game.hatch].state !== 'ready')
      game.hatch = Math.max(
        0,
        game.run.hatches.findIndex(h => h.state === 'ready'),
      );
    if (hint) ((slot = back.slot), (game.hatch = back.hatch));
    draw();
  },
  leave() {
    frame.say();
    voice.hush();
    shown?.remove();
    shown = near = null;
  },
  camera(dt, t) {
    aroundShip(1.02 + (calm ? 0 : Math.sin(t * 0.22) * 0.3) + orbit.a, 64, 20);
    // Hang the missile between you and the ship, side on, turning a little so you see all of it. Dragging turns it too.
    const g = shown.group,
      side = Math.atan2(W.from(3, 9, 0, V).z - cam.position.z, V.x - cam.position.x) + Math.PI / 2,
      end = END[slot],
      want = { end: end || 0, close: end == null ? 0 : 1, apart: slot === 'motor' ? 1.5 : 0 };
    near ||= { ...want };
    for (const k in want) near[k] += (want[k] - near[k]) * (calm ? 1 : 1 - Math.exp(-5 * dt));
    open = calm ? 1 : Math.min(1, open + dt / 1.1);
    const back = shown.spread(open, near.apart),
      long = shown.nose - shown.foot + near.apart,
      tall = 2 * AWAY * Math.tan((cam.fov * Math.PI) / 360), // what the window takes in, that far away
      wide = Math.min(tall * cam.aspect * 0.7, tall * 1.5), // how long a missile looks right in it
      size = (wide / long) * (1 + 0.6 * near.close),
      half = (wide / size) * 0.44, // how much of it fits on each side of the middle
      mid = (shown.nose + shown.foot) / 2,
      ends = near.end > 0 ? shown.nose - half : back - near.apart + half * 0.5;
    g.scale.setScalar(size);
    g.position.copy(V).sub(cam.position).setLength(AWAY).add(cam.position);
    g.position.y += (frame.talking ? -0.06 : 0.07) * tall + Math.sin(t * 0.9) * 0.15;
    g.rotation.set(0, -side + (calm ? 0.3 : 0.38 * Math.sin(t * 0.4)) * (1 - 0.5 * Math.abs(near.end)) - near.end * 0.5 + orbit.a * 2, 0.14);
    g.traverse(o => (o.castShadow = false)); // it isn't really there, so nothing on the sea
    V.set(7, 9, 2).applyQuaternion(cam.quaternion).add(cam.position);
    lamp(V.x, V.y, V.z, 3, 24, 0, '#fff0dc'); // a work light over your shoulder, or a low sun leaves it black
    g.translateX(-(mid + (ends - mid) * Math.abs(near.end)) * size);
  },
};
// Parts worth showing: the ones you have, and the ones data alone will buy, if they go in this hatch and on this missile.
// The research tree shows the rest.
const goes = (s, p, h) =>
  s === 'frame' ? p.hatch === 'any' || h[p.hatch] : !p.fits || p.fits.includes(h.b.frame);
const choices = (s, h) =>
  kit(save.lab.side)[s].filter(p => goes(s, p, h) && (save.lab.own.includes(p.id) || !canLearn(save.lab, p.id).locked));
// A slot with only one choice isn't a choice. Short hatches only take the short motor.
const slots = h => Object.keys(SLOTS).filter(s => choices(s, h).length > 1 && (s !== 'motor' || h.long));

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
  const was = $('#sheet .body')?.scrollTop || 0;
  const WORD = { opening: 'Away', empty: 'Gone', loading: 'Loading' };
  sheet(
    `<div class="bench">${hatchBoard(run.hatches, q => ({ on: q === h, off: q.state !== 'ready', kind: q.state !== 'ready' ? q.state : q.big ? 'long big' : q.long ? 'long' : '', word: WORD[q.state] || (faults(q.b, q).length ? 'Heavy' : km(reach(q.b))) }))}<div class="weight"></div></div>
    <div class="row slots">${S.map(s => `<button class="con-key${s === slot ? ' on' : ''}" data-s="${s}">${SLOTS[s]}<small>${part(s, b[s]).name}</small></button>`).join('')}</div>
    <div class="parts">${choices(slot, h)
      .map(p => {
        const own = save.lab.own.includes(p.id),
          c = canLearn(save.lab, p.id);
        return `<button class="con-key part${part(slot, b[slot]).id === p.id ? ' on' : p.id === hint ? ' teach' : ''}" data-p="${p.id}" ${own || c.ok ? '' : 'disabled'}><b>${p.name}</b><small>${p.say}</small><em>${own ? (slot === 'frame' ? `Lifts ${p.limit} kg` : p.kg + ' kg') : c.cost + ' data'}</em></button>`;
      })
      .join('')}</div>
    <div class="con-screen strip"><span>${h.big ? 'Big' : h.long ? 'Long' : 'Short'} hatch ${h.i + 1}</span>${wrong.length ? `<b class="bad">${wrong[0]}</b>` : bad ? `<b class="bad">Hatch ${bad.i + 1}: ${faults(bad.b, bad)[0]}</b>` : `<b>Flies about ${km(reach(b))}</b>`}</div>`,
    `<button class="con-key" id="same">Copy to all<small>${isBig(b) && h.big ? 'big' : h.long ? 'long' : 'short'} hatches</small></button><button class="con-key" id="research">Research<small>${save.lab.data} data</small></button>
    <button class="con-key red" id="next" ${bad ? 'disabled' : ''}>${sailing ? 'Back' : 'Sail'}${bad ? `<small>Hatch ${bad.i + 1}: ${faults(bad.b, bad)[0]}</small>` : ''}</button>`,
  );
  $('#sheet .body').scrollTop = was;
  const top =
    [100, 200, 300, 400, 600, 800, 1200, 2000].find(n => n > max * 1.1) || Math.ceil(max / 1000) * 1200;
  dial($('.weight'), { label: 'Weight', unit: 'kilograms', max: top, big: top / 4, red: max })(
    Math.min(top, kg),
    kg + ' kg',
  );
  on('#research', () => visitLab(draw));
  on('[data-h]', d => {
    game.hatch = +d.h;
    draw();
  });
  on('[data-s]', d => {
    slot = d.s;
    draw();
    // On a short screen, bring what you can choose from into view.
    const body = $('#sheet .body'),
      row = $('.slots');
    if ($('.parts').getBoundingClientRect().bottom > body.getBoundingClientRect().bottom)
      body.scrollTop = row.offsetTop - body.offsetTop - 4;
  });
  on('[data-p]', d => {
    const p = part(slot, d.p);
    if (!save.lab.own.includes(p.id)) learn(save.lab, p.id) && A.good();
    if (!save.lab.own.includes(p.id)) return draw();
    b[slot] = p.id;
    if (slot === 'frame' || slot === 'fins') open = 0; // show how it unfolds
    Object.assign(b, suited(b)); // a new missile can't carry everything the old one did
    remember();
    draw();
  });
  on('#same', () => {
    for (const q of run.hatches) if (q.long === h.long && q.state === 'ready' && goes('frame', part('frame', b.frame), q)) q.b = { ...b };
    remember();
    A.good();
    draw();
  });
  on('#next', () => {
    if (sailing) go(bridge);
    else setSail();
  });
}
// Leave port. Anything new for the ship is fitted first.
export function setSail() {
  game.run.fit = [...save.lab.own];
  startDefence(game.run);
  go(bridge);
}
function remember() {
  save.load = game.run.hatches.map(h => ({ ...h.b }));
  keep();
}
