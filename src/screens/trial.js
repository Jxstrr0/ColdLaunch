// The speed report, and the speed test: one short sea battle, the same on every phone, at the full picture. It ends by drawing
// the heaviest scene over and over in each frame, to see how much more the phone could carry.
import { go, game } from '../game.js';
import { $, frame, sheet } from '../ui.js';
import { R, offTheBow, aroundShip, behind, chase, circle, feel } from '../camera.js';
import { pin } from '../quality.js';
import { startRun, fire } from '../sim/mission.js';
import { basic } from '../data/weapons.js';
import { spot } from '../sim/land.js';
import { installed } from '../app.js';
import * as W from '../world/index.js';
import * as show from '../show.js';
import * as speed from '../speed.js';
import { title } from './title.js';

const SHIP = 7, // seconds of each part
  LAUNCH = 7,
  FLY = 9,
  HIT = 7,
  MORE = 2.2, // and for each time it is drawn again
  MOST = 6; // times over
let t = 0,
  on = false, // the sea battle is under way
  part = '',
  over = 1, // times over the picture is drawn
  spare = null, // { over, rate } for the last time that was still smooth
  base = 0, // pictures a second before any of that
  n = 0,
  since = 0,
  from = 0,
  f = null,
  turn = 0;

export const trial = {
  name: 'trial',
  awake: true, // nobody touches the phone
  get place() {
    return part === 'more' ? null : on ? part : '';
  },
  get over() {
    return over;
  },
  async enter() {
    const my = ++turn;
    (on = false), (t = 0), (part = 'deck'), (over = 1), (spare = null), (f = null);
    frame.status.innerHTML = '';
    frame.over.append(Object.assign(document.createElement('p'), { id: 'trial', className: 'con-plate', textContent: 'Getting ready' }));
    sheet('<h1 class="con-plate">Speed test</h1><div class="con-screen">The same sea battle every time, for about 45 seconds. Leave the phone be until it is over.</div>', '<button class="con-key" id="stop">Stop</button>');
    $('#stop').onclick = () => go(title);
    pin('full');
    await battle();
    await new Promise(done => setTimeout(done, 1500)); // the last pictures are handed to the graphics chip
    if (my !== turn) return;
    speed.begin();
    on = true;
  },
  leave() {
    turn++;
    on = false;
    over = 1;
    pin();
    speed.end();
    $('#trial')?.remove();
    for (const q of game.run.flights) show.forget(q);
    game.paused = true;
  },
  frame(dt) {
    const { run } = game,
      [goal] = run.sites;
    for (const q of run.flights) {
      q.hp = 99; // nothing stops it, so every test is the same
      if (Math.hypot(q.x - goal.L, q.z - goal.z) < 260) q.gone = true;
    }
    for (const q of run.flights.filter(q => q.gone)) show.forget(q);
    run.flights = run.flights.filter(q => !q.gone);
    if (!on) return;
    t += dt;
    if (part === 'deck' && t > SHIP) {
      part = 'launch';
      for (const i of [0, 1, 2]) fire(run, i, goal);
    } else if (part === 'launch' && t > SHIP + LAUNCH && run.flights[0]) {
      part = 'fly';
      behind((f = game.f = run.flights[0]));
    } else if (part === 'fly' && (t > SHIP + LAUNCH + FLY || !run.flights.includes(f))) {
      part = 'after';
      for (const q of run.flights) show.forget(q);
      run.flights = [];
      game.f = null;
      from = t;
      bang();
    } else if (part === 'after' && t > from + HIT) {
      part = 'more';
      base = 0;
      again();
    } else if (part === 'more') {
      // By the real clock, as the game's own runs slow when pictures take long.
      const now = performance.now() / 1000;
      if (!since && t - from > 0.5) (since = now), (n = 0); // the first moments are the change itself
      else n++;
      if (since && now - since > MORE) {
        const rate = Math.round(n / (now - since));
        base ||= rate;
        if (rate > base * 0.9) spare = { over, rate };
        if (rate <= base * 0.9 || over === MOST) return done();
        over++;
        again();
      }
    }
    $('#trial').textContent = { deck: 'On the ship', launch: 'Launch', fly: 'Flying', after: 'A hit', more: over > 1 ? `Drawn ${over} times over` : 'Drawn once' }[part];
  },
  camera(dt, T) {
    const { run } = game;
    if (part === 'launch') offTheBow(t - SHIP, undefined, show.thrown());
    else if (part === 'fly') chase(f, show.rollOf(f), dt);
    else if (part === 'after' || part === 'more') circle({ end: 'hit', m: run.sites[0] }, t - from, 6);
    else aroundShip(Math.PI + 0.45 - run.ship.heading, 62, 17);
  },
};
function again() {
  from = t;
  since = 0;
  bang();
}
function bang() {
  const [x, y, z] = spot(game.run.sites[0]);
  W.blast(x, y + 6, z, 1.9);
  feel.quake = 1;
}
// The cruiser in a storm, close to a defended coast.
async function battle() {
  const mission = {
      ship: 'cruiser', side: 'red', light: 'storm', sea: 'heavy', radio: [], threats: [], route: [[-300, -500], [-300, 1e5]],
      targets: [
        { id: 'a', kind: 'radar', name: '', must: true, L: 1900, seed: 1.9, radar: { r: 3200 }, guns: 0.8 },
        { id: 'b', kind: 'bunker', name: '', z: 700, L: 2000, seed: 3.3, armour: 2, guns: 0.7 },
      ],
    }, // prettier-ignore
    b = { ...basic('red'), brain: 'auto', eye: 'sharp' },
    run = startRun(mission, Array.from({ length: 12 }, () => b));
  run.demo = true; // nobody talks, and nothing counts
  Object.assign(game, { run, paused: false, fast: false, f: null, nose: false, target: null });
  show.open(run);
  W.leave();
  W.setWeather({ light: 'storm', sea: 'heavy' }, 0);
  await Promise.all([W.setShip('cruiser'), W.loadMissile(b.frame), W.shoreReady, W.landReady, W.ready]);
}
function done() {
  const got = speed.end(),
    extra = spare,
    dots = R.getPixelRatio();
  on = false;
  over = 1;
  pin();
  sheet('<h1 class="con-plate">Speed test</h1><div class="set-page"></div>', '<button class="con-key red" id="stop">Done</button>');
  $('#stop').onclick = () => go(title);
  $('#trial').remove();
  game.paused = true;
  fill($('#sheet .set-page'), got, { test: true, extra, base, dots });
}

