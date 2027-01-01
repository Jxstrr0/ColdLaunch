// A computer weapons officer sails a whole mission many times, to check it can be won and isn't a gift.
// node tools/patrol.mjs [tries] [mission number, or w1 to w12 for the Western side] [facts, or - for all won] [only plans with this in their name] [bare]
// bare: the ship has only what the story handed over, for a player who never researched anything for her
// Missions up to stage 2 are flown by hand or nudged. From stage 3 on the missiles find their own way, the computer only plans
// each shot, and its gun crew and air defence look after the ship.
import { open, fresh, grade } from '../campaign/campaign.js';
import { placed } from '../src/data/places.js';
import { startRun, stepRun, fire, range, ready, known, result } from '../src/sim/mission.js';
import { inbound } from '../src/sim/defence.js';
import { SHIPS } from '../src/data/ships.js';
import { reach, lineTo } from '../src/sim/flight.js';
import { floorAt } from '../src/sim/land.js';
import { planFor, tell } from '../src/sim/guidance.js';
import { nudge, extras } from './tree.mjs';
import { around } from './economy.mjs';
import { basic, faults, stageOf } from '../src/data/weapons.js';
const TRIES = +process.argv[2] || 40,
  SIDE = /^w/.test(process.argv[3]) ? 'blue' : 'red',
  NEW = fresh(SIDE),
  AT = (+(process.argv[3] || '1').replace('w', '') || 1) - 1,
  before = Array.from({ length: AT }, (_, at) => open({ ...NEW, at })),
  FACTS = (process.argv[4] || '-') !== '-' ? process.argv[4].split(' ') : before.flatMap(m => m.targets.filter(t => t.must).map(t => t.id)), // the story so far, all won
  STAGE = open({ ...NEW, at: AT }).stage || 1,
  // the ship has what the story has handed over by now, and by act two a careful player has the gun director too
  FIT = [...before, open({ ...NEW, at: AT })].flatMap(m => m.grants || []).concat(STAGE > 2 && process.argv[6] !== 'bare' ? 'director' : []);
// Each plan: a build for open targets and one for concrete, how much of its reach to use before firing, how to fly
// (none is hands off, mix is low for open targets and from the top for concrete), and how many in the air at once.
// They are written in Eastern parts. WEST says which Western part does the same job.
const WEST = { topolka: 'tollgate', kochan: 'kingbolt', std: 'rocket', long: 'jet', light: 'plain', heavy: 'hard', deep: 'double', small: 'trim', big: 'broad', old: 'tube', sharp: 'zoom', heat: 'ear', match: 'scene', none: 'bare', hug: 'keeper', decoy: 'noise', kick: 'jink', link: 'wire', hand: 'stick', auto: 'pilot', route: 'maps', pack: 'net' }, // prettier-ignore
  mine = b => (SIDE === 'red' ? b : Object.fromEntries(Object.entries(b).map(([s, id]) => [s, WEST[id] || id])));
const L = { ...basic(SIDE) },
  H = { ...L, head: 'heavy' },
  extra = gadget => ({ open: { ...L, gadget }, hard: { ...H, gadget }, when: 0.97, how: 'mix' });
const PLANS = {
  'never fires': { open: L, hard: L, when: 0 },
  'hands off, starter parts': { open: L, hard: L, when: 0.97, how: 'none' },
  'low, starter parts': { open: L, hard: L, when: 0.97, how: 'low' },
  'top, starter parts': { open: L, hard: L, when: 0.97, how: 'top' },
  'low light, then heavy from the top': { open: L, hard: H, when: 0.97, how: 'mix' },
  'same, two at once': { open: L, hard: H, when: 0.97, how: 'mix', most: 2 },
  'same, but fires late': { open: L, hard: H, when: 0.7, how: 'mix' },
  'poor player': { open: L, hard: L, when: 0.9, how: 'none', slow: 25 }, // no idea yet, and half a minute of thinking between shots
  'average player': { open: L, hard: H, when: 0.85, how: 'mix', slow: 12, slips: 0.5 }, // knows what to do, loses half of them anyway
  'ground hugger': extra('hug'),
  'decoys': extra('decoy'),
  'kick': extra('kick'),
  'kick and big fins': { open: { ...L, gadget: 'kick', fins: 'big' }, hard: { ...H, gadget: 'kick' }, when: 0.97, how: 'mix' },
  'decoys, everything from the top': { ...extra('decoy'), how: 'top' },
  'autopilot, two at once': { open: { ...L, brain: 'auto', gadget: 'hug' }, hard: { ...H, brain: 'auto' }, when: 0.97, how: 'mix', most: 2 },
  'autopilot and kick, two at once': { open: { ...L, brain: 'auto', gadget: 'kick' }, hard: { ...H, brain: 'auto' }, when: 0.97, how: 'mix', most: 2 },
  'autopilot, hugger and sharp camera, three at once': { open: { ...L, brain: 'auto', eye: 'sharp', gadget: 'hug' }, hard: { ...H, brain: 'auto', eye: 'sharp' }, when: 0.97, how: 'mix', most: 3 },
};
// Late plans: v is what the long hatches carry, z the big tubes. way is how they go in ('auto': over the top for concrete, low
// for the rest). n is how many go together at one target. ask: answers when a pack asks which one to take.
const V = { ...basic(SIDE), frame: 'topolka', motor: 'long', eye: 'sharp', brain: 'route' },
  Z = { ...V, frame: 'kochan', brain: 'pack' },
  late = (v, z, more) => ({ v: { ...V, ...v }, z: { ...Z, ...z }, n: 2, way: 'auto', ...more });
