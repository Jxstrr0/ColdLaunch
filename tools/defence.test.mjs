// Checks the ship's guns and what comes at her.  node tools/defence.test.mjs
import { startRun, stepRun, result } from '../src/sim/mission.js';
import { cover, covers } from '../src/sim/cover.js';
import { FITS, GUNS, SAMS } from '../src/data/guns.js';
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
ok(`the crew alone stops most, not all (${got} of 80)`, got > 46 && got < 74);
run = go([]);
sail(run, 6, r => (idle(r), (r.gun.trigger = true)));
ok('holding the trigger overheats the gun', run.gun.fired > 30 && run.gun.fired < 6 * run.gun.kind.rate * 0.95);
run = go([]);
sail(run, 3, r => (idle(r), (r.gun.want.yaw = r.ship.heading + Math.PI)));
ok('the stern mount takes over astern', run.gun.mount === 1);
for (const [n, s] of Object.entries(SHIPS)) if (s.mounts?.length > 1) ok(`${n}: her guns cover the whole way round`, s.mounts.reduce((a, m) => a + (m.arc ?? GUNS[s.gun].arc), 0) > Math.PI + 0.3);
// Swing it all over the place, on a whole ship and on one with a gun out: it must never point through her.
const off = r => Math.abs(Math.atan2(Math.sin(r.gun.yaw - r.ship.heading - r.gun.mounts[r.gun.mount].face), Math.cos(r.gun.yaw - r.ship.heading - r.gun.mounts[r.gun.mount].face)));
for (const out of [null, 0, 1]) {
  run = go([]);
  if (out !== null) run.gun.mounts[out].out = true;
  let far = -9, wrong = 0;
  sail(run, 40, r => (idle(r), (r.gun.want.yaw = r.ship.heading + Math.floor(r.t / 2) * 2.3), (far = Math.max(far, off(r) - r.gun.mounts[r.gun.mount].arc)), r.t > 0.1 && (wrong ||= r.gun.mount === out)));
  ok(`it never aims through the ship (${out === null ? 'both guns' : ['bow', 'stern'][out] + ' gun out'})`, far < 0.01 && !wrong);
}
run = go([low]);
for (const h of run.hatches) h.state = 'empty';
ok('the patrol is not over while something is inbound', (sail(run, 10, idle), !run.done) && (sail(run, 60, idle), run.done));

// Air defence, on a stand-in ship with launchers
SHIPS.cover = { ...SHIPS.boat, sams: [{ x: 10, y: 8, face: 0 }, { x: -10, y: 8, face: Math.PI }], longsams: [{ x: -5, y: 6, z: 1 }] };
const armed = (threats, fit) => startRun({ ...range(threats), ship: 'cover' }, Array(6).fill(BASIC), { fit });
run = armed([low], []);
ok('no fit, no air defence missiles', covers(run) === 0);
run = go([low], {});
ok('no launchers, none either', covers(run) === 0);
for (const [fit, least] of [[['sam1'], 0.88], [['sam1', 'sam2'], 0.94]]) {
  let n = 0, used = 0;
  for (let i = 0; i < 100; i++) (run = armed([low], fit)), (n += count(sail(run, 30), 'stopped')), (used += SAMS.short.rounds + (fit[1] ? SAMS.long.rounds : 0) - covers(run));
  ok(`${fit.join(' and ')} with the crew's gun stops ${n} of 100, using ${(used / 100).toFixed(1)} each`, n >= least * 100 && used < 250);
}
run = armed([low], ['sam1']);
run.cover.free = false;
ev = sail(run, 14, idle);
ok('on hold, none are launched', !count(ev, 'cover'));
ok('until you point one out', cover(run, run.threats[0]) && covers(run) === SAMS.short.rounds - 1 && !cover(run, run.threats[0]));

run = startRun({ ...range([low]), targets: [{ id: 'radar', kind: 'radar', name: 'Far away', must: true, z: 0, L: 14000, seed: 1 }] }, Array(6).fill(BASIC));
sail(run, 1, idle);
ok('one from very far off comes over the horizon', run.threats[0]?.d > 4800 && run.threats[0].d < 5400 && Number.isFinite(run.threats[0].y));

// The campaign: every threat names a real kind, and a site or ship in that mission.
let st = fresh(), n = 0, wrong = [];
for (let m; (m = open(st)); st = record(st, { hit: m.targets.filter(t => t.must).map(t => t.id), hull: 6 }).state)
  for (const w of m.threats || []) n++, (THREATS[w.kind] && (!w.from || m.targets.some(t => t.id === w.from))) || wrong.push(m.id);
ok(`campaign threats are all real (${n})`, n > 0 && !wrong.length);
ok('fits have what a missile part has, and need only real ones', FITS.every(f => f.id && f.name && f.say && f.stage && f.cost >= 0 && f.needs.every(n => FITS.some(o => o.id === n))));
console.log(bad ? `${bad} wrong` : 'All good');
process.exit(bad ? 1 : 0);
