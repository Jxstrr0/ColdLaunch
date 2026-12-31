// Plays the first patrol at phone size, stepping the clock by hand, and saves pictures.
// node tools/play.mjs <folder for pictures> [width] [height]      needs Playwright
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/shots', w = 390, h = 760] = process.argv;
fs.mkdirSync(out, { recursive: true });
const tab = await openGame(w, h),
  { p } = tab;

const T0 = Date.now();
let n = 0;
const shot = async l => {
    // Headless Chromium sometimes leaves the 3D picture out behind a scrolling card, so show a copy of it as the page's background.
    await p.evaluate(async () => {
      GAME.blind = false;
      GAME.frame(0.001);
      const c = document.querySelector('#c');
      document.querySelector('#window').style.background = `url(${c.toDataURL()}) 0 0 / 100% 100%`;
      c.style.visibility = 'hidden';
      await new Promise(r => setTimeout(r, 60));
    });
    // Nothing may stand in front of the view.
    const over = await p.evaluate(() => {
      const w = document.querySelector('#window').getBoundingClientRect();
      return [...document.querySelectorAll('#desk, #sheet, #plan > *, body > div:not(#frame)')].filter(e => {
        const r = e.getBoundingClientRect();
        return r.width && r.height && r.left < w.right - 1 && r.right > w.left + 1 && r.top < w.bottom - 1 && r.bottom > w.top + 1;
      }).map(e => e.id || e.className);
    });
    if (over.length) throw Error(`${over} covers the view at ${l}`);
    if (process.env.TIME) console.log(l, ((Date.now() - T0) / 1000).toFixed(1));
    for (const x of await tab.audit()) console.log(`${l}: ${x}`);
    await p.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${l}.jpg`, type: 'jpeg', quality: 85 });
  },
  tap = s =>
    p.evaluate(s => {
      const e = document.querySelector(s);
      if (!e || e.disabled) throw Error('cannot tap ' + s);
      e.click();
    }, s),
  text = () => p.evaluate(() => document.querySelector('#sheet').innerText.replace(/\n+/g, ' | ')),
  desk = () => p.evaluate(() => document.querySelector('#desk').innerText.replace(/\n+/g, ' | ')),
  station = id => tap(`#tabs [data-tab="${id}"]`),
  // Let s seconds pass, or stop early when the screen changes to `until`. how flies the watched missile.
  run = (s, until, how) =>
    p.evaluate(
      ([s, until, how]) => {
        const A = GAME;
        A.hold = A.blind = true;
        for (let t = 0; t < s && A.view !== until; t += 1 / 30) {
          const f = A.game.f;
          if (how && f && !f.end) {
            const T = A.S.lineTo(f);
            if (T.flat < (how === 'low' ? 300 : 210) && !f.dive) A.dive();
            const want = how === 'low' ? 16 : 230;
            Object.assign(A.inp, f.dive ? { held: false } : { held: true, x: 0, y: Math.max(-0.6, Math.min(0.9, (want - f.y) * 0.03 - f.pitch * 0.6)) });
          }
          A.frame(1 / 30);
        }
        A.blind = false;
        return A.view;
      },
      [s, until, how],
    );
const flat = () => p.evaluate(() => { const s = document.querySelector('#sheet .body'); return s.scrollWidth - s.clientWidth; });

await run(1);
await shot('first-time');
// after that first card a new player goes straight to sea, so look at the cards everyone else gets
await p.evaluate(() => ((GAME.save.flown = 1), GAME.go(GAME.screens.port)));
await run(1);
await shot('port');
await tap('#next');
await run(0.3);
await shot('briefing');
console.log(await text(), '\nsideways overflow', await flat());
await tap('#next');
await run(0.5);
await shot('loadout');
console.log(await text(), '\nsideways overflow', await flat());
await tap('#research');
await shot('research');
await tap('#rs-close');
await tap('[data-s="fins"]');
await tap('#next');
await run(6);
await shot('deck');
console.log(await desk());
// Refit at sea, then work the desk: the card has to be gone, and no key on the desk may bring it back.
await tap('#refit');
await run(0.3);
await tap('#next');
await run(0.3);
for (const key of ['.ms-hatches [data-h="2"]', '.ms-targets [data-t]', '.ms-hatches [data-h="0"]']) {
  await tap(key);
  if (await p.evaluate(() => !!document.querySelector('#sheet').innerHTML)) throw Error(`${key} opened a card over the window`);
}
await station('gun');
await run(4);
await shot('gun');
await tap('[data-look="ship"]');
await run(0.5);
await shot('gun-from-outside');
await station('missiles');
await run(25);
if (await p.$('#fast')) await tap('#fast');
await run(3);
await shot('deck-later');
await tap('#fire');
await p.waitForTimeout(250);
for (const [d, l] of [[0.7, 'hatch'], [0.6, 'pop'], [0.65, 'tip']]) {
  await run(d);
  await shot('launch-' + l);
}
await p.waitForTimeout(400);
await tap('#fire');
await p.waitForTimeout(250);
await run(1.4);
await shot('launch-second');
console.log(await run(8, 'fly'));
await run(2, '', 'low');
await shot('fly');
await tap('[data-look="sensor"]');
await run(1, '', 'low');
await shot('sensor');
await tap('[data-look="missile"]');
await station('missiles');
await tap('#fire');
await p.waitForTimeout(250);
await tap('[data-look="missile"]');
await run(1.2, '', 'low');
await shot('fly-while-launching');
console.log(await run(60, 'after', 'low'));
await run(0.7);
await shot('end');
console.log(await run(60, 'fly'));
await station('missiles');
for (let i = 0; i < 90 && !(await p.evaluate(() => !document.querySelector('#tv').hidden)); i++) await run(0.5);
await shot('monitor');
await run(3);
await shot('monitor-end');
await station('fly');
for (let i = 0; i < 90 && !(await p.$('#bk')); i++) await run(2, '', 'low');
await run(1);
await shot('why');
console.log(await text());
await tap('#bk');
console.log(await run(400, 'debrief', 'low'));
await run(0.5);
await shot('debrief');
console.log(await text(), '\nsideways overflow', await flat());
await tap('#next');
await run(1);
await shot('next');
console.log(await text());
console.log(tab.errors ? tab.errors + ' errors' : 'No errors');
await tab.close();
