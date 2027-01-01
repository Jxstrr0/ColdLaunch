// Sails the first patrol aboard any ship, for a look at her in the real game: port, deck, gun sight both ways, a launch and a hit.
// node tools/aboard.mjs <folder> <ship> [width] [height]      needs Playwright
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/aboard', ship = 'escort', w = 390, h = 760] = process.argv;
fs.mkdirSync(out, { recursive: true });
const tab = await openGame(w, h),
  { p } = tab;
await p.evaluate(async ship => {
  const { CAMPAIGNS } = await import('/campaign/campaign.js');
  CAMPAIGNS.red.acts[0].missions[0].ship = ship;
  GAME.save.flown = 1;
  GAME.go(GAME.screens.port);
  const W = await import('/src/world/index.js');
  await W.setShip(ship);
}, ship);
const tap = s => p.evaluate(s => document.querySelector(s).click(), s),
  run = s => p.evaluate(s => { GAME.hold = GAME.blind = true; for (let t = 0; t < s; t += 1 / 30) GAME.frame(1 / 30); GAME.blind = false; }, s),
  shot = async l => (await tab.draw(), await p.screenshot({ path: `${out}/${l}.jpg`, type: 'jpeg', quality: 85 })),
  aim = (mount, yaw, pitch) => p.evaluate(([mount, yaw, pitch]) => { const { gun, ship } = GAME.game.run; gun.manned = true; gun.mount = mount; gun.want = { yaw: ship.heading + yaw, pitch }; gun.pitch = pitch; for (const m of gun.mounts) m.yaw = Math.max(-m.arc, Math.min(m.arc, Math.atan2(Math.sin(yaw - m.face), Math.cos(yaw - m.face)))); }, [mount, yaw, pitch]);
await run(0.5);
await shot('0-port');
await tap('#next');
await run(0.3);
await tap('#next');
await run(0.5);
await tap('#next');
await run(6);
await shot('1-deck');
await tap('#tabs [data-tab="gun"]');
for (const [n, m, yaw, pitch] of [['2-bow-ahead', 0, 0, 0.03], ['3-bow-side', 0, 1.5, 0.05], ['4-bow-far', 0, 2.4, 0.03], ['5-stern-astern', 1, 3.14, 0.03], ['6-stern-far', 1, 0.8, 0.03]]) {
  await aim(m, yaw, pitch);
  await run(0.1), await aim(m, yaw, pitch), await run(0.04);
  await shot(n);
}
console.log(tab.errors, 'errors');
await tab.close();
