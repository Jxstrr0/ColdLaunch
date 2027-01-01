// The balance check for the whole missile tree. Run it after changing weapons.js, guidance.js or proving.js.
//   node tools/tree.mjs            every proving target (about half a minute)
//   node tools/tree.mjs fort 6     one target (or several: fort,hush), six tries each
//   node tools/tree.mjs blue       the Western missiles instead (blue fort 6 works too)
// It flies missiles with a computer weapons officer who can only watch one missile at a time.
import os from 'node:os';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { faults, is, kit, stageOf } from '../src/data/weapons.js';
import { PROVING, provingMission } from '../src/data/proving.js';
import { startRun, stepRun, fire } from '../src/sim/mission.js';
import { use, lineTo, guess } from '../src/sim/flight.js';
import { spot } from '../src/sim/land.js';
import { planFor } from '../src/sim/guidance.js';
const args = process.argv.slice(2),
  side = args[0] === 'blue' ? args.shift() : 'red',
  [only, tries = 3] = args;

// A decent player looks at one missile for two seconds, then the next, and nudges it towards where the target seems to be.
export function nudge(f) {
  const T = lineTo(f),
    [gx, , gz] = guess(f),
    [x, , z] = spot(f.m),
    c = Math.cos(T.bear),
    s = Math.sin(T.bear),
    ex = gx - x - f.off[0],
    ez = gz - z - f.off[1],
    lim = v => Math.max(-1, Math.min(1, v / 25));
  return { held: true, x: lim(c * ez - s * ex), y: f.dive ? lim(c * ex + s * ez) : 0 };
}
// Extras go off by themselves when they would help: decoys when a missile is close, the kick when guns are.
export function extras(f) {
  const close = f.inc.some(i => !i.fooled && Math.hypot(i.x - f.x, i.y - f.y, i.z - f.z) < 280);
  if (f.uses && (/decoy|noise/.test(f.is.gadget) ? close : lineTo(f).d < 480)) use(f);
}
export function sail(p, b, { way, n = 1, lead = true }) {
  const run = startRun(provingMission(p), Array(6).fill(b)),
    m = run.sites.find(s => !s.dummy),
    plan = planFor(m, way);
  if (lead) plan.dest.z += ((m.moves || 0) * (m.L - p.from)) / 150; // aim where it will be, not where it was
  run.hatches.forEach((h, i) => i >= n && (h.state = 'empty'));
  for (let i = 0; i < n; i++) fire(run, i, m, stageOf(b) === 4 ? plan : { ...plan });
  while (run.t < 260 && (run.launches.length || run.flights.length)) {
    run.flights.forEach(extras);
    const mine = run.flights.filter(f => f.stage === 2),
      f = mine[Math.floor(run.t / 2) % (mine.length || 1)];
    stepRun(run, 1 / 30, f, f && nudge(f));
    run.ev.length = 0;
  }
  return { down: m.dead, shots: run.shots };
}
const cross = (...ls) => ls.reduce((a, l) => a.flatMap(x => l.map(y => ({ ...x, ...y }))), [{}]);
const of = (k, ...v) => v.map(q => ({ [k]: q }));
// Every sensible build at a stage. Each list in the parts table runs from plain to clever, so a place in it says what a part is for.
export function builds(st, who = side) {
  const K = kit(who),
    id = (s, ...n) => of(s, ...n.map(i => K[s][i]?.id).filter(Boolean)),
    clear = K.eye.map((e, i) => i).filter(i => i); // all but the crude one
  return cross(
    id('frame', Math.max(0, st - 2)), id('brain', st - 1),
    st === 4 ? id('motor', 1, 2) : id('motor', 0, 1),
    st > 2 ? id('head', 0, 1, 2, 3) : id('head', 0, 1, 2),
    st > 2 ? id('eye', ...clear) : id('eye', 0, 1, 2),
    id('fins', 0, 1), id('gadget', 0, 1, 2, 3, 4),
  ).filter(b => !faults(b).length);
}
if (!isMainThread) { const out = []; for (const j of workerData.jobs) { const m = PROVING.find(q => q.id === j.t); let w = 0; const ends = {}; for (let i = 0; i < workerData.tries; i++) { const k = sail(m, j.b, j.p); if (k.down) w++; for (const f of k.shots) ends[f.end] = (ends[f.end] || 0) + 1; } out.push({ ...j, w: w / workerData.tries, ends }); } parentPort.postMessage(out); }
else if (process.argv[1].endsWith('tree.mjs')) {
  const jobs = []; for (const m of PROVING) { if (only && !only.split(',').includes(m.id)) continue; const st = m.stage || 2; for (const b of builds(st)) for (const way of ['low', 'mid', 'top']) for (const n of st === 2 ? [1, 3] : st === 3 ? [1, 2] : [1, 2]) jobs.push({ t: m.id, st, b, p: { way, n } }); }
  for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }   // share slow targets out evenly
  const N = Math.min(os.cpus().length, 8), parts = await Promise.all([...Array(N)].map((_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { jobs: jobs.filter((_, q) => q % N === i), tries: +tries } }); w.on('message', ok); w.on('error', no); }))), R = parts.flat();
  const mean = a => a.reduce((x, y) => x + y.w, 0) / (a.length || 1), pc = v => String(Math.round(v * 100)).padStart(3) + '%', key = (r, solo) => Object.values(r.b).join('/') + ' ' + r.p.way + (solo ? '' : ' x' + r.p.n);
  for (const m of PROVING) { const A = R.filter(r => r.t === m.id); if (!A.length) continue; const ns = [...new Set(A.map(r => r.p.n))].sort(); console.log(`\n${m.name} (stage ${m.stage || 2})`);
    for (const n of ns) { const Q = A.filter(r => r.p.n === n); console.log(` ${n} sent: all builds ${pc(mean(Q))}, right idea ${pc(mean(Q.filter(r => Object.entries(m.wants || {}).every(([k, v]) => v.includes(k === 'way' ? r.p.way : is(k, r.b[k]))))))}, best ${pc(Math.max(...Q.map(r => r.w)))}, sure things ${Q.filter(r => r.w === 1).length} of ${Q.length}`);
      for (const s of ['way', 'gadget', 'head', 'eye', 'motor', 'fins']) { const v = [...new Set(Q.map(r => s === 'way' ? r.p.way : r.b[s]))].sort(); if (v.length > 1) console.log('   ' + s.padEnd(7) + v.map(x => `${x} ${pc(mean(Q.filter(r => (s === 'way' ? r.p.way : r.b[s]) === x)))}`).join('  ')); } }
    const e = {}; for (const r of A) for (const k in r.ends) e[k] = (e[k] || 0) + r.ends[k]; console.log('   endings', JSON.stringify(e)); console.log('   best:', A.sort((a, b) => b.w - a.w || a.p.n - b.p.n).slice(0, 3).map(r => key(r)).join(' | ')); }
  for (const st of [2, 3, 4]) { const by = {}, T = new Set(); for (const r of R.filter(r => r.st === st)) { T.add(r.t); if (r.w >= .6) (by[key(r)] ??= new Set).add(r.t); } const again = k => { const r = R.find(r => r.st === st && key(r) === k); return [...T].every(id => { let w = 0; for (let i = 0; i < 15; i++) w += sail(PROVING.find(m => m.id === id), r.b, r.p).down; return w >= 9; }); }; // a few tries can be luck, so fly the winners again
    const all = Object.entries(by).filter(([k, s]) => s.size === T.size && T.size > 1 && again(k)).map(x => x[0]); console.log(`\nStage ${st}: ${T.size} targets. One build and plan that beats them all: ${all.length ? all.length + ', such as ' + all.slice(0, 4).join(' | ') : 'none'}`); }
}
