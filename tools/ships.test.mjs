// Checks the ships: the cruiser's numbers agree with her model, and ships at anchor or under way can be hit.   node tools/ships.test.mjs
import fs from 'fs';
import path from 'path';
import { SHIPS } from '../src/data/ships.js';
import { kindOf } from '../src/data/silos.js';
import { HULLS, modelOf } from '../src/data/targets.js';
import { BASIC } from '../src/data/weapons.js';
import { makePlace, land, spot } from '../src/sim/land.js';
import { sail, touches } from '../src/sim/ships.js';
import { startRun, stepRun, fire } from '../src/sim/mission.js';
import { lineTo } from '../src/sim/flight.js';
let bad = 0;
const ok = (what, yes, more = '') => (console.log(yes ? 'ok   ' : 'WRONG', what, more), yes || bad++),
  models = path.join(import.meta.dirname, '../assets/models');
// The named parts of a model and where they sit, straight from the file.
function parts(name) {
  const b = fs.readFileSync(`${models}/${name}.glb`),
    { nodes } = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))),
    at = {};
  const walk = (i, [x, y, z]) => {
    const n = nodes[i],
      [a, b, c] = n.translation || [0, 0, 0];
    at[n.name] = [x + a, y + b, z + c];
    for (const k of n.children || []) walk(k, at[n.name]);
  };
  const kids = new Set(nodes.flatMap(n => n.children || []));
  nodes.forEach((_, i) => kids.has(i) || walk(i, [0, 0, 0]));
  return at;
}
const close = (a, b, by) => a && Math.abs(a - b) <= by;

for (const [name, S] of Object.entries(SHIPS)) {
  const at = parts(name),
    cells = parts(`silos_${S.side || 'red'}`);
  ok(`every ${name} hatch is where her model has it`, S.hatches.every((h, i) => { const p = at[`hatch_${i}`]; return p && Math.abs(p[0] - h.x) < (h.tube ? 2 : 0.1) && Math.abs(p[2] - h.z) < 0.1; }));
  ok(`${name}: plain lids for when she is far off, and her own cells for when she isn't`, at.lids && S.hatches.every(h => ['cell', 'lid'].every(k => cells[kindOf(h, S.side)[k]])));
  if (name === 'boat') continue; // her guns are fitted by hand in ship.js
  ok(`${name}: long-range lids match`, (S.longsams || []).every(m => close(at[m.node]?.[0], m.x, 2) && Math.sign(at[m.node][2]) === Math.sign(m.z)));
  ok(`${name}: guns and launchers match`, [...S.mounts, ...(S.sams || [])].every(m => { const tip = at[m.node + (/gun/.test(m.node) ? '_barrels' : '_arms')]; return close(at[m.node]?.[0], m.x, 0.3) && tip && close(tip[1], m.y, 0.3); }));
}
const C = SHIPS.cruiser;
ok('two side tubes, and enough long hatches', C.hatches.filter(h => h.tube).length === 2 && C.hatches.filter(h => h.long).length >= 4);
ok('every hull has a model', Object.keys(HULLS).every(k => fs.existsSync(`${models}/${k}.glb`)));

// sail a ship round its course
const [m] = makePlace([{ id: 's', kind: 'ship', model: 'frigate', hp: 1, moves: true, course: [[300, 0], [300, 900], [700, 900]] }], true);
let far = 0;
for (let t = 0; t < 400; t += 0.1) sail(m, 0.1), (far = Math.max(far, m.L));
ok('a ship under way follows its course', far > 600 && m.leg > 2, `leg ${m.leg}`);
ok('open sea has no land in it', land(makePlace([{ id: 's', kind: 'ship', hp: 1 }], true), 2500, 0) < 0);
m.heading = 0;
ok('hits follow the way it points', touches(m, m.L + 60, 5, m.z) && !touches(m, m.L, 5, m.z + 60));

// fire at one at anchor and one under way, steering straight in
for (const moves of [false, true])
  for (const ship of ['boat', 'cruiser', 'escort', 'thornhaven']) {
    const run = startRun(
      { id: 't', ship, open: true, route: [[-1600, -300], [-1500, 2500]], targets: [{ id: 'x', kind: 'ship', model: 'destroyer', name: 'x', must: true, hp: 1, L: 300, z: 200, heading: 1.4, moves }] },
      SHIPS[ship].hatches.map(h => ({ ...BASIC, motor: h.long ? 'long' : 'std' })),
    );
    fire(run, SHIPS[ship].hatches.length - 1, run.sites[0]);
    let f, end;
    for (let i = 0; i < 60 * 90 && !end; i++) {
      f = run.flights[0] || f;
      const T = f && lineTo(f),
        want = T && T.flat < 350 ? 9 : 16;
      stepRun(run, 1 / 60, f, f ? { x: Math.max(-1, Math.min(1, T.off * 3 || 0)), y: Math.max(-0.6, Math.min(0.9, (want - f.y) * 0.03 - f.pitch * 0.6)), held: true } : { x: 0, y: 0, held: false });
      end = f?.end;
    }
    const s = run.sites[0],
      z = spot(s)[2];
    for (let t = 0; t < 60; t += 0.1) sail(s, 0.1);
    ok(`${ship} against one ${moves ? 'under way' : 'at anchor'}`, end === 'hit' && s.dead && s.way === 0, `${end}, it stopped ${Math.round(spot(s)[2] - z)} m on`);
  }
ok('the campaign knows every hull it casts', ['marl1', 'lead', 'friend', 'sweeper', 'oldboat'].every(id => HULLS[modelOf({ id })]));
console.log(bad ? `${bad} wrong` : 'All good');
process.exit(bad ? 1 : 0);
