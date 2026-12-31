// Checks what hits do to your own ship.  node tools/damage.test.mjs
import { startRun, stepRun, result, fire } from '../src/sim/mission.js';
import { hit, mend, isOut } from '../src/sim/damage.js';
import { BASIC } from '../src/data/weapons.js';
import { grade } from '../campaign/campaign.js';
import { range } from './range-mission.js';
let sd = 9, bad = 0;
Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // the same dice every time
const ok = (name, v) => (v || bad++, console.log(v ? 'ok   ' : 'BAD  ', name));
const go = () => startRun(range([]), Array(6).fill(BASIC)),
  shell = run => hit(run, 1, { x: -20 + Math.random() * 40, z: Math.random() * 8 - 4 }, false),
  missile = run => hit(run, 2, { x: 5, z: 6, y: 4 }, true);
function sail(run, s) {
  const all = [];
  for (let t = 0; t < s && !run.done; t += 1 / 30) stepRun(run, 1 / 30, null, null), all.push(...run.ev.splice(0));
  return all;
}
let run = go(), home = false;
for (let i = 0; i < 20; i++) home = shell(run) || home;
ok('shells alone never sink her, but they do send her home', run.hull === 1 && run.damage.lost === null && home && run.beaten);
ok('she always keeps a hatch that works', run.hatches.some(h => h.state === 'ready'));

run = go();
run.hatches.slice(1).forEach(h => (h.state = 'empty'));
for (let i = 0; i < 5; i++) shell(run);
ok('the last hatch is never knocked out', run.hatches[0].state === 'ready');

run = go();
for (let i = 0; i < 40 && !(run.damage.out.length > 1); i++) (run.hull = 6), missile(run);
const [first, second] = run.damage.out, was = second.left;
sail(run, 1);
ok('one thing is repaired at a time', first.left < first.need && second.left === was);
mend(run, second);
sail(run, 1);
ok('the crew goes where you send it', second.left < was && run.damage.out[0] === second);
run.hatches.forEach(h => h.state === 'out' && ok('a broken hatch will not fire', !fire(run, h.i, run.sites[0])));
const ev = sail(run, 400);
ok('everything is working again in the end', ev.filter(e => e.on === 'fixed').length >= 2 && !run.damage.out.length && !run.gun.mounts.some(m => m.out) && !run.hatches.some(h => h.state === 'out') && !isOut(run, 'radar'));

run = go();
run.hull = 6;
missile(run), missile(run);
sail(run, 20);
ok('she slows down and leans to the side she was hit on', run.damage.pace < 0.75 && run.damage.lean > 0.02 && run.damage.lean < 0.175);
run.sites.forEach(m => (m.dead = true));
missile(run);
ok('a missile can sink her', run.hull === 0 && run.damage.lost === 0);
sail(run, 60);
const r = result(run);
ok('then it is over, and it can not be a win', run.done && run.sunk && r.sunk && grade(run.mission, r.hit) === 'lost');
ok('a new mission starts whole', (run = go()).hull === 6 && !run.damage.hits.length && !run.gun.mounts.some(m => m.out));
console.log(bad ? `${bad} BAD` : 'All good');
