// Sails the whole campaign with three made-up players, to see what each can afford, what they buy and where they get stuck.
// node tools/economy.mjs sail [campaigns] [player]           data, parts and wins, mission by mission, for each player
// node tools/economy.mjs worth [tries] [missions] [parts]   what owning each part changes in each mission, next to what the story gives
import { open, fresh, record } from '../campaign/campaign.js';
import { placed } from '../src/data/places.js';
import { startRun, stepRun, fire, range, ready, known, result } from '../src/sim/mission.js';
import { SHIPS } from '../src/data/ships.js';
import { reach, lineTo } from '../src/sim/flight.js';
import { floorAt } from '../src/sim/land.js';
import { planFor } from '../src/sim/guidance.js';
import { NODES, newLab, canLearn, cost, learn, award, grant } from '../src/sim/research.js';
import { PARTS, BASIC, faults, stageOf } from '../src/data/weapons.js';
import { nudge, extras } from './tree.mjs';

// wise: how often a part or an approach is chosen for a reason instead of at random. shaky: how badly they fly and draw.
// shop: 'plan' buys what the next mission asks for, 'hint' follows what lost missiles taught, 'whim' buys anything.
export const PLAYERS = {
  good: { wise: 0.95, shaky: 0, shop: 'plan' },
  average: { wise: 0.65, shaky: 0.4, shop: 'hint' },
  struggling: { wise: 0.3, shaky: 1, shop: 'whim' },
};
const any = l => l[Math.floor(Math.random() * l.length)],
  off = n => (Math.random() - 0.5) * 2 * n;