// ---- The report

const key = (label, small, act) => {
  const b = Object.assign(document.createElement('button'), { className: 'con-key', innerHTML: `${label}<small>${small}</small>` });
  b.onclick = () => act(b);
  return b;
};
/** From the settings: what has been counted since the game was opened. ashore: the test can be run from here. */
export function reportPage(page, ashore, back) {
  page.replaceChildren();
  fill(page, speed.today(), {});
  page.lastChild.append(ashore ? key('Speed test', '45 seconds', () => go(trial)) : key('Back', 'To the picture', back));
  if (ashore) return;
  page.append(Object.assign(document.createElement('p'), { className: 'slip', textContent: 'There is a 45 second speed test too, in the settings on the title screen.' }));
}
function verdict({ rows, stalls }) {
  const at = rows.filter(r => r.place !== 'ashore');
  if (!at.length) return 'Nothing counted at sea yet. Play a little, then look again.';
  const top = Math.max(...rows.map(r => r.rate)),
    slow = at.filter(r => r.rate < top * 0.9);
  return (
    (slow.length ? `Slows down here: ${slow.map(r => r.name.toLowerCase()).join(', ')}.` : 'Steady everywhere.') +
    (stalls.length ? ` The longest stutter was ${(Math.max(...stalls.map(q => q.took)) / 1000).toFixed(2)} s.` : ' No stutters.')
  );
}
function fill(page, got, { test = false, extra = null, base = 0, dots = R.getPixelRatio() }) {
  const p = speed.phone(dots, installed),
    room = !test ? '' : extra ? (extra.over === MOST ? `Could draw it ${MOST} times over and more.` : extra.over > 1 ? `Could draw it ${extra.over} times over.` : 'Nothing to spare in the heaviest scene.') : '',
    more = [
      p.what,
      p.screen,
      `Picture: ${test ? 'full, for the test' : got.looks.join(', then ')}`,
      `Ready in ${p.start}`,
      ...(speed.fell ? [`Closed by the phone: ${speed.fell}`] : []),
    ];
  const box = Object.assign(document.createElement('div'), { className: 'con-screen' });
  box.innerHTML = `<p><b>${verdict(got)}</b> ${room}</p>
    ${got.rows.length ? `<div class="speed"><small>Pictures a second</small><small>Usual</small><small>Worst</small><small>Stutters</small>${got.rows.map(r => `<span>${r.name}</span><b>${r.rate}</b><b>${r.low}</b><b>${r.stuck}</b>`).join('')}</div>` : ''}
    <p class="speed-more">${more.join('<br>')}</p>`;
  const row = Object.assign(document.createElement('div'), { className: 'row' });
  row.append(
    key('Copy it', 'As text, to send on', async b => {
      const text = [
        `Cold Launch ${test ? 'speed test' : 'speed report'}`,
        ...more,
        ...got.rows.map(r => `${r.name}: ${r.rate} a second, worst ${r.low}, ${r.stuck} stutters, longest ${r.longest} ms, game busy ${r.work} ms, over ${r.secs} s`),
        ...(test ? [`Times over: ${extra?.over || 0} of ${MOST}, from ${base} a second`] : []),
        ...got.stalls.map(q => `Stutter: ${q.took} ms (busy ${q.work}) at ${q.at} s, ${speed.PLACES[q.place]}`),
      ].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        b.lastChild.textContent = 'Copied. Paste it in the chat';
      } catch {
        b.lastChild.textContent = 'Not allowed here. Take a screenshot';
      }
    }),
  );
  page.append(box, row);
}
