// The bridge: everything you do at sea, on one screen. The window shows the 3D world, and the desk under it holds one
// station at a time: missiles, flying one, the gun, or the tracking plot. The ship sails on whichever you are at.
//
// While missiles are steered by hand, a launch leads straight to the flying station. A missile that flies itself never takes
// the window: it is a line on the plot, and the small monitor shows its last seconds.
import { fire, known, range, turnHome, LAUNCH } from '../sim/mission.js';
import { inbound } from '../sim/defence.js';
import { mend } from '../sim/damage.js';
import { lineTo, reach } from '../sim/flight.js';
import { searching } from '../sim/guidance.js';
import { faults, is, stageOf } from '../data/weapons.js';
import { game, go } from '../game.js';
import { frame, km, plates, sheet } from '../ui.js';
import { makeMonitor } from '../ui/monitor.js';
import * as alarms from '../ui/alarms.js';
import * as A from '../audio.js';
import * as hud from '../hud.js';
import { cam, aroundShip, offTheBow, chase, nose, behind, follow } from '../camera.js';
import { orbit, letGo, dive, extra, steerOn } from '../input.js';
import { rollOf, thrown, catchUp } from '../show.js';
import * as W from '../world/index.js';
import { makeGunStation } from './gun.js';
import { missileStation } from './missiles.js';
import { pilotStation } from './pilot.js';
import { trackStation } from './track.js';
import { makeGuide } from './guide.js';
import { openChart } from './chart.js';
import { loadout } from './loadout.js';
import { after, asked } from './after.js';
import * as teach from '../teach.js';

const LAST = 6, // seconds before the end that the monitor comes on
  BLAST = 0.9; // seconds it keeps filming after
// Does this missile need your hands on it?
const hands = f => f.stage === 1 || !!f.taken;
// About to arrive, so worth watching.
const close = f => Math.min(lineTo(f).d, searching(f) ? Math.hypot(f.plan.dest.x - f.x, f.plan.dest.z - f.z) : 1e9) < f.v * LAST;
// Nothing needs you for now, so time can run fast. A planned missile on its long way over the sea needs nobody.
const quiet = () =>
  !run.launches.length && !inbound(run) && !run.damage.out.length && !run.flights.some(f => f.stage < 3 || f.dive || close(f));

export const tv = makeMonitor(frame);
let run = null, // the mission these stations were set up for
  missiles,
  track,
  guide,
  view = 'ship', // ship, or along the gun
  first = 0, // the missile to go to once this salvo is away
  salvo = false,
  gone = 0, // seconds left of watching the last one go
  t = 0, // seconds since the salvo began
  wait = 0,
  watched = null, // on the monitor
  ended = 0, // seconds since that one ended
  charting = null, // the target on the chart, while it is out
  drawn = '';

const handsOff = () => {
  letGo();
  hud.eyes(null);
  A.air(0, 0.1);
};
const goTo = id => frame.show(id);
const rooms = {
  missiles: frame.add('missiles', 'Missiles', { desk: 352, open: () => ((game.f = null), change()) }),
  fly: frame.add('fly', 'Fly', {
    desk: 272,
    open() {
      const f = game.f || run.flights.find(hands) || run.flights[0];
      if (!f) return goTo('missiles');
      game.f = f;
      letGo();
      catchUp(f);
      behind(f);
      change();
    },
    close: handsOff,
  }),
  gun: frame.add('gun', 'Gun', {
    desk: 306,
    open() {
      game.f = null;
      view = 'gun';
      frame.over.classList.add('aim');
      gun.open(run);
      gun.look('gun');
      change();
    },
    close() {
      view = 'ship';
      frame.over.classList.remove('aim');
      gun.close();
    },
    alert: () => gun.alert(run),
  }),
  track: frame.add('track', 'Track', { desk: 340, open: () => ((game.f = null), change()) }),
};
const over = Object.assign(document.createElement('div'), { id: 'guide' });
frame.over.append(over);
export const gun = makeGunStation(rooms.gun, { view: frame.over });
const pilot = pilotStation(rooms.fly, { dive, use: extra });
steerOn(rooms.fly.querySelector('.ps-dials')); // your thumb can steer from down here too

