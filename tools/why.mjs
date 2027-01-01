// Flies many builds badly and well at every mission, and prints what the game would say about each way one ended.
// Fails if any reason is missing, too long for a phone, or has a hole in it.   node tools/why.mjs [tries] [red|blue] [only this ending]
import { open, fresh } from '../campaign/campaign.js';
import { placed } from '../src/data/places.js';
import { startRun, stepRun, fire, known } from '../src/sim/mission.js';
import { lineTo } from '../src/sim/flight.js';
import { planFor } from '../src/sim/guidance.js';
import { kit, suited, stageOf, basic, faults } from '../src/data/weapons.js';
import { newLab, grant } from '../src/sim/research.js';
import { reasonFor, answer, answerSay } from '../src/sim/why.js';
const [, , tries = 6, only = '', end = ''] = process.argv,
  pick = l => l[Math.floor(Math.random() * l.length)],
  said = new Map();
let bad = 0;
for (const side of ['red', 'blue'].filter(s => s.includes(only)))
  for (let at = 0; ; at++) {
    const story = open({ ...fresh(side), at, facts: [] }),
      mission = story && placed(story);
    if (!mission) break;
    for (let k = 0; k < tries; k++) {
      const K = kit(side),
        st = mission.stage || 1,
        lab = newLab(side);
      for (let i = 0; i < at; i++) for (const g of open({ ...fresh(side), at: i, facts: [] }).grants || []) grant(lab, g);
      lab.data = 5;
      const build = h => {
        for (let i = 0; i < 60; i++) {
          const b = suited(Object.fromEntries(Object.keys(K).map(s => [s, s === 'brain' ? K.brain[st - 1].id : s === 'frame' ? K.frame[h.long && st > 2 ? 1 : 0].id : pick(K[s]).id])));
          if (!faults(b, h).length && (h.long || b.motor === K.motor[0].id)) return b;
        }
        return basic(side);
      };
      const run = startRun(mission, [], {});
      run.hatches.forEach(h => (h.b = build(h)));
      const how = new Map();
      while (!run.done && run.t < 1200) {
        const f = run.flights[Math.floor(run.t / 3) % (run.flights.length || 1)];
        let thumb = null;
        if (f && f.stage < 3) {
          const w = how.get(f) || how.set(f, { high: pick([12, 30, 120, 260]), x: pick([0, 0, 0, 0.4, -0.4]), dive: pick([0, 150, 300, 600]), nudge: Math.random() < 0.5 }).get(f);
          if (lineTo(f).flat < w.dive) f.dive = true;
          thumb = f.stage > 1 && !w.nudge ? null : { x: w.x, y: Math.max(-0.8, Math.min(0.9, (w.high - f.y) * 0.03 - f.pitch * 0.6)), held: !f.dive };
        }
        stepRun(run, 1 / 30, f, thumb);
        for (const e of run.ev) {
          if (!/^(target-hit|miss|hurt)$/.test(e.on)) continue;
          const q = e.f;
          let r, a, text;
          try {
            r = q.why = reasonFor(q, run);
            a = answerSay(answer(q, lab), lab);
            text = [r.why, r.next, a].filter(Boolean).join(' > ');
          } catch (err) {
            bad++, console.log('ERR', mission.id, q.end, err.stack.split('\n').slice(0, 3).join(' '));
            continue;
          }
          const hole = /undefined|NaN|null|Infinity|\.\.|  /.test(text) || (!r.next && q.end !== 'hit') || !r.title || r.why.length > 165 || r.next.length > 130;
          if (hole) bad++, console.log('BAD', mission.id, q.end, text);
          const key = `${q.end} ${q.stage}`;
          if (!said.has(key)) said.set(key, new Map());
          said.get(key).set(text.replace(/[\d.]+/g, '#'), `${mission.id}  ${text}`);
        }
        run.ev.length = 0;
        if (run.home === null && run.t % 9 < 1 / 30 && run.flights.length < 3) {
          const h = pick(run.hatches.filter(h => h.state === 'ready').concat(null)),
            m = pick(known(run).filter(m => !m.dead).concat(null));
          if (!h || !m) continue;
          const plan = planFor(m, pick(['low', 'mid', 'top']), run.ship, Math.random() < 0.5 ? known(run) : []);
          if (Math.random() < 0.4) plan.dest.z += pick([-1, 1]) * Math.random() * 1500;
          fire(run, h.i, m, stageOf(h.b) > 1 ? plan : undefined);
        }
      }
    }
  }
for (const [key, m] of [...said].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  if (end && !key.startsWith(end)) continue;
  console.log(`\n${key}: ${m.size} ways of saying it`);
  for (const t of [...m.values()].slice(0, end ? 40 : 5)) console.log('  ' + t);
}
console.log(bad ? `\n${bad} WRONG` : '\nAll said.');
process.exit(bad ? 1 : 0);
