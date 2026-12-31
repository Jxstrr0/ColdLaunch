// Fires every kind of threat at the ship many times, with the crew on the gun and then with a made-up player: slow to
// react, a bit shaky, and unable to see where to aim off unless the sight shows it.  node tools/gunner.mjs [tries]
import { startRun, stepRun } from '../src/sim/mission.js';
import { nearest, leadOn, gunAt, sway } from '../src/sim/defence.js';
import { SIGHTS } from '../src/data/guns.js';
import { BASIC } from '../src/data/weapons.js';
import first from '../src/missions/first.js';
const TRIES = +process.argv[2] || 60,
  dt = 1 / 30,
  one = (kind, n = 0) => ({ on: 'start', from: 'radar', kind, delay: n });
const WAVES = {
  'one low': [one('skimmer')],
  'one high': [one('diver')],
  'one of each': [one('skimmer'), one('diver', 2)],
  'practice drone': [{ on: 'start', kind: 'drone', delay: 2 }],
};
// shake: how far off the thumb wanders, in radians. lag: how late the eyes are, in seconds.
const HANDS = { crew: null, 'new player': { shake: 0.012, lag: 0.35 }, 'good player': { shake: 0.006, lag: 0.2 } };
// start close in, with no shells from shore
const shelled = m => ({ ...m, route: m.route.slice(1), targets: m.targets.map(t => ({ ...t, shells: 0 })) });
for (const [wave, threats] of Object.entries(WAVES))
  for (const [who, h] of Object.entries(HANDS))
    for (const sight of h ? Object.keys(SIGHTS) : ['ring']) {
      const sum = { up: 0, got: 0, rounds: 0, near: 0, warn: 0 };
      for (let k = 0; k < TRIES; k++) {
        const run = startRun({ ...shelled(first), threats }, Array(6).fill(BASIC));
        run.gun.sight = SIGHTS[sight];
        let last = 0,
          seen = [],
          hold = 0;
        const a = Math.random() * 6;
        while (!(last && run.t > last + 3 && !run.threats.length)) {
          stepRun(run, dt, null, null);
          for (const e of run.ev) {
            if (e.on === 'incoming' || e.on === 'drone') (last = run.t), sum.up++;
            if (e.on === 'stopped' || e.on === 'drone-down') sum.got++, (sum.near += e.q.d), (sum.warn += e.q.t);
          }
          run.ev.length = 0;
          if (!h) continue;
          const G = run.gun,
            q = nearest(run);
          G.manned = true;
          G.trigger = false;
          if (!q) (seen = []), (hold = 0);
          else {
            const L = leadOn(run, q),
              g = gunAt(run),
              see = G.sight.lead ? L : { yaw: Math.atan2(q.z - g.z, q.x - g.x), pitch: Math.atan2(q.y - g.y, Math.hypot(q.x - g.x, q.z - g.z)) };
            seen.push(see);
            const s = seen[Math.max(0, seen.length - 1 - Math.round(h.lag / dt))],
              w = sway(run);
            G.want.yaw = s.yaw - w.yaw * 0.6 + h.shake * Math.sin(run.t * 2.3 + a);
            G.want.pitch = s.pitch - w.pitch * 0.6 + h.shake * Math.sin(run.t * 3.1 + a * 2);
            G.trigger = q.d < 1000 && !G.hot && (hold += dt) % 2.2 < 1.6;
          }
        }
        sum.rounds += run.gun.fired;
      }
      const p = v => v.toFixed(0).padStart(4);
      console.log(`${wave.padEnd(15)} ${(who + (h ? ', ' + sight : '')).padEnd(22)} stopped ${p((100 * sum.got) / sum.up)}%  at ${p(sum.near / sum.got)} m, ${(sum.warn / sum.got).toFixed(0)} s after launch, ${p(sum.rounds / TRIES)} shells`);
    }