export const bridge = {
  // What the rest of the game calls it: 'fly' means the thumb is steering.
  get name() {
    return frame.now === 'fly' ? 'fly' : frame.now === 'gun' ? 'gun' : salvo ? 'launch' : 'deck';
  },
  desk: true,
  enter(f) {
    sheet('');
    W.leave(); // out of the home port, if that is where she was
    Object.assign(game, { paused: false, f: null });
    if (run !== game.run) (setUp(), teach.look(run, null, 'missiles'));
    salvo = run.launches.length > 0; // you may have left while one was still on its way out
    drawn = '';
    missiles.draw();
    if (!f) return frame.now === 'missiles' ? change() : goTo('missiles');
    frame.show(null);
    game.f = f;
    goTo('fly');
  },
  leave() {
    game.fast = false;
    putAway();
    tv.hide();
    hud.tags([]);
    frame.looks([]);
    if (frame.now === 'gun') frame.show(null);
    handsOff(); // the dials stay, stopped at the last reading
  },
  frame(dt) {
    t += dt;
    // A hand-flown missile that ends in front of you gets its moment, and then the reason why.
    if (frame.now === 'fly' && game.f?.end) return (pilot.tick(game.f), go(after, game.f));
    if (game.f?.end) ((game.f = null), change()); // at once, or you would see the ship through its eye for a moment
    if (salvo && !run.launches.length) landed();
    guide.tick(game.f);
    if (game.f) (hud.tick(game.f), pilot.tick(game.f));
    game.struck = Math.max(0, (game.struck || 0) - dt);
    monitor(dt);
    missiles.launching(dt);
    if (frame.now === 'track') track.draw(watched);
    if ((wait -= dt) > 0) return;
    wait = 0.2;
    if (charting?.dead || run.home !== null) putAway(); // nothing left to draw a route to
    choose();
    teach.look(run, game.f, frame.now);
    missiles.draw();
    if (frame.now !== 'track') track.draw(watched);
    frame.tick();
    bar();
  },
  camera(dt, T) {
    const f = game.f;
    if (f) game.nose ? nose(f, rollOf(f)) : chase(f, rollOf(f), dt);
    else if (view === 'gun') gun.frame(dt, cam);
    else {
      if (frame.now === 'gun') gun.frame(dt, cam);
      // and a moment more, to see the last one off
      if (run.launches.length) gone = 1.8;
      else gone -= dt;
      if (gone > 0) offTheBow(t, cam, thrown());
      // Look over the ship at the coast, whichever way she is heading.
      else aroundShip(Math.PI + 0.45 - run.ship.heading + orbit.a, 62, 17);
      hud.tags(known(run), game.target);
    }
    if (f || view === 'gun') hud.tags([]);
    if (tv.on) watched ? follow(watched, tv.cam, dt) : offTheBow(T, tv.cam, thrown());
  },
};

function setUp() {
  run = game.run;
  frame.show(null);
  view = 'ship';
  watched = null;
  choose();
  missiles = missileStation(rooms.missiles, run, {
    fire: shoot,
    route,
    refit: () => go(loadout, true),
    why,
    home: () => turnHome(run),
  });
  track = trackStation(rooms.track, run, { watch, why });
  guide = makeGuide(over, { run, watch, screen: hud.at });
  frame.el.querySelector('#ask').replaceChildren(over.querySelector('.gd-ask'));
}
// Keep a live target and a loaded hatch picked. It only moves on to something you were sent to destroy: anything else is for
// you to pick, because it may be a friend.
function choose() {
  const sites = known(run);
  if (!game.target || game.target.dead || !sites.includes(game.target))
    game.target = sites.find(m => m.must && !m.dead) || (sites.includes(game.target) ? game.target : sites.find(m => m.must) || sites[0]);
  if (run.hatches[game.hatch].state !== 'ready') {
    const was = run.hatches[game.hatch].b.frame,
      left = run.hatches.filter(h => h.state === 'ready'),
      // the same missile again, if there is one, or else one that gets there
      next = left.find(h => h.b.frame === was) || left.find(h => reach(h.b) >= range(run, game.target)) || left[0];
    if (next) game.hatch = next.i;
  }
  if (!quiet()) game.fast = false;
}

