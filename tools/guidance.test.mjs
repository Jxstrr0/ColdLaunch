// Checks the guidance stages and the research tree do what they promise. node tools/guidance.test.mjs
import { PARTS, BASIC, faults, stageOf } from '../src/data/weapons.js';
import { PROVING, provingMission } from '../src/data/proving.js';
import { newLab, canLearn, learn, award, grant, NODES } from '../src/sim/research.js';
import { startRun, stepRun, fire, result } from '../src/sim/mission.js';
import { planFor, tell, take } from '../src/sim/guidance.js';
let bad = 0;
const ok = (name, yes) => (yes || bad++, console.log((yes ? 'ok    ' : 'WRONG ') + name));
const at = id => PROVING.find(p => p.id === id);
// Fly n missiles at a proving target and tell each() about every step.
function go(id, b, { n = 1, way = 'low', plan, each } = {}) {
  const run = startRun(provingMission(at(id)), Array(6).fill({ ...BASIC, motor: 'long', ...b })),
    m = run.sites.find(s => !s.dummy),
    P = { ...planFor(m, way), ...plan?.(m, run) },
    ev = [];
  run.hatches.forEach((h, i) => i >= n && (h.state = 'empty'));
  for (let i = 0; i < n; i++) fire(run, i, m, P);
  while (run.t < 260 && (run.launches.length || run.flights.length)) {
    const thumb = each?.(run, ev);
    stepRun(run, 1 / 30, thumb?.f, thumb);
    ev.push(...run.ev.splice(0));
  }
  return { run, m, ev, ends: run.shots.map(f => f.end) };
}
const often = (n, fn) => Array.from({ length: n }, fn).filter(Boolean).length;
const auto = { brain: 'auto', gadget: 'hug', eye: 'sharp' },
  far = { frame: 'topolka', brain: 'route', eye: 'match', gadget: 'hug' };

// Stage 2 needs you: alone it lands wide, nudged it hits.
const steerIn = run => {
  const f = run.flights[0];
  if (!f?.off) return;
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw),
    side = c * f.off[1] - s * f.off[0];
  return { f, x: Math.max(-1, Math.min(1, -side / 20)), y: 0, held: true };
};
ok('left alone, an autopilot usually lands wide', often(8, () => go('radar', auto).m.dead) <= 2);
ok('corrected, it hits', often(8, () => go('radar', auto, { each: steerIn }).m.dead) >= 7);
ok('taking over gives you the stick', go('radar', auto, { each: r => { const f = r.flights[0]; if (f && !f.taken && f.t > 2) take(f, true); } }).run.shots[0].taken);

// Stage 3 follows the route, and jamming doesn't stop it.
const bend = go('station', far, { plan: m => ({ points: [{ x: -1500, z: 1500 }] }) });
ok('it flies by the point you drew', Math.max(...bend.run.shots[0].path.map(p => p.z)) > 1300);
const wide = go('station', far, { plan: m => ({ points: [{ x: -1500, z: 7500 }] }) }).run.shots[0];
ok('it flies the whole of a very wide route', Math.max(...wide.path.map(p => p.z)) > 7200 && wide.path.at(-1).z < 2000);
ok('the route is kept for the campaign', result(bend.run).routes[0].points.length === 1);
ok('dummies fool a plain camera', often(8, () => go('station', { ...far, eye: 'sharp' }, { plan: (m, r) => ({ dest: { x: r.sites[2].L, z: 420 } }) }).ends[0] === 'fooled') >= 5);
ok('a wrong place finds nothing', go('station', far, { plan: () => ({ dest: { x: -1500, z: -2500 } }) }).ends[0] === 'empty');

// Stage 4 shares, asks, and does what you say.
const kochan = { frame: 'kochan', brain: 'pack', head: 'heavy', eye: 'match' },
  pack = go('fort', kochan, { n: 2 });
ok('a pack sends up a lookout and asks', ['lookout', 'ask', 'agreed'].every(e => pack.ev.some(q => q.on === e)));
const told = go('fort', kochan, { n: 2, each: (run, ev) => { const a = ev.find(e => e.on === 'ask'); if (a && !a.done) (a.done = true), tell(a.pack, run.sites.find(s => s.dummy)); } });
ok('it obeys you, even when you are wrong', told.ev.some(e => e.on === 'agreed' && e.target.dummy));

// Research.
const lab = newLab();
ok('you start able to fly', Object.keys(PARTS).every(s => lab.own.includes(BASIC[s])) && !faults(BASIC).length);
ok('autopilot is locked at first', canLearn({ ...lab, data: 99 }, 'auto').locked);
ok('and hits do not buy it: the story brings it', !canLearn({ ...lab, data: 99 }, 'auto').ok);
const L2 = newLab();
award(L2, 'nest', 'guns');
ok('being shot up by guns makes the kick cheaper', canLearn(L2, 'kick').cost === 3);
L2.data = 3;
ok('and you can buy it', learn(L2, 'kick') && L2.own.includes('kick') && L2.data === 0);
ok('the story can hand over a stage', !grant(L2, 'stage2') && L2.own.includes('auto'));
ok('the story can hand over stage 3 whole', !grant(L2, 'stage3') && ['auto', 'topolka', 'route'].every(i => L2.own.includes(i)));
// Everything can be reached, and nothing needs itself.
const all = newLab();
all.data = 999;
for (const g of ['stage4', 'sam1']) grant(all, g); // only the story gives these
// Buying something early is never a waste: when the story brings it, its data comes back. Once.
const early = newLab();
early.data = 5;
learn(early, 'director');
ok('a part you built early pays you back', grant(early, 'director') === 5 && early.data === 5);
ok('but only once', grant(early, 'director') === 0 && early.data === 5);
const seen = newLab();
ok('a new way to fail pays best, then less, then 1', [award(seen, 'a', 'guns'), award(seen, 'b', 'guns'), award(seen, 'b', 'guns')].map(a => a.got).join() === '3,2,1');
ok('the first hit on each target pays 4', [award(seen, 'a', 'hurt'), award(seen, 'a', 'hit'), award(seen, 'b', 'hit')].map(a => a.got).join() === '4,1,4');
for (let i = 0; i < 9; i++) for (const p of NODES) learn(all, p.id);
ok('every part can be researched', NODES.every(p => all.own.includes(p.id)));
ok('ids are never shared between slots', new Set(NODES.map(p => p.id)).size === NODES.length);
ok('stages run 1 to 4', PARTS.brain.map(p => stageOf({ brain: p.id })).join() === '1,2,3,4');
console.log(bad ? `${bad} wrong` : 'All good');
process.exit(bad ? 1 : 0);
