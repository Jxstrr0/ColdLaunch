// The first thing you see: her at sea, rolling along, and every so often a hatch pops and a missile goes.
import { fresh, open, before, acts, closing } from '../story.js';
import { placed } from '../data/places.js';
import { fire } from '../sim/mission.js';
import { newLab } from '../sim/research.js';
import { save, keep, game, go, play, endReplay } from '../game.js';
import { NAMES } from '../../campaign/names.js';
import { $, frame, sheet, on } from '../ui.js';
import { aroundShip, shift } from '../camera.js';
import { orbit } from '../input.js';
import * as W from '../world/index.js';
import * as show from '../show.js';
import { adrift } from './adrift.js';
import { port } from './port.js';
import { sure } from './menu.js';
import { settings } from './settings.js';
import { howTo, credits } from './handbook.js';
import { canFill, filled, fill, onFill } from '../app.js';

const GRADE = { won: 'Job done', part: 'Half the job', lost: 'Not done' },
  EVERY = 13; // seconds between launches
const red = (label, id = 'next') => `<button class="con-key red" id="${id}">${label}</button>`;
let t = 0,
  wait = 0;

export const title = {
  name: 'title',
  enter() {
    endReplay();
    const m = open(save.story) || open({ ...save.story, at: save.story.at - 1 });
    frame.era = m.act.n;
    adrift(m.ship, m.light, m.sea);
    for (const h of game.run.hatches) W.loadMissile(h.b.frame);
    t = 0;
    wait = 5;
    frame.status.innerHTML = '';
    frame.over.append(name());
    front();
  },
  leave() {
    $('#name').remove();
    full(false);
    shift();
    for (const f of game.run.flights) show.forget(f);
    game.paused = true;
  },
  frame(dt) {
    t += dt;
    const run = game.run;
    // Gone into the haze. It never lands anywhere.
    for (let i = run.flights.length; i--;)
      if (run.flights[i].t > 11) (show.forget(run.flights[i]), run.flights.splice(i, 1));
    if ((wait -= dt) > 0) return;
    wait = EVERY;
    const left = run.hatches.filter(h => h.state === 'ready');
    if (!left.length) return run.hatches.forEach(h => (h.state = 'ready')); // the lids come down, and she starts over
    fire(run, left[(Math.random() * left.length) | 0].i, run.sites[0]);
  },
  camera() {
    // On the start screen she keeps clear of the words: above them on a phone, and to their right on anything wider.
    const { w, h } = frame.size(),
      tall = w < h;
    wide ? shift(tall ? 0 : 0.17, tall ? -0.1 : 0) : shift();
    aroundShip(0.75 + Math.sin(t * 0.045) * 0.5 + orbit.a, 60, 8 + Math.sin(t * 0.07) * 2);
  },
};
// Her name, painted on and knocked about like everything else aboard.
function name() {
  const h = document.createElement('h1');
  h.id = 'name';
  h.setAttribute('aria-label', 'Cold Launch');
  h.innerHTML = `<svg viewBox="0 0 300 172" aria-hidden="true"><filter id="chips" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".09 .12" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 11.6"/><feComposite in="SourceGraphic" operator="in"/></filter>
    <g filter="url(#chips)" fill="#efe6cd"><text x="2" y="80" textLength="296" lengthAdjust="spacingAndGlyphs">COLD</text><text x="2" y="165" textLength="296" lengthAdjust="spacingAndGlyphs">LAUNCH</text></g></svg>`;
  return h;
}

const SIDES = { red: 'East', blue: 'West' };
const reached = () => Math.max(save.story.at, save.old?.at || 0);
// The story as it stood when mission n opened, whichever time round you sailed it.
const then = n => before(n < save.story.at ? save.story : save.old, n);