// The parts that answer what a target has, best first, for each slot where it matters.
function answers(m, all) {
  const a = { head: m.armour > 1 ? ['deep'] : m.armour ? ['heavy'] : ['light'], eye: ['sharp'], gadget: [], motor: ['long'], fins: ['small'] };
  if (m.kind === 'ship') a.head = ['heavy', 'light'];
  if (m.jams) (a.eye = ['heat', 'match', 'sharp']), a.gadget.push('link');
  else if (all.some(t => t.dummy)) a.eye = ['match', 'sharp'];
  if (m.guns && !m.armour) a.gadget.push('kick', 'decoy');
  else if (m.radar) a.gadget.push('hug', 'decoy');
  return a;
}
// Guns can't aim straight up, so decoys go in over the top of them. Concrete only gives way from above.
const wayIn = (m, b) => (m.armour || (m.guns && b.gadget === 'decoy') ? 'top' : 'low');
// The build this player puts on the rail for m, from what they own. The more they lost on it, the harder they think.
function choose(lab, p, m, h, all, lost) {
  if (p.build) return p.build(m, h);
  const wise = Math.min(1, p.wise + lost * 0.12),
    A = answers(m, all),
    has = s => PARTS[s].filter(q => lab.own.includes(q.id)).map(q => q.id),
    b = { ...BASIC, brain: has('brain').at(-1) };
  if (h.long && lab.own.includes('route')) b.frame = 'topolka';
  if (h.tube && lab.own.includes('pack')) b.frame = 'kochan';
  if (faults(b).length) b.brain = has('brain').filter(q => !faults({ ...b, brain: q }).length).at(-1);
  for (const s of ['head', 'eye', 'gadget', 'fins']) b[s] = Math.random() < wise ? A[s].find(q => lab.own.includes(q)) || BASIC[s] : any(has(s));
  if (h.long) b.motor = 'long';
  if (stageOf(b) === 2 && b.gadget === 'kick' && m.guns && Math.random() < wise) b.brain = 'hand'; // your own hands fly lower than the autopilot
  for (const s of ['gadget', 'fins', 'eye', 'head']) if (faults(b, h).length) b[s] = BASIC[s];
  return b;
}
function thumb(f, p) {
  if (f.stage > 2) return null;
  const still = { x: 0, y: 0, held: false };
  if (f.stage > 1) {
    const t = nudge(f);
    return Math.random() < p.shaky * 0.6 ? still : { ...t, x: t.x * (1 - p.shaky * 0.5), y: t.y * (1 - p.shaky * 0.5) };
  }
  const T = lineTo(f);
  if (T.flat < (f.low ? 300 : 210) * f.late) f.dive = true;
  if (f.dive) return still;
  const G = Math.max(...[0, 60, 120, 200].map(d => floorAt(f.m, f.x + d * Math.cos(f.yaw), f.z + d * Math.sin(f.yaw)))),
    want = f.low ? G + 15 + f.high : 230 + f.high;
  return { x: 0, y: Math.max(-0.6, Math.min(0.9, (want - f.y) * 0.03 - f.pitch * 0.6)), held: true };
}
// Sail one placed mission. Returns the result and every missile.
export function sail(mission, lab, p) {
  const kit = SHIPS[mission.ship],
    run = startRun(mission, kit.hatches.map(() => BASIC), { fit: lab.own }),
    near = Math.max(...mission.route.map(r => r[0])),
    lost = m => run.shots.filter(f => f.m === m && f.end && f.end !== 'hit' && f.end !== 'hurt').length,
    busy = m => run.launches.filter(l => l.m === m).length + run.flights.filter(f => f.m === m).length;
  let eager = 0.97 - Math.random() * 0.35 * p.shaky;
  while (!run.done && run.t < 1500) {
    const f = run.flights[Math.floor(run.t / 2) % (run.flights.length || 1)];
    if (f && f.low === undefined) {
      f.low = p.way ? p.way(f.m) !== 'top' : Math.random() < Math.min(1, p.wise + 0.1) ? wayIn(f.m, f.b) === 'low' : Math.random() < 0.5;
      f.late = 1 + off(p.shaky * 0.35);
      f.high = Math.max(-6, off(p.shaky * 40));
    }
    stepRun(run, 1 / 30, f, f && thumb(f, p));
    run.flights.forEach(extras);
    run.ev.length = 0;
    const far = stageOf({ brain: PARTS.brain.filter(q => lab.own.includes(q.id)).at(-1).id }) > 2;
    if (run.t < 15 || run.flights.length + run.launches.length >= (far ? 4 : lab.own.includes('auto') ? 2 : 1)) continue;
    for (const m of known(run).filter(m => !m.dead && !m.friendly && (m.must || !(far || m.dummy || p.build)) && busy(m) < (far ? 2 : 1)).sort((a, b) => !!b.must - !!a.must)) {
      if (!far && Math.abs(m.z - run.ship.z) > 350) continue;
      let h, b;
      for (const q of ready(run)) {
        b = choose(lab, p, m, q, mission.targets, lost(m));
        if (far && mission.stage > 2 && stageOf(b) < 3 && reach(b) < range(run, m)) continue;
        if (reach(b) * (far ? 0.95 : eager) > range(run, m) && (far || !q.long || m.armour || m.L - near > reach({ ...b, motor: 'std' }) * eager)) { h = q; break; }
      }
      if (!h) continue;
      h.b = b;
      const right = wayIn(m, b),
        way = p.way ? p.way(m) : Math.random() < Math.min(1, p.wise + lost(m) * 0.15) ? right : any(['low', 'mid', 'top']),
        plan = planFor(m, way, run.ship, known(run));
      plan.dest.x += off(60 + p.shaky * 250);
      plan.dest.z += off(60 + p.shaky * 250);
      // a battery in the way of the straight line: a careful player draws around it once it has cost them a missile
      if (mission.isle && Math.random() < p.wise - (lost(m) ? 0 : 0.3)) plan.points = around(mission, m, run);
      if (fire(run, h.i, m, plan)) break;
    }
  }
  return { ...result(run), shots: run.shots };
}
// The long way round an island: out to one side, then in from behind.
export function around({ isle: I }, m, run) {
  const side = run.ship.z > I.z ? 1 : -1;
  return [{ x: I.x - I.r, z: I.z + side * (I.r + 900) }, { x: I.x + I.r * 0.9, z: I.z + side * (I.r + 700) }];
}
// What the next mission asks for, the way its own briefing puts it.
const wants = mission => [...new Set(mission.targets.filter(t => t.must).flatMap(t => { const a = answers(t, mission.targets); return [a.head[0], a.gadget[0], a.eye[0]]; }).filter(Boolean))];
// Spend what they have. Returns what they bought.
function shop(lab, p, next, saw) {
  const got = [],
    can = () => NODES.filter(n => canLearn(lab, n.id).ok),
    path = id => (NODES.find(n => n.id === id).needs || []).flatMap(path).concat(id).filter(i => !lab.own.includes(i));
  saw.options = can().length;
  saw.locked = NODES.filter(n => !lab.own.includes(n.id)).length;
  for (;;) {
    const c = can();
    if (!c.length) break;
    let id;
    if (p.shop === 'plan') {
      const need = (next ? wants(next) : []).flatMap(path);
      id = need.find(i => c.some(n => n.id === i));
      const saving = need.length && Math.min(...need.map(i => cost(lab, i)));
      id ||= c.filter(n => !need.length || lab.data - cost(lab, n.id) >= saving).sort((a, b) => cost(lab, a.id) - cost(lab, b.id))[0]?.id;
    } else if (p.shop === 'hint') id = c.find(n => lab.hints.includes(n.id))?.id || (Math.random() < 0.6 ? any(c).id : null);
    else id = Math.random() < 0.7 ? any(c).id : null;
    if (!id) break;
    learn(lab, id);
    got.push(id);
  }
  return got;
}
const COUNT = 14;
// Could anyone win this with what they own? Every target that must go needs an answer aboard, or data enough to buy one.
function chance(mission, lab) {
  const have = l => l.some(id => lab.own.includes(id) || canLearn(lab, id).ok);
  return mission.targets.filter(t => t.must).every(t => (t.armour > 1 ? have(['deep']) : t.armour ? have(['heavy', 'deep']) : t.kind === 'nest' && mission.stage < 3 ? have(['kick', 'decoy']) : true));
}
function campaign(p) {
  const lab = newLab();
  let state = fresh();
  const log = [];
  for (let i = 0; i < COUNT; i++) {
    const mission = placed(open(state));
    for (const g of mission.grants || []) grant(lab, g);
    const fair = chance(mission, lab),
      r = sail(mission, lab, p);
    let earned = 0;
    for (const f of r.shots) if (f.end) earned += award(lab, f.m.id, f.end).got;
    const rec = record(state, r),
      row = { fair, grade: rec.grade, earned, hull: r.hull, fired: r.fired };
    state = rec.state;
    row.got = shop(lab, p, i + 1 < COUNT ? placed(open(state)) : null, row);
    row.left = lab.data;
    row.own = lab.own.length;
    log.push(row);
  }
  return log;
}
const [, me, mode = 'sail', N = '30', only, parts] = process.argv,
  mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
