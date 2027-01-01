// The desk reacts to what happens outside: a row of small warning lights above the station, the light of a launch or a bang
// falling across the steel, and the power dipping when she is hit. Made once, and turned by main.js every frame.
//
// The lights are on every station, so you know how she is while you are busy flying. They need some height, so a small phone
// leaves them out (css/alarms.css).
import { LAUNCH, shelled } from '../sim/mission.js';
import { inbound } from '../sim/defence.js';
import { set } from '../settings.js';
import { game } from '../game.js';
import { frame } from '../ui.js';

const LIGHTS = { launch: 'Launch', seen: 'Seen', shore: 'Shore fire', incoming: 'Incoming', damage: 'Damage' },
  TEST = 0.16, // seconds each one is lit, in turn, as you leave port: the lamp test
  CLOSE = 900; // metres. Something this near paints the desk red
const box = frame.el.querySelector('#tell'),
  [glow, red, dark] = frame.el.querySelector('#spill').children;
box.innerHTML = Object.entries(LIGHTS)
  .map(([id, name]) => `<span data-tell="${id}">${name}</span>`)
  .join('');
const lamps = [...box.children];

let run = null,
  test = 0, // seconds left of the lamp test
  blast = 0, // light from a bang in front of you, dying away
  hit = 0, // seconds since she was hit, counting down
  shot = 0, // the same since a shell last came in, near or not
  t = 0;
const put = (e, v) => {
  const s = v < 0.02 ? '0' : v.toFixed(2);
  if (e.style.opacity === s) return;
  e.style.opacity = s;
  e.hidden = s === '0';
};

// Something happened in the mission.
export function hear(e) {
  if (e.on === 'shiphit' || e.on === 'struck') hit = 1.5;
  if (e.on === 'shiphit' || e.on === 'splash') shot = 1.8;
  if (/^(target-hit|hurt|miss)$/.test(e.on) && e.f === game.f) blast = 1;
}
// What each light says: nothing, lit, or red. Red ones flash.
const says = {
  launch: () => run.launches.some(l => l.t > 0) && 'lit',
  seen: () => run.flights.some(f => f.seen) && 'red',
  shore: () => shelled(run) && (shot > 0 ? 'red' : 'lit'),
  incoming: () => inbound(run) && 'red',
  damage: () => (hit > 0 || run.damage.out.length || run.damage.lost !== null) && 'red',
};
// The light of a launch on the desk: a thump as it is thrown out, then the engine.
const engine = l => {
  const out = l.t - LAUNCH.pop,
    lit = l.t - LAUNCH.light;
  if (lit > 0) return Math.max(0, 1 - lit * 0.75) * (0.85 + Math.random() * 0.15);
  return out > 0 ? Math.max(0, 0.45 - out * 1.5) : 0;
};

export function turnAlarms(now, dt) {
  if (!now || now.demo) return;
  if (now !== run) ((run = now), (test = TEST * (lamps.length + 1)), (blast = hit = shot = 0));
  t += dt;
  test -= dt;
  hit = Math.max(0, hit - dt);
  shot = Math.max(0, shot - dt);
  blast = Math.max(0, blast - dt * 1.3);
  lamps.forEach((e, i) => {
    const on = test > 0 ? Math.floor(test / TEST) === i && 'lit' : says[e.dataset.tell]();
    if (e.className !== (on || '')) e.className = on || '';
  });
  const bright = Math.max(blast, ...run.launches.map(engine));
  put(glow, bright * (game.f && !blast ? 0.3 : 1)); // far behind you, if you are flying one
  const near = run.threats.some(q => q.k.hurt && q.d < CLOSE),
    beat = 0.5 + 0.5 * Math.sin(t * 6.3) * set.shake; // once a second
  put(red, Math.max(hit > 0 ? Math.min(1, hit) * 0.9 : 0, near ? 0.45 * beat : 0));
  // The power dips twice, then holds.
  const since = 1.5 - hit;
  put(dark, hit > 0 && (since < 0.14 || (since > 0.3 && since < 0.4)) ? 0.5 * set.shake : 0);
}