function shoot(i, m, plan) {
  if (!fire(run, i, m, plan)) return false;
  if (!salvo) ((salvo = true), (first = run.shots.length), (t = 0));
  game.f = null;
  change();
  return true;
}
// Why one that failed did, and then back to where you were.
function why(f) {
  const at = frame.now;
  go(asked, { f, back: () => (go(bridge), goTo(at)) });
}
// Draw the route first. Missiles with the same brain can share it, so several can go at once.
function route(i, m) {
  const b = run.hatches[i].b,
    unlike = h => Object.keys(b).filter(k => h.b[k] !== b[k]).length,
    // The one you picked goes first, then the ones most like it, so concrete doesn't get a light warhead by surprise.
    // Asked again when you fire, because a hit can break a hatch while you draw.
    ready = () =>
      run.hatches
        .filter(h => h.state === 'ready' && h.b.brain === b.brain && !faults(h.b, h).length)
        .sort((p, q) => (q.i === i) - (p.i === i) || unlike(p) - unlike(q));
  if (is('brain', b.brain) === 'pack' && ready().length > 1) teach.teach('pack');
  teach.teach('route'); // this one is said first
  charting = m;
  openChart(frame.plan(true), { run, site: m, build: b, most: ready().length }, (plan, n) => {
    putAway();
    if (plan) for (const h of ready().slice(0, n)) shoot(h.i, m, plan);
    missiles.draw();
  });
}
// Close the chart, whoever asks. It lies over everything, so nothing else may start while it is out.
function putAway() {
  if (!charting) return;
  charting = null;
  frame.plan(false).innerHTML = '';
}
// Everything that happens in the mission, for the gun and for missiles that ask something.
export function hear(e) {
  alarms.hear(e);
  gun.on(e);
  guide?.hear(e);
}
// Every launch is away. Go and fly the first one, if it needs flying and you are still here.
function landed() {
  salvo = false;
  const f = run.shots.slice(first).find(f => !f.end && hands(f));
  if (f && frame.now === 'missiles') ((game.f = f), goTo('fly'));
  else change();
}

// The keys along the bottom of the window.
function look(id) {
  A.wake();
  A.tick();
  if (id === 'gun' || (id === 'ship' && frame.now === 'gun')) {
    view = id;
    gun.look(id === 'gun' ? 'gun' : 'outside');
    return change();
  }
  if (id === 'next') return watch(another());
  if (id === 'ship') return frame.now === 'fly' ? goTo('missiles') : ((game.f = null), change());
  game.nose = id === 'sensor';
  // Pressed during a launch, it goes straight to the missile.
  const l = run.launches[0];
  if (!run.flights.length && l) return void (l.t = Math.max(l.t, LAUNCH.clear));
  watch(game.f || run.flights[0]);
}
// The next missile that needs your hands, after the one you are flying.
function another() {
  const mine = run.flights.filter(f => hands(f) && !f.end),
    i = mine.indexOf(game.f);
  return i < 0 || mine.length < 2 ? null : mine[(i + 1) % mine.length];
}
function watch(f) {
  if (!f) return;
  const same = f === game.f;
  game.f = f;
  if (hands(f) && frame.now !== 'fly') goTo('fly');
  else if (!same || !game.nose) (catchUp(f), behind(f));
  change();
}
// Redraw the view keys when what you can look at has changed.
function change() {
  const up = run.flights.length || run.launches.length,
    lit = view === 'gun' ? 'gun' : !game.f ? 'ship' : game.nose ? 'sensor' : 'missile',
    list =
      frame.now === 'gun'
        ? [
            ['gun', 'Along the gun'],
            ['ship', 'Ship'],
          ]
        : up
          ? [
              ['ship', 'Ship'],
              ['missile', 'Missile'],
              ['sensor', 'Sensor'],
              ...(another() ? [['next', 'Go to ' + another().n]] : []),
            ]
          : [];
  frame.looks(list, lit, look);
  hud.eyes(game.f);
  frame.tab('fly', {
    off: !run.flights.length,
    gone: !run.hatches.some(h => h.state !== 'empty' && stageOf(h.b) === 1) && !run.flights.some(f => hands(f) || f.uses), // flares and the kick are set off there, whoever is flying
  });
  frame.tab('gun', { gone: !run.gun.mounts.length });
  frame.tab('track', { gone: !run.hatches.some(h => stageOf(h.b) > 1) });
}

