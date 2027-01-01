// Flies a handful of shots that go wrong, each in its own way, and saves the card that says why, then the debrief.
// node tools/whylook.mjs <folder> [width] [height] [only cases with this in their name]
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/why', w = 390, h = 664, only = ''] = process.argv;
fs.mkdirSync(out, { recursive: true });
// mission, build, and how your thumb behaves: high is the height you hold, dive how far out you press Dive. way is how one that
// flies itself goes in, aside how far off the mark the route ends.
const CASES = {
  'high-over-radar': ['m1', { }, { high: 150, dive: 250 }],
  'level-at-guns': ['m2', { head: 'heavy' }, { high: 30, dive: 300, at: 'harrow' }],
  'light-on-concrete': ['m2', { gadget: 'kick' }, { high: 230, dive: 210, at: 'harrow', kick: true, tough: true }],
  'never-dived': ['m1', { }, { high: 15, dive: 0 }],
  'too-far': ['m3', { }, { high: 25, dive: 0 }],
  'west-level-at-guns': ['w1', { }, { high: 40, dive: 200, at: 'barn' }],
  'island-battery': ['m6', { frame: 'topolka', motor: 'long', eye: 'sharp', brain: 'route' }, { way: 'low', at: 'farrow' }],
  'wrong-mark': ['m9', { frame: 'topolka', motor: 'long', eye: 'sharp', brain: 'route' }, { way: 'low', at: 'ostenbunker', aside: 1500 }],
  'jammed': ['m8', { frame: 'topolka', motor: 'long', eye: 'sharp', brain: 'route' }, { way: 'low', at: 'tarn' }],
  'west-ships': ['w6', { frame: 'tollgate', motor: 'jet', eye: 'zoom', brain: 'maps' }, { way: 'mid', at: 'tarl1' }],
};
for (const [name, c] of Object.entries(CASES)) {
  if (!name.includes(only)) continue;
  const tab = await openGame(w, h),
    { p } = tab;
  const told = await p.evaluate(async ([id, parts, how]) => {
    const M = await import('/src/sim/mission.js'),
      { open, fresh } = await import('/campaign/campaign.js'),
      { placed } = await import('/src/data/places.js'),
      { planFor } = await import('/src/sim/guidance.js'),
      { bridge } = await import('/src/screens/bridge.js'),
      { after } = await import('/src/screens/after.js'),
      { lineTo } = await import('/src/sim/flight.js'),
      { floorAt } = await import('/src/sim/land.js'),
      { basic } = await import('/src/data/weapons.js'),
      { play } = await import('/src/game.js'),
      W = await import('/src/world/index.js'),
      show = await import('/src/show.js'),
      G = GAME.game,
      side = id[0] === 'w' ? 'blue' : 'red';
    play(side);
    GAME.save.story.at = +id.slice(1) - 1;
    GAME.save.lab.data = 5;
    GAME.save.lab.own.push(...Object.values(parts));
    const mission = placed(open({ ...fresh(side), at: +id.slice(1) - 1 }));
    await W.setShip(mission.ship);
    const run = (G.run = M.startRun(mission, [], {}));
    for (const q of run.hatches) q.b = { ...basic(side), ...parts };
    Object.assign(G, { heard: {}, f: null, target: null, hatch: 4 });
    show.open(run);
    GAME.hold = GAME.blind = true;
    GAME.go(bridge);
    const m = run.sites.find(s => s.id === how.at) || run.sites.find(s => s.must);
    run.sites.forEach(s => (s.shells = 0)); // nobody shoots back at the ship while it waits
    if (how.tough) run.sites.forEach(s => (s.guns = 0));
    // wait until she is level with it
    for (let t = 0; t < 500 && !how.way && Math.abs(m.z - run.ship.z) > 90; t += 1 / 30) M.stepRun(run, 1 / 30);
    run.ev.length = 0;
    const plan = how.way ? planFor(m, how.way, run.ship, M.known(run)) : undefined;
    if (how.aside) plan.dest.z += how.aside;
    m.hidden = false;
    if (!M.fire(run, 4, m, plan)) throw Error(`could not fire: ${JSON.stringify([run.hatches[4].state, run.home, run.t, run.ship.z, m.z])}`);
    for (let t = 0; t < 400; t += 1 / 30) {
      const f = run.flights[0];
      if (f && f.stage === 1) {
        const T = lineTo(f);
        if (T.flat < how.dive) f.dive = true;
        const up = Math.max(...[0, 60, 120, 200].map(d => floorAt(f.m, f.x + d * Math.cos(f.yaw), f.z + d * Math.sin(f.yaw)))) + how.high;
        if (how.kick && T.d < 480) GAME.extra();
        Object.assign(GAME.inp, f.dive ? { held: false } : { held: true, x: 0, y: Math.max(-0.6, Math.min(0.9, (up - f.y) * 0.03 - f.pitch * 0.6)) });
      }
      GAME.frame(1 / 30);
      if (run.shots[0]?.end) break;
    }
    const f = run.shots[0];
    if (GAME.view !== 'after') GAME.go(after, f);
    run.flights.length = 0;
    for (let t = 0; t < 5; t += 1 / 30) GAME.frame(1 / 30);
    return `${f?.end}: ${document.querySelector('#sheet').innerText.replace(/\s*\n+/g, ' | ')}`;
  }, c);
  await tab.draw();
  console.log(name, '\n  ', told);
  for (const x of await tab.audit()) console.log('   LOOK', x);
  await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 });
  if (tab.errors) console.log('   ERRORS', tab.errors);
  await tab.close();
}
