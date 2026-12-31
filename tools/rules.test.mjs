// Checks the flight rules still match the ones Kelbo approved in the first playable test.
// node tools/rules.test.mjs
import fs from 'fs';
import { launch, step, lineTo, use } from '../src/sim/flight.js';
import { floorAt, river, makePlace } from '../src/sim/land.js';
const { targets, runs } = JSON.parse(fs.readFileSync(new URL('./rules.golden.json', import.meta.url)));
let bad = 0;
for (const r of runs) {
  const [m] = makePlace([targets[r.t]]),
    f = launch(m, r.b, { x: -1486, z: river(m, -1500), yaw: 0 });
  f.ph = r.ph;
  for (let n = 0; !f.end && n < 6000; n++) {
    const L = lineTo(f);
    if (L.flat < (r.plan === 'low' ? 300 : 210)) f.dive = true;
    if (L.flat < 900) use(f);
    const want = r.plan === 'low' ? floorAt(m, f.x + 60, f.z) + 15 : 230,
      up = Math.max(-0.6, Math.min(0.9, (want - f.y) * 0.03 - f.pitch * 0.6));
    step(f, 1 / 60, Math.sin(f.t) * 0.2, up, r.plan !== 'none');
  }
  const off = Math.hypot(f.x - r.x, f.y - r.y, f.z - r.z);
  if (f.end !== r.end || off > 0.01) bad++, console.log('changed:', r.t, r.plan, JSON.stringify(r.b), r.end, '->', f.end, off.toFixed(2));
}
console.log(bad ? `${bad} of ${runs.length} flights changed` : `All ${runs.length} flights match`);
process.exit(bad ? 1 : 0);