const LATE = {
  'never fires': late({}, {}, { n: 0 }),
  'plain, one at a time': late({}, {}, { n: 1 }),
  'plain, in pairs': late({}, {}),
  'plain, in threes': late({}, {}, { n: 3 }),
  'plain, one at a time, round the island': late({}, {}, { n: 1, round: true }),
  'plain, in pairs, round the island': late({}, {}, { round: true }),
  'plain, in pairs, from the far side of a jammer': late({}, {}, { wide: true }),
  'heavy, one at a time': late({ head: 'heavy' }, { head: 'heavy' }, { n: 1 }),
  'heavy, in pairs': late({ head: 'heavy' }, { head: 'heavy' }),
  'heavy from the top, in pairs': late({ head: 'heavy' }, { head: 'heavy' }, { way: 'top' }),
  'roof breaker, one at a time': late({ head: 'deep' }, { head: 'deep' }, { n: 1 }),
  'roof breaker, in pairs': late({ head: 'deep' }, { head: 'deep' }),
  'heavy with heat eye, in pairs': late({ head: 'heavy', eye: 'heat' }, { head: 'heavy', eye: 'heat' }),
  'roof breaker with heat eye, in pairs': late({ head: 'deep', eye: 'heat' }, { head: 'deep', eye: 'heat' }),
  'roof breaker with heat eye, and answers': late({ head: 'deep', eye: 'heat' }, { head: 'deep', eye: 'heat' }, { ask: true }),
  'roof breaker with matcher, in pairs': late({ head: 'deep', eye: 'match' }, { head: 'deep', eye: 'match' }),
  'roof breaker and decoys, in pairs': late({ head: 'deep' }, { head: 'deep', gadget: 'decoy' }),
  'decoys, in pairs': late({ gadget: 'decoy' }, { gadget: 'decoy', head: 'heavy' }),
  'kick, in pairs': late({ gadget: 'kick' }, { gadget: 'kick', head: 'heavy' }),
  'hugger, in pairs': late({ gadget: 'hug' }, { gadget: 'hug', head: 'heavy' }),
  'big missiles only, heavy': late({ head: 'heavy' }, { head: 'heavy' }, { big: true }),
  'packs of the long one, heavy': late({ head: 'heavy', brain: 'pack' }, { head: 'heavy' }, { n: 3, ask: true }),
};
// Too heavy to fly? Leave out the extra, then the good camera.
const light = b => [{}, { gadget: 'none' }, { gadget: 'none', eye: 'old' }].map(q => mine({ ...b, ...q })).find(b => !faults(b).length);
const lateLoads = (p, kit) => kit.hatches.map(h => ((h.tube || h.big) && STAGE > 3 ? light(p.z) : h.long ? light(p.v) : basic(SIDE)));
// Send n at the first target that has none on the way.
function salvo(run, p) {
  const { mission } = run;
  const busy = m => run.launches.some(l => l.m === m) || run.flights.some(f => f.aimed === m);
  for (const m of known(run).filter(m => m.must && !m.dead && !busy(m))) {
    const able = b => reach(b) * 0.95 > range(run, m),
      H = ready(run)
        .filter(h => stageOf(h.b) > 2 && able(h.b) && (!p.big || h.tube || h.big))
        .sort((a, b) => !!b.tube - !!a.tube),
      kind = H.filter(h => h.b.brain === H[0].b.brain).slice(0, p.n);
    if (!kind.length || run.t < 15) continue;
    const plan = planFor(m, p.way === 'auto' ? (m.armour ? 'top' : 'low') : p.way, run.ship, known(run));
    if (p.round && mission.isle) plan.points = around(mission, m, run);
    const J = p.wide && known(run).find(q => q.jams && q !== m);
    if (J) plan.points = [{ x: m.L - 2600, z: m.z + Math.sign(m.z - J.z) * 1400 }];
    plan.dest.x += (Math.random() - 0.5) * 150; // nobody draws it exactly
    plan.dest.z += (Math.random() - 0.5) * 150;
    for (const h of kind) fire(run, h.i, m, stageOf(h.b) === 4 ? plan : { ...plan, dest: { ...plan.dest } });
  }
}
// The long hatches carry the build for the target that matters most, the short ones the build for anything in the open.
const loads = (p, mission) => {
  const hard = mission.targets.some(t => t.must && t.armour),
    open = mission.targets.some(t => !t.armour);
  return [0, 1, 2, 3, 4, 5].map(i => light({ ...(i < 4 ? (open ? p.open : p.hard) : hard ? p.hard : p.open), motor: i < 4 ? 'std' : 'long' }));
};
function thumb(f, how) {
  if (f.stage > 2) return null; // it knows the way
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
for (const [name, p] of Object.entries(STAGE > 2 ? LATE : PLANS)) {
  if (!name.includes(process.argv[5] || '')) continue;
  const sum = { won: 0, all: 0, hull: 0, fired: 0, t: 0, stopped: 0, struck: 0, gun: 0, sunk: 0, shelled: 0, early: 0 },
    ends = {};
  for (let k = 0; k < TRIES; k++) {
    const mission = placed(open({ ...NEW, at: AT, facts: FACTS })),
      run = startRun(mission, STAGE > 2 ? lateLoads(p, SHIPS[mission.ship]) : loads(p, mission), { fit: FIT });
    let idle = -99; // when something was last in the air
    const near = Math.max(...mission.route.map(r => r[0])); // as close as she ever gets
    while (!run.done && run.t < 1500) {
      const f = run.flights[Math.floor(run.t / 2) % (run.flights.length || 1)]; // two seconds with each
      stepRun(run, 1 / 30, f, f && thumb(f, f.slip ? 'none' : p.how));
      run.flights.forEach(extras);
      sum.gun += inbound(run) / 30;
      for (const e of run.ev) {
        if (e.on === 'flying') (e.f.aimed = e.f.m), (e.f.slip = Math.random() < (p.slips || 0));
        if (e.on === 'shiphit') sum.shelled++;
        if (e.on === 'crippled') sum.early++;
        if (e.on === 'ask' && p.ask) tell(e.pack, e.f.aimed);
      }
      run.ev.length = 0;
      if (STAGE > 2) {
        salvo(run, p);
        continue;
      }
      if (run.flights.length + run.launches.length) idle = run.t;
      if (run.flights.length + run.launches.length >= (p.most || 1) || !p.when || run.t - idle < (p.slow || 0)) continue;
      // wait until the ship is level with the inlet, so the missile flies up the water and not over the hills
      for (const m of known(run).filter(m => !m.dead && !m.friendly && !m.unarmed && Math.abs(m.z - run.ship.z) < 350).sort((a, b) => !!b.must - !!a.must)) {
        const h = ready(run).filter(h => !m.armour === (h.b.head !== mine(H).head) || p.open === p.hard).find(h => reach(h.b) * p.when > range(run, m) && (!h.long || m.armour || m.L - near > reach({ ...h.b, motor: basic(SIDE).motor }) * p.when));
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
    sum.stopped += r.stopped;
    sum.struck += r.struck;
    sum.sunk += r.sunk;
    if (process.env.WHERE) for (const s of run.shots) if (s.end === process.env.WHERE) console.log(s.m.id, Math.round(s.x), Math.round(s.y), Math.round(s.z), 'target', Math.round(s.m.L), Math.round(s.m.z), 'from', JSON.stringify(s.from));
    for (const s of run.shots) ends[s.m.id + ' ' + s.end] = (ends[s.m.id + ' ' + s.end] || 0) + 1;
  }
  const a = v => (v / TRIES).toFixed(1);
  console.log(`${name}: won ${sum.won}/${TRIES}, everything ${sum.all}, hull left ${a(sum.hull)}, sunk ${sum.sunk}, fired ${a(sum.fired)}, ${a(sum.t)} s, stopped ${a(sum.stopped)} and took ${a(sum.struck)} in ${a(sum.gun)} s of defending, hit by ${a(sum.shelled)} shells and driven home by them ${sum.early} times`, ends);
}
