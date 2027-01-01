// A look at the Western desks: sails one Western patrol and saves every screen on the way.
// node tools/westlook.mjs <folder> [patrol 1 to 12] [width] [height]      needs Playwright
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/west', at = 1, w = 390, h = 664] = process.argv,
  act = Math.ceil(at / 4);
fs.mkdirSync(out, { recursive: true });
const tab = await openGame(w, h),
  { p } = tab;
await p.evaluate(async at => {
  const { open } = await import('/campaign/campaign.js'),
    { grant } = await import('/src/sim/research.js'),
    { play } = await import('/src/game.js'),
    { save } = GAME;
  play('blue');
  save.flown = 9;
  for (let i = 0; i < at - 1; i++) for (const g of open({ ...save.story, at: i }).grants || []) grant(save.lab, g);
  save.lab.data = 9;
  save.story.at = at - 1;
  GAME.go(GAME.screens.port);
}, +at);
let n = 0;
const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.disabled) throw Error('cannot tap ' + s); e.click(); }, s),
  run = s => p.evaluate(s => { GAME.hold = GAME.blind = true; for (let t = 0; t < s; t += 1 / 30) GAME.frame(1 / 30); GAME.blind = false; }, s),
  shot = async l => {
    await tab.draw();
    for (const x of await tab.audit()) console.log(`${l}: ${x}`);
    await p.screenshot({ path: `${out}/${at}-${String(n++).padStart(2, '0')}-${l}.jpg`, type: 'jpeg', quality: 88 });
  };
await run(0.5);
await shot('port');
await tap('#next'), await run(0.3);
await shot('briefing');
while ((await p.evaluate(() => GAME.view)) !== 'loadout') await p.evaluate(() => document.querySelector('#next')?.click()), await run(1); // an act opens with a few more cards
await shot('loadout');
await tap('#research');
await shot('research');
await tap('#rs-close');
await tap('#next'), await run(6);
await run(1);
await shot('deck');
await tap('#tabs [data-tab="gun"]'), await run(3);
await shot('gun');
await tap('#tabs [data-tab="missiles"]'), await run(act > 1 ? 1 : 25);
if (act > 1) await p.evaluate(() => (document.querySelector('.ms-hatches .big') || document.querySelector('.ms-hatches .long:not(:disabled)'))?.click()), await run(0.3);
await tap('#fire'), await p.waitForTimeout(260);
if (await p.$('#ch-go')) await shot('chart'), await tap('#ch-go');
await run(1.3);
await shot('pop');
await run(0.7);
await shot('tip');
await run(7);
await shot('away');
if (await p.evaluate(() => !document.querySelector('#tabs [data-tab="track"]')?.hidden)) await tap('#tabs [data-tab="track"]'), await run(4), await shot('track');
// through each eye in turn
await p.evaluate(() => document.querySelector('.ts-list button')?.click());
await run(2);
await p.evaluate(() => document.querySelector('[data-look="sensor"]')?.click());
for (const eye of act > 2 ? ['ear', 'scene'] : act > 1 ? ['zoom'] : ['tube']) {
  await p.evaluate(eye => GAME.game.f && (GAME.game.f.b = { ...GAME.game.f.b, eye }), eye);
  await p.evaluate(() => document.querySelector('[data-look="sensor"]')?.click());
  await run(0.5);
  await shot('eye-' + eye);
}
console.log(tab.errors, 'errors');
await tab.close();
