// A computer weapons officer sails a whole mission many times, to check it can be won and isn't a gift.
// node tools/patrol.mjs [tries] [mission number, 1 to 5]
import { open, fresh, grade } from '../campaign/campaign.js';
import { placed } from '../src/data/places.js';
import { startRun, stepRun, fire, range, ready, known, result } from '../src/sim/mission.js';
import { reach, lineTo } from '../src/sim/flight.js';
import { floorAt } from '../src/sim/land.js';
import { BASIC } from '../src/data/weapons.js';
const TRIES = +process.argv[2] || 40,
  AT = (+process.argv[3] || 1) - 1,
  FACTS = (process.argv[4] || '').split(' ');
const long = { motor: 'long' },
  L = { ...BASIC },
  H = { ...BASIC, head: 'heavy' };
// Each plan: what is in the hatches, when to fire (share of reach used), and how to fly.
const all = (s, l) => [s, s, s, s, { ...l, ...long }, { ...l, ...long }];
const PLANS = {
  'never fires': { load: all(L, L), when: 0 },
  'hands off, starter parts': { load: all(L, L), when: 0.9, how: 'none' },
  'low, starter parts': { load: all(L, L), when: 0.9, how: 'low' },
  'top, starter parts': { load: all(L, L), when: 0.9, how: 'top' },
  'low light, then heavy from the top': { load: all(L, H), when: 0.9, how: 'mix' },
  'same, but fires late': { load: all(L, H), when: 0.7, how: 'mix' },
};
function thumb(f, how) {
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
      run = startRun(mission, p.load);
    while (!run.done && run.t < 900) {
      const f = run.flights[0];
      stepRun(run, 1 / 30, f, f && thumb(f, p.how));
      run.ev.length = 0;
      if (f || run.launches.length || !p.when) continue;
      for (const m of known(run).filter(m => !m.dead).sort((a, b) => !!b.must - !!a.must)) {
        const h = ready(run).filter(h => (p.how !== 'mix' || !m.armour === (h.b.head !== 'heavy'))).find(h => reach(h.b) * p.when > range(run, m));
        if (h && fire(run, h.i, m)) break;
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