// The start screen: the sea fills the window, with her name over it and the way in underneath. Everything else opens on the card.
let wide = false; // the sea has the whole window
function full(on) {
  wide = on;
  frame.el.classList.toggle('front', on);
}
const card = (html, keys) => (full(false), sheet(html, keys));
const key = (id, label) => `<button class="con-key" id="${id}">${label}</button>`;
function front() {
  const m = open(save.story),
    due = closing(save.story),
    more = due || (m && placed(m)),
    begun = reached() > 0,
    all = acts(save.story.side).flatMap(a => a.missions).length;
  sheet(
    `<div class="facts now">${
      due
        ? `<span>The act is over</span><b>${due.title}</b>`
        : more
        ? `<span>Act ${m.act.n}, ${m.act.title}</span><b>${m.title}</b><span>${NAMES[m.ship]}</span><b>${begun ? `Patrol ${save.story.at + 1} of ${all}` : 'Your first patrol'}</b>`
        : `<span>The story</span><b>Told to the end</b>`
    }</div>
    <div class="row sides" role="group" aria-label="Side">${Object.keys(SIDES).map(s => `<button class="con-key${s === save.story.side ? ' on' : ''}" data-side="${s}" aria-pressed="${s === save.story.side}">${SIDES[s]}</button>`).join('')}</div>
    ${begun ? `<div class="row">${key('t-list', 'Patrols')}${key('t-new', 'New story')}</div>` : ''}
    <div class="row">${key('t-set', 'Settings')}${key('t-how', 'How to play')}${key('t-who', 'Credits')}${canFill ? key('t-fill', filled() ? 'Window' : 'Full screen') : ''}</div>`,
    more ? red(begun ? 'Carry on' : 'Go aboard') : red('New story'),
  );
  full(true);
  on('#next', () => (more ? go(port) : again()));
  on('#t-new', again);
  on('[data-side]', d => d.side !== save.story.side && cross(d.side));
  on('#t-list', () => missions());
  on('#t-set', () => (card(' '), settings($('#sheet'), () => go(title), true)));
  on('#t-how', () => read(howTo()));
  on('#t-who', () => read(credits()));
  on('#t-fill', () => fill());
}
onFill(() => $('#t-fill') && ($('#t-fill').textContent = filled() ? 'Window' : 'Full screen'));
function read(html) {
  card(html, red('Back'));
  on('#next', front);
}
// To the other side. The first time West, a word of warning: it gives away some of what the East finds out.
function cross(side) {
  const over = () => (play(side), go(title));
  if (side === 'red' || save.away[side] || reached() >= acts('red').flatMap(a => a.missions).length) return over();
  card(
    `<h1 class="con-plate">The Western side</h1><div class="con-screen">The same war, from the other bridge. You are the weapons officer for Commander ${NAMES.blueFull}, with her ship, her missiles and a story of its own.</div>
    <p class="slip">It tells you some things the East only finds out later, so the East is best sailed first. Your Eastern story waits where you left it.</p>`,
    `<button class="con-key" id="t-stay">Stay East</button>${red('Go West')}`,
  );
  on('#t-stay', front);
  on('#next', over);
}
// From the first mission. What you sailed before stays on the list.
function again() {
  card(
    `<h1 class="con-plate">New story</h1><div class="con-screen">You start again from the first patrol, and can choose differently. The patrols you have sailed stay on the list.</div>
    <div class="row"><button class="con-key" id="t-keep">Keep my parts<small>${save.lab.data ? `And ${save.lab.data} data` : 'All you have built so far'}</small></button><button class="con-key" id="t-bare">Start with nothing<small>Learn it all again</small></button></div>`,
    red('Back'),
  );
  const start = () => {
    if (save.story.at >= (save.old?.at || 0)) save.old = save.story;
    save.story = fresh(save.story.side);
    keep();
    go(port);
  };
  on('#t-keep', start);
  sure($('#t-bare'), '<b>Lose every part?</b><small>Press again</small>', () => {
    save.lab = newLab(save.story.side);
    save.load = [];
    save.flown = 0;
    save.told = []; // the crew explains everything once more
    start();
  });
  on('#next', front);
}
// Every mission sailed so far, act by act. The rest are only counted.
function missions() {
  const all = acts(save.story.side);
  let n = 0;
  card(
    `<h1 class="con-plate">Patrols</h1>${all
      .map((a, i) => {
        const keys = a.missions
          .map(() => n++)
          .filter(k => k < reached())
          .map(k => {
            const m = open(then(k)),
              log = (k < save.story.at ? save.story : save.old).log[k];
            return `<button class="con-key" data-m="${k}"><b>${k + 1}. ${m.title}</b><small>${GRADE[log?.grade] || 'Sailed'}</small></button>`;
          });
        return keys.length
          ? `<h2>Act ${i + 1}, ${a.title}</h2><div class="sailed">${keys.join('')}</div>`
          : '';
      })
      .join('')}<p>${n > reached() ? `${n - reached()} still ahead of you.` : ''}</p>`,
    red('Back'),
  );
  on('[data-m]', d => one(+d.m));
  on('#next', front);
}
function one(n) {
  const m = open(then(n));
  card(
    `<h1 class="con-plate">${m.title}</h1><p class="where">${m.brief.place}</p><div class="con-screen">${m.brief.lines[0].say}</div>
    <p class="slip">Sail it again with the parts you have now. Your story stays as it is.</p>
    <div class="row"><button class="con-key" id="t-back">Back</button><button class="con-key" id="t-turn">Turn the story back<small>Go on from here</small></button></div>`,
    red('Sail it again'),
  );
  on('#t-back', missions);
  sure($('#t-turn'), '<b>Forget what came after?</b><small>Press again</small>', () => {
    const to = then(n);
    if (save.story.at >= (save.old?.at || 0)) save.old = save.story;
    save.story = { ...to, closed: n }; // you have been past the act's ending already
    keep();
    go(port);
  });
  on('#next', () => {
    game.replay = then(n);
    save.stash = save.load; // the other ship's hatches, kept safe until you are back
    keep();
    go(port);
  });
}
