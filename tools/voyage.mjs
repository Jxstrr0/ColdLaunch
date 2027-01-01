// Sails missions through the real screens, one after another, with a decent player's builds. Finds what breaks between
// them: briefings, refits, the debrief, the act's end. patrol.mjs is the one for balance.
// node tools/voyage.mjs [from] [to]      add w for the Western side: voyage.mjs w1 w4
// WATCH=<folder> also watches the best hit of each, and saves pictures of it. SIZE=390x760 is the window for those.
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , a = '1', b = '5'] = process.argv,
  side = a[0] === 'w' ? 'blue' : 'red',
  [from, to] = [a, b].map(n => +n.replace('w', '')),
  { WATCH, SIZE = '390x760' } = process.env,
  tab = await openGame(...SIZE.split('x')),
  { p } = tab;
// Start with everything the story has handed over by then.
await p.evaluate(async ([at, side]) => {
  const { open, fresh } = await import('/campaign/campaign.js'),
    { grant } = await import('/src/sim/research.js'),
    { play } = await import('/src/game.js');
  play(side);
  for (let i = 0; i < at - 1; i++) for (const g of open({ ...fresh(side), at: i }).grants || []) grant(GAME.save.lab, g);
  GAME.save.story.at = at - 1;
  GAME.go(GAME.screens.port);
}, [from, side]);
async function watch(name) {
  fs.mkdirSync(WATCH, { recursive: true });
  const sites = () => p.evaluate(() => JSON.stringify(GAME.game.run.sites.map(m => [m.id, m.dead, m.hp, m.L, m.z, m.heading, m.slid]))),
    was = await sites();
  if (!(await p.$('#watch'))) return console.log('   nothing to watch');
  await p.click('#watch');
  await p.waitForSelector('#rl-back');
  for (let i = 0, left = 3; i < 40 && left; i++) {
    const again = await p.evaluate(() => {
      GAME.blind = true;
      for (let t = 0; t < 1; t += 1 / 30) GAME.frame(1 / 30);
      return document.querySelector('#rl-next').textContent === 'Again';
    });
    if (again && i % 2) left -= 0.5;
    await tab.draw();
    await p.screenshot({ path: `${name}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 85 });
  }
  await p.click('#rl-back');
  if (was !== (await sites())) (console.log('   WRONG: the replay left something changed'), (process.exitCode = 1));
}
for (let n = from; n <= to; n++) {
  const told = await p.evaluate(async () => {
    const { reach, lineTo } = await import('/src/sim/flight.js'),
      { stageOf } = await import('/src/data/weapons.js'),
      { range, known } = await import('/src/sim/mission.js'),
      { floorAt } = await import('/src/sim/land.js'),
      G = GAME,
      $ = q => document.querySelector(q),
      seen = new Set(),
      tap = q => {
        if (!$(q) || $(q).disabled) throw Error(`cannot tap ${q} on ${G.view}: "${$(q)?.textContent}", hatches ${G.game.run?.hatches.map(h => h.state)}, home ${G.game.run?.home}`);
        $(q).click();
      };
    G.hold = G.blind = true;
    const step = s => {
      for (let t = 0; t < s; t += 1 / 30) G.frame(1 / 30);
    };
    const title = $('h1').textContent;
    // the short hatches carry light ones with the kick, the long ones heavy ones
    const S = G.save,
      west = S.story.side === 'blue',
      [light, heavy, deepest, kick, none, short, long] = west ? ['plain', 'hard', 'double', 'jink', 'bare', 'rocket', 'jet'] : ['light', 'heavy', 'deep', 'kick', 'none', 'std', 'long'];
    S.lab.own.push(heavy, kick);
    S.load = [0, 1, 2, 3, 4, 5].map(i => ({ ...S.load[i], head: i < 4 ? light : heavy, gadget: i < 4 ? kick : none, motor: i < 4 ? short : long }));
    step(0.5);
    // through the cards and out to sea. A brand new player skips most of them
    for (let i = 0; i < 9 && G.view !== 'deck'; i++) seen.add(G.view), tap('#next'), step(0.3);
    const run = G.game.run;
    // on the small boat, use the builds above. Later ships keep what the crew loaded, with the warhead the job needs
    const deep = run.sites.some(m => m.must && m.armour > 1);
    run.hatches.forEach((h, i) => (h.b = run.hatches.length > 6 ? { ...h.b, head: h.long ? (deep ? deepest : heavy) : light } : { ...h.b, ...S.load[i] }));
    let t = 0,
      stuck = 0;
    while (G.view !== 'debrief' && t < 1500) {
      t += 1 / 30;
      const f = G.game.f;
      if (f && !f.end && G.view === 'fly') {
        const T = lineTo(f),
          low = !f.m.armour;
        if (T.flat < (low ? 300 : 210) && !f.dive) G.dive();
        if (f.uses && T.d < 480) G.extra();
        const g = Math.max(...[0, 60, 120, 200].map(d => floorAt(f.m, f.x + d * Math.cos(f.yaw), f.z + d * Math.sin(f.yaw)))),
          want = low ? g + 15 : 230;
        Object.assign(G.inp, f.dive ? { held: false } : { held: true, x: 0, y: Math.max(-0.6, Math.min(0.9, (want - f.y) * 0.03 - f.pitch * 0.6)) });
      }
      G.frame(1 / 30);
      seen.add(G.view);
      if ($('#bk')) tap('#bk');
      if (G.view === 'lost' && $('#on')) tap('#on');
      if (G.view === 'deck' && !run.flights.length && !run.launches.length && run.home === null && (stuck += 1 / 30) > 1) {
        stuck = 0;
        const far = m => run.hatches.find(h => h.state === 'ready' && stageOf(h.b) > 2 && reach(h.b) * 0.95 > range(run, m));
        for (const m of known(run).filter(m => !m.dead && !m.friendly && !m.unarmed && (far(m) ? m.must : Math.abs(m.z - run.ship.z) < 350))) {
          const h = far(m) || run.hatches.find(h => h.state === 'ready' && !m.armour === (h.b.head !== heavy) && reach(h.b) * 0.97 > range(run, m))
            || run.hatches.find(h => h.state === 'ready' && !m.armour && reach(h.b) * 0.97 > range(run, m));
          if (!h) continue;
          tap(`[data-t="${m.id}"]`);
          tap(`[data-h="${h.i}"]`);
          step(0.25);
          tap('#fire');
          await new Promise(r => setTimeout(r, 220)); // the switch has a cover that lifts first
          if ($('#ch-go')) tap('#ch-go'), seen.add('chart'); // the first draft of the route will do
          break;
        }
      }
    }
    const out = `${title}: ${$('h1').textContent}, hull ${run.hull}, ${run.shots.map(s => s.m.id + ' ' + s.end).join(', ')}, ${Math.round(t)} s, screens ${[...seen].join(' ')}`;
    return out;
  });
  console.log(n, told);
  if (WATCH) await watch(`${WATCH}/${a[0] === 'w' ? 'w' : ''}${n}`);
  console.log('   then: ' + (await p.evaluate(() => {
    document.querySelector('#next').click();
    for (let t = 0; t < 0.5; t += 1 / 30) GAME.frame(1 / 30);
    return document.querySelector('h1').textContent;
  })));
}
console.log(tab.errors ? tab.errors + ' errors' : 'No errors');
await tab.close();