if (me.endsWith('economy.mjs') && mode === 'sail') {
  const paid = NODES.filter(n => n.cost);
  for (const [name, p] of Object.entries(PLAYERS)) {
    if (only && only !== name) continue;
    const all = Array.from({ length: +N }, () => campaign(p));
    console.log(`\n${name}\n mission   won  could  hull  fired  earned  could buy  bought  in hand  still locked`);
    for (let i = 0; i < COUNT; i++) {
      const R = all.map(l => l[i]), f = (g, n = 1) => mean(R, g).toFixed(n).padStart(7);
      console.log(String(i + 1).padStart(5), String(Math.round(100 * mean(R, r => r.grade === 'won'))).padStart(7) + '%', String(Math.round(100 * mean(R, r => +r.fair))).padStart(4) + '%', f(r => r.hull), f(r => r.fired), f(r => r.earned), f(r => r.options), f(r => r.got.length), f(r => r.left), f(r => r.locked - r.got.length));
    }
    console.log(' missions won', mean(all, l => l.filter(r => r.grade === 'won').length).toFixed(1), ' data earned', mean(all, l => l.reduce((a, r) => a + r.earned, 0)).toFixed(0), ' nothing to buy after', mean(all, l => l.filter(r => !r.options).length).toFixed(1), 'missions');
    console.log(' bought by anyone, and when: ' + paid.map(n => { const w = all.map(l => l.findIndex(r => r.got.includes(n.id)) + 1).filter(Boolean); return `${n.id} ${Math.round((100 * w.length) / all.length)}%${w.length ? ' m' + mean(w, x => x).toFixed(0) : ''}`; }).join(', '));
  }
}
// Every build that could be aboard by then, against what must go in one mission: how many different ideas win it?
if (me.endsWith('economy.mjs') && mode === 'answers') {
  const n = +only,
    mission = open({ ...fresh(), at: n - 1, facts: Array.from({ length: n - 1 }, (_, at) => open({ ...fresh(), at })).flatMap(m => m.targets.filter(t => t.must).map(t => t.id)) }),
    far = mission.stage > 2,
    lab = { ...newLab(), own: NODES.map(q => q.id).filter(q => far || !['topolka', 'route', 'kochan', 'pack'].includes(q)) },
    out = [];
  for (const brain of far ? (mission.stage > 3 ? ['route', 'pack'] : ['route']) : mission.stage > 1 ? ['hand', 'auto'] : ['hand'])
    for (const head of far ? ['light', 'heavy', 'burst', 'deep'] : ['light', 'heavy', ...(mission.stage > 1 ? ['burst'] : [])])
      for (const gadget of ['none', 'hug', 'decoy', 'kick', 'link'])
        for (const eye of far ? ['old', 'sharp', 'heat', 'match'] : ['old', 'sharp'])
          for (const fins of ['small', 'big'])
            for (const way of ['low', 'top']) {
              const build = (m, h) => {
                const b = { ...BASIC, brain, head: head === 'light' && m.armour ? 'heavy' : head, gadget, eye, fins, motor: h.long ? 'long' : 'std' };
                if (far) b.frame = h.tube && brain === 'pack' ? 'kochan' : 'topolka';
                return b;
              };
              if (faults(build({}, { long: far }), { long: true, tube: brain === 'pack' }).length) continue;
              const R = Array.from({ length: +N }, () => sail(placed(mission), lab, { wise: 1, shaky: 0.2, build, way: m => (m.armour && way === 'low' && !far ? 'top' : way) }));
              for (const t of mission.targets.filter(t => t.must)) out.push({ t: t.id, name: [brain, head, gadget, way].join(' '), w: mean(R, r => +r.hit.includes(t.id)) });
            }
  // One build for everything, so each target is counted on its own: a player mixes builds.
  for (const t of mission.targets.filter(t => t.must)) {
    const mine = out.filter(o => o.t === t.id),
      good = mine.filter(o => o.w >= 0.6),
      ideas = {};
    for (const o of good) (ideas[o.name] ||= []).push(Math.round(o.w * 100));
    console.log(`m${n} ${t.id}: ${good.length} of ${mine.length} builds and ways hit it most of the time`);
    for (const k in ideas) console.log('  ', k, ideas[k].join(' '));
  }
}
if (me.endsWith('economy.mjs') && mode === 'worth') {
  const list = only ? only.split(',').map(Number) : Array.from({ length: COUNT }, (_, i) => i + 1);
  for (const n of list) {
    let state = fresh();
    const given = newLab();
    for (let i = 0; i < n; i++) {
      const m = open(state);
      for (const g of m.grants || []) grant(given, g);
      if (i < n - 1) state = record(state, { hit: m.targets.filter(t => t.must).map(t => t.id), hull: 6 }).state;
    }
    const mission = open(state),
      row = own => {
        const R = Array.from({ length: +N }, () => sail(placed(mission), { ...given, own }, PLAYERS[process.env.WHO || 'average']));
        return [100 * mean(R, r => record(state, r).grade === 'won'), mean(R, r => r.hull), mean(R, r => r.fired), 100 * mean(R, r => +(r.hull < 1))];
      },
      base = row(given.own),
      show = r => `${Math.round(r[0])}% hull ${r[1].toFixed(1)} fired ${r[2].toFixed(1)} lost the ship ${Math.round(r[3])}%`;
    console.log(`m${n} with what the story gives: ${show(base)}`);
    for (const q of NODES.filter(q => q.cost && !given.own.includes(q.id) && (!parts || parts.split(',').includes(q.id)))) {
      const l = { ...given, own: [...given.own], given: [] };
      grant(l, q.id);
      if (stageOf({ brain: PARTS.brain.filter(b => l.own.includes(b.id)).at(-1).id }) > mission.stage) continue; // needs a stage that isn't here yet
      const r = row(l.own);
      console.log(`   ${q.id.padEnd(9)} ${show(r)}${Math.abs(r[0] - base[0]) > 12 ? (r[0] > base[0] ? '   better' : '   WORSE') : ''}`);
    }
  }
}
