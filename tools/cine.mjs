// Sails the first patrol, then watches the replays and takes photos, and saves pictures of both.
// node tools/cine.mjs <folder for pictures> [width] [height]      needs Playwright
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/cine', w = 390, h = 760] = process.argv;
fs.mkdirSync(out, { recursive: true });
const tab = await openGame(w, h),
  { p } = tab;
let n = 0;
const shot = async l => {
    await tab.draw();
    for (const x of await tab.audit()) console.log(`${l}: ${x}`);
    await p.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${l}.jpg`, type: 'jpeg', quality: 85 });
  },
  tap = s => p.evaluate(s => {
    const e = document.querySelector(s);
    if (!e || e.disabled) throw Error('cannot tap ' + s);
    e.click();
  }, s),
  wait = s => p.waitForSelector(s, { state: 'attached', timeout: 8000 }),
  // Let s seconds pass, flying low and diving late.
  run = (s, until) => p.evaluate(([s, until]) => {
    const A = GAME;
    A.hold = A.blind = true;
    for (let t = 0; t < s && A.view !== until; t += 1 / 30) {
      const f = A.game.f;
      if (f && !f.end) {
        const T = A.S.lineTo(f);
        if (T.flat < 300 && !f.dive) A.dive();
        Object.assign(A.inp, f.dive ? { held: false } : { held: true, x: 0, y: Math.max(-0.6, Math.min(0.9, (16 - f.y) * 0.03 - f.pitch * 0.6)) });
      }
      A.frame(1 / 30);
    }
    A.blind = false;
    return A.view;
  }, [s, until]),
  state = () => p.evaluate(() => JSON.stringify(GAME.game.run.sites.map(m => [m.name, m.dead, m.hp, m.L, m.z]))),
  check = (what, yes) => yes || (console.log('WRONG: ' + what), (process.exitCode = 1));

await p.evaluate(() => ((GAME.save.flown = 1), GAME.go(GAME.screens.port)));
for (const s of ['#next', '#next', '#next']) await run(0.3), await tap(s);
await run(28);
// A photo of a launch, by way of the menu.
await tap('#fire');
await p.waitForTimeout(250);
await run(1.5);
// Pressed and then thought better of, before the camera's file is here: no camera.
await p.evaluate(() => { for (const s of ['#pause', '#mn-photo', '#mn-on']) document.querySelector(s).click(); });
await p.waitForTimeout(300);
check('the camera came out after Carry on', await p.evaluate(() => !GAME.game.held && !document.querySelector('.photo, #menu > *')));
await tap('#pause');
await tap('#mn-photo');
await wait('#ph-take');
// A missile's own camera changing the picture doesn't change the film.
check('the film is lost in the sensor view', await p.evaluate(() => { const c = document.querySelector('#c'); c.style.filter = 'sepia(1)'; const is = getComputedStyle(c).filter; c.style.filter = ''; return is === 'none'; }));
await run(0.1);
await shot('photo-launch');
const clock = () => p.evaluate(() => GAME.game.run.t);
let at = await clock();
await run(1);
check('the clock ran while the camera was out', (await clock()) === at);
await p.dispatchEvent('#ph-run', 'pointerdown');
await run(2.4);
await p.dispatchEvent('#ph-run', 'pointerup');
check('time did not creep a quarter as fast', Math.abs((await clock()) - at - 0.6) < 0.1);
await tap('[data-what="ship"]');
await tap('#ph-shape');
await tap('#ph-film');
await p.mouse.move(150, 120);
await p.mouse.down();
await p.mouse.move(210, 130, { steps: 4 });
await p.mouse.up();
await run(0.1);
await shot('photo-ship');
await tap('#ph-take');
await wait('.ph-print img');
await p.waitForTimeout(200);
const size = await p.evaluate(() => { const i = document.querySelector('.ph-print img'); return [i.naturalWidth, i.naturalHeight]; });
check('the photo is not wide: ' + size, Math.abs(size[0] / size[1] - 16 / 9) < 0.01);
fs.writeFileSync(`${out}/photo.jpg`, Buffer.from(await p.evaluate(async () => {
  const i = document.querySelector('.ph-print img'), c = document.createElement('canvas');
  c.width = i.naturalWidth; c.height = i.naturalHeight;
  c.getContext('2d').drawImage(i, 0, 0);
  return c.toDataURL('image/jpeg', 0.9).split(',')[1];
}), 'base64'));
await shot('photo-print');
await tap('#ph-more');
for (let i = 0; i < 3; i++) await tap('#ph-shape'), await tap('#ph-film');
await tap('#ph-back');
await tap('#mn-on');
at = await clock();
await run(0.5);
check('the patrol did not carry on', (await clock()) > at);

// Fly until something hits, watch it again from that card, then from the debrief.
for (let i = 0; i < 6 && !(await p.evaluate(() => GAME.game.run.shots.some(f => f.end === 'hit'))); i++) {
  await run(90, 'after');
  await run(5);
  if (await p.$('#bk')) {
    if (await p.evaluate(() => GAME.game.run.shots.at(-1).end === 'hit')) break;
    await tap('#bk');
  }
  await run(1);
  await p.evaluate(() => GAME.screens.bridge && document.querySelector('#tabs [data-tab="missiles"]').click());
  await run(0.5);
  await p.evaluate(() => document.querySelector('#fire')?.click());
  await p.waitForTimeout(250);
}
const watch = async (key, name) => {
  await tap(key);
  await wait('#rl-back');
  // every second of it
  for (let i = 0; i < 20; i++) {
    await run(i < 11 ? 1 : 0.5);
    await shot(`${name}-${i}`);
  }
};
if (await p.$('#again')) {
  const was = await state();
  await watch('#again', 'again');
  await tap('#rl-photo');
  await run(0.1);
  await shot('photo-in-replay');
  await tap('#ph-back');
  await tap('#rl-back');
  await run(0.1);
  check('the replay left something changed', was === (await state()));
  await shot('back');
  await tap('#bk');
}
console.log(await run(500, 'debrief'));
await run(0.5);
await shot('debrief');
if (await p.$('#watch')) {
  await watch('#watch', 'best');
  await tap('#rl-angle');
  await run(0.3);
  await shot('angle-2');
  await tap('#rl-angle');
  await run(3);
  await shot('angle-3');
  await tap('#rl-back');
  await run(0.2);
  await shot('debrief-after');
} else check('nothing hit, so there was no replay to watch', false);
console.log(tab.errors ? tab.errors + ' errors' : 'No errors');
await tab.close();
