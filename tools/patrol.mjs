// A computer weapons officer sails a whole mission many times, to check it can be won and isn't a gift.
// node tools/patrol.mjs [tries] [mission number, 1 to 5] [facts]
import { open, fresh, grade } from '../campaign/campaign.js';
import { placed } from '../src/data/places.js';
import { startRun, stepRun, fire, range, ready, known, result } from '../src/sim/mission.js';
import { reach, lineTo } from '../src/sim/flight.js';
import { floorAt } from '../src/sim/land.js';
import { planFor } from '../src/sim/guidance.js';
import { nudge, extras } from './tree.mjs';
import { BASIC, faults } from '../src/data/weapons.js';
const TRIES = +process.argv[2] || 40,
  AT = (+process.argv[3] || 1) - 1,
  FACTS = process.argv[4]?.split(' ') ?? ['gannet', 'harrow', 'sallow', 'lantern', 'cutler'].slice(0, AT); // the story so far, all won
// Each plan: a build for open targets and one for concrete, how much of its reach to use before firing, how to fly
// (none is hands off, mix is low for open targets and from the top for concrete), and how many in the air at once.
const L = { ...BASIC },
  H = { ...BASIC, head: 'heavy' },
  extra = gadget => ({ open: { ...L, gadget }, hard: { ...H, gadget }, when: 0.97, how: 'mix' });
const PLANS = {
  'never fires': { open: L, hard: L, when: 0 },
  'hands off, starter parts': { open: L, hard: L, when: 0.97, how: 'none' },
  'low, starter parts': { open: L, hard: L, when: 0.97, how: 'low' },
  'top, starter parts': { open: L, hard: L, when: 0.97, how: 'top' },
  'low light, then heavy from the top': { open: L, hard: H, when: 0.97, how: 'mix' },
  'same, two at once': { open: L, hard: H, when: 0.97, how: 'mix', most: 2 },
  'same, but fires late': { open: L, hard: H, when: 0.7, how: 'mix' },
  'ground hugger': extra('hug'),
  'decoys': extra('decoy'),
  'kick': extra('kick'),
  'kick and big fins': { open: { ...L, gadget: 'kick', fins: 'big' }, hard: { ...H, gadget: 'kick' }, when: 0.97, how: 'mix' },
  'decoys, everything from the top': { ...extra('decoy'), how: 'top' },
  'autopilot, two at once': { open: { ...L, brain: 'auto', gadget: 'hug' }, hard: { ...H, brain: 'auto' }, when: 0.97, how: 'mix', most: 2 },
  'autopilot and kick, two at once': { open: { ...L, brain: 'auto', gadget: 'kick' }, hard: { ...H, brain: 'auto' }, when: 0.97, how: 'mix', most: 2 },
  'autopilot, hugger and sharp camera, three at once': { open: { ...L, brain: 'auto', eye: 'sharp', gadget: 'hug' }, hard: { ...H, brain: 'auto', eye: 'sharp' }, when: 0.97, how: 'mix', most: 3 },
};
// Too heavy to fly? Leave out the extra, then the good camera.
const light = b => [{}, { gadget: 'none' }, { gadget: 'none', eye: 'old' }].map(q => ({ ...b, ...q })).find(b => !faults(b).length);
// The long hatches carry the build for the target that matters most, the short ones the build for anything in the open.
const loads = (p, mission) => {
  const hard = mission.targets.some(t => t.must && t.armour),
    open = mission.targets.some(t => !t.armour);
  return [0, 1, 2, 3, 4, 5].map(i => light({ ...(i < 4 ? (open ? p.open : p.hard) : hard ? p.hard : p.open), motor: i < 4 ? 'std' : 'long' }));
};
function thumb(f, how) {
  if (f.stage > 1) return nudge(f);
  const low = how === 'low' || (how === 'mix' && !f.m.armour),
    T = lineTo(f);
  if (how === 'none') return (f.dive ||= T.flat < 300), { x: 0, y: 0, held: false };
  if (T.flat < (low ? 300 : 210)) f.dive = true;
  if (f.dive) return { x: 0, y: 0, held: false };
  const G = Math.max(...[0, 60, 120, 200].map(d => floorAt(f.m, f.x + d * Math.cos(f.yaw), f.z + d * Math.sin(f.yaw)))),
    want = low ? G + 15 : 230;
  return { x: 0, y: Math.max(-0.6, Math.min(0.9, (want - f.y) * 0.03 - f.pitch * 0.6)), held: true };
}
for (const [name, p] of Object.entries(PLANS)) {
  const sum = { won: 0, all: 0, hull: 0, fired: 0, t: 0 },
    ends = {};
  for (let k = 0; k < TRIES; k++) {
    const mission = placed(open({ ...fresh(), at: AT, facts: FACTS })),
      run = startRun(mission, loads(p, mission));
    const near = Math.max(...mission.route.map(r => r[0])); // as close as she ever gets
    while (!run.done && run.t < 900) {
      const f = run.flights[Math.floor(run.t / 2) % (run.flights.length || 1)]; // two seconds with each
      stepRun(run, 1 / 30, f, f && thumb(f, p.how));
      run.flights.forEach(extras);
      run.ev.length = 0;
      if (run.flights.length + run.launches.length >= (p.most || 1) || !p.when) continue;
      // wait until the ship is level with the inlet, so the missile flies up the water and not over the hills
      for (const m of known(run).filter(m => !m.dead && Math.abs(m.z - run.ship.z) < 350).sort((a, b) => !!b.must - !!a.must)) {
        const h = ready(run).filter(h => !m.armour === (h.b.head !== 'heavy') || p.open === p.hard).find(h => reach(h.b) * p.when > range(run, m) && (!h.long || m.armour || m.L - near > reach({ ...h.b, motor: 'std' }) * p.when));
        if (h && fire(run, h.i, m, planFor(m, m.armour ? 'top' : 'low'))) break;
      }
    }
    const r = result(run);
    const won = grade(mission, r.hit) === 'won';
    sum.won += won;
    sum.all += r.hit.length === mission.targets.length;
    sum.hull += r.hull;
    sum.fired += r.fired;
    sum.t += run.t;
    for (const s of run.shots) ends[s.m.id + ' ' + s.end] = (ends[s.m.id + ' ' + s.end] || 0) + 1;
  }
  const a = v => (v / TRIES).toFixed(1);
  console.log(`${name}: won ${sum.won}/${TRIES}, everything ${sum.all}, hull left ${a(sum.hull)}, fired ${a(sum.fired)}, ${a(sum.t)} s`, ends);
}
