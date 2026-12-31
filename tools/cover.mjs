// How many of a wave get through: with the crew doing all the defending, and with a player on the gun who also points out
// what the air defence missiles should go for.  node tools/cover.mjs [tries]
import { startRun, stepRun } from '../src/sim/mission.js';
import { cover, covers } from '../src/sim/cover.js';
import { nearest, leadOn } from '../src/sim/defence.js';
import { SHIPS } from '../src/data/ships.js';
import { BASIC } from '../src/data/weapons.js';
import { range } from './range-mission.js';
const TRIES = +process.argv[2] || 40;
SHIPS.cover = { ...SHIPS.boat, hull: 99, sams: [{ x: 10, y: 8, face: 0 }, { x: -10, y: 8, face: Math.PI }], longsams: [{ x: -5, y: 6, z: 1 }] };
const w = (kind, count, delay = 0) => ({ on: 'start', from: 'radar', kind, count, delay, gap: 2.5 }),
  WAVES = {
    'act 1: one low': [[], w('skimmer', 1)],
    'act 1: low and high': [[], w('skimmer', 1), w('diver', 1, 2)],
    'act 2: two low': [['sam1'], w('skimmer', 2)],
    'act 2: four mixed': [['sam1'], w('skimmer', 2), w('diver', 2, 3)],
    'act 3: six mixed': [['sam1', 'sam2'], w('fast', 3), w('diver', 3, 1)],
    'act 3: eight mixed': [['sam1', 'sam2'], w('fast', 4), w('diver', 4, 1)],
    'act 3: ten mixed': [['sam1', 'sam2'], w('fast', 5), w('diver', 5, 1)],
    'act 3: two waves of six': [['sam1', 'sam2'], w('fast', 3), w('diver', 3, 1), w('fast', 3, 24), w('skimmer', 3, 25)],
  };
const say = [];
for (const [wave, [fit, ...threats]] of Object.entries(WAVES))
  for (const who of ['crew', 'player']) {
    let struck = 0, left = 0, n = 0;
    for (let k = 0; k < TRIES; k++) {
      const run = startRun({ ...range(threats), ship: 'cover' }, Array(6).fill(BASIC), { fit: who === 'player' ? [...fit, 'director'] : fit }),
        a = Math.random() * 6;
      while (run.t < 1 || run.threats.length || run.coming.length) {
        stepRun(run, 1 / 30, null, null), (run.ev.length = 0);
        if (who === 'crew') continue;
        const G = run.gun, q = nearest(run), t = run.t;
        // a thumb that wanders, and a tap on the scope every second or so
        Object.assign(G, { manned: true, trigger: !!q && q.d < 900 && !G.hot && t % 2.2 < 1.6 });
        if (q) { const L = leadOn(run, q); (G.want.yaw = L.yaw + 0.008 * Math.sin(t * 2.3 + a)), (G.want.pitch = L.pitch + 0.008 * Math.sin(t * 3.1 + a)); }
        if ((n = (n + 1) % 30) === 0) for (const p of [...run.threats].sort((x, y) => x.d - y.d)) if (p.t > 1 && cover(run, p)) break;
      }
      struck += run.struck;
      left += covers(run);
    }
    say.push({ wave, who, 'get through': +(struck / TRIES).toFixed(2), 'missiles left': +(left / TRIES).toFixed(1) });
  }
console.table(say);