// The small screen in the corner. While you fly, it shows the ship whenever something happens there. While you do anything
// else, it shows the last seconds of whichever missile is about to arrive.
function monitor(dt) {
  if (watched?.end) {
    // Let the blast fill the picture first, then say what it was. The next one in doesn't wait for long.
    ended += dt;
    if (!watched.told && ended > BLAST)
      (tv.stamp(/hit|hurt|fooled/.test(watched.end) ? 'Hit' : watched.why.short, /hit|hurt/.test(watched.end)),
        (watched.told = true));
    if (tv.on && !(ended > BLAST + 0.7 && run.flights.some(close))) return;
    watched = null;
  }
  ended = 0;
  if (game.f) {
    watched = null;
    const busy =
      run.launches.some(l => l.t > 0) || game.struck > 0 || run.threats.some(q => q.k.hurt && q.d < 700);
    return busy ? tv.show('Ship', () => look('ship')) : tv.hide();
  }
  if (watched && !run.flights.includes(watched)) watched = null;
  watched ||= run.flights.find(close) || null;
  if (watched)
    tv.show(`Hatch ${watched.hatch + 1}${frame.era > 1 ? ', ' + km(lineTo(watched).d) : ''}`, () => watch(watched));
  else tv.hide();
}

// The plates along the top.
function bar() {
  const { out } = run.damage,
    busy = !quiet() || run.home !== null,
    now = [
      run.hull,
      busy,
      game.fast,
      run.flights.length,
      run.launches.length > 0,
      run.flights.some(hands),
      salvo,
      out.length > 0,
    ].join();
  if (now === drawn) return mending(out);
  drawn = now;
  plates(
    `<span class="con-plate${run.hull < 3 ? ' bad' : ''}">Hull ${Math.max(0, run.hull)} of ${run.kit.hull}</span>${out.length ? '<button class="con-plate bad" id="mend"><span></span></button>' : ''}`,
    busy
      ? []
      : [['fast', game.fast ? 'Normal speed' : 'Speed up', () => ((game.fast = !game.fast), (wait = 0))]],
  );
  mending(out);
  change();
}
// What the crew is repairing, and for how much longer. Tap it to send them to the next broken thing instead.
function mending([o, ...more]) {
  const b = frame.status.querySelector('#mend');
  if (!b || !o) return;
  const s = Math.ceil(o.left);
  b.firstChild.textContent = `${o.name}: ${s} s${more.length ? `, +${more.length}` : ''}`;
  b.setAttribute('aria-label', `Repairing: ${o.name}, ${s} seconds.${more.length ? ` ${more.length} more to do. Tap for the next one` : ''}`);
  b.onclick = () => (A.tick(), mend(run, run.damage.out.at(-1)), (wait = 0));
}
