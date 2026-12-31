// Checks the ship's guns and what comes at her.  node tools/defence.test.mjs
import { startRun, stepRun, result } from '../src/sim/mission.js';
import { nearest, leadOn } from '../src/sim/defence.js';
import { SHIPS } from '../src/data/ships.js';
import { THREATS } from '../src/data/threats.js';
import { BASIC } from '../src/data/weapons.js';
import { fresh, open, record } from '../campaign/campaign.js';
import { range } from './range-mission.js';
let sd = 5, bad = 0;
Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // the same dice every time
const ok = (name, v) => (v || bad++, console.log(v ? 'ok   ' : 'BAD  ', name));
const low = { on: 'start', from: 'radar', kind: 'skimmer' };
// Sail for s seconds, calling each(run) every step. Returns every event that happened.
function sail(run, s, each = () => {}) {
  const all = [];
  for (let t = 0; t < s && !run.done; t += 1 / 30) each(run), stepRun(run, 1 / 30, null, null), all.push(...run.ev.splice(0));
  return all;
}
const go = (threats, m = {}) => startRun({ ...range(threats), ...m }, Array(6).fill(BASIC)),
  count = (ev, on) => ev.filter(e => e.on === on).length,
  idle = run => ((run.gun.manned = true), (run.gun.trigger = false));

let run = go([low]), ev = sail(run, 40, idle);
ok('a missile nobody shoots at hits once and costs 2 of the hull', count(ev, 'incoming') === 1 && count(ev, 'struck') === 1 && run.hull === SHIPS.boat.hull - 2);
run = go([{ ...low, delay: 5 }]);
run.sites[0].dead = true;
ok('a destroyed site never launches', count(sail(run, 40, idle), 'incoming') === 0);
run = go([{ ...low, on: 'leg', n: 2 }]);
ok('it waits for its leg', count(sail(run, 20), 'incoming') === 0 && count(sail(run, 40), 'incoming') === 1);
run = go([{ on: 'start', kind: 'drone' }]);
ev = sail(run, 60, idle);
ok('a practice drone does no harm and leaves', count(ev, 'drone') === 1 && !run.threats.length && run.hull === SHIPS.boat.hull);
run = go([low]);
const aim = r => {
  idle(r);
  const q = nearest(r);
  if (q) Object.assign(r.gun.want, leadOn(r, q)), (r.gun.trigger = q.d < 700);
};
ev = sail(run, 40, aim);
ok('a well aimed gun stops it, and the result says so', count(ev, 'stopped') === 1 && run.hull === SHIPS.boat.hull && result(run).stopped === 1);
let got = 0;
for (let i = 0; i < 80; i++) got += count(sail(go([low]), 30), 'stopped');
ok(`the crew alone stops some, not most (${got} of 80)`, got > 16 && got < 44);
run = go([]);
sail(run, 6, r => (idle(r), (r.gun.trigger = true)));
ok('holding the trigger overheats the gun', run.gun.fired > 30 && run.gun.fired < 6 * run.gun.kind.rate * 0.95);
run = go([]);
sail(run, 3, r => (idle(r), (r.gun.want.yaw = r.ship.heading + Math.PI)));
ok('the stern mount takes over astern', run.gun.mount === 1);
run = go([low]);
for (const h of run.hatches) h.state = 'empty';
ok('the patrol is not over while something is inbound', (sail(run, 10, idle), !run.done) && (sail(run, 60, idle), run.done));

// The campaign: every threat names a real kind, and a site or ship in that mission.
let st = fresh(), n = 0, wrong = [];
for (let m; (m = open(st)); st = record(st, { hit: m.targets.filter(t => t.must).map(t => t.id), hull: 6 }).state)
  for (const w of m.threats || []) n++, (THREATS[w.kind] && (!w.from || m.targets.some(t => t.id === w.from))) || wrong.push(m.id);
ok(`campaign threats are all real (${n})`, n > 0 && !wrong.length);
console.log(bad ? `${bad} wrong` : 'All good');
process.exit(bad ? 1 : 0);
