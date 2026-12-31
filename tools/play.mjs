// Plays the first patrol at phone size, stepping the clock by hand, and saves pictures.
// node tools/play.mjs <folder for pictures> [width] [height]      needs Playwright
import { createRequire } from 'module';
import fs from 'fs';
import http from 'http';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'),
  root = path.resolve(path.dirname(process.argv[1]), '..'),
  [, , out = '/tmp/shots', w = 390, h = 760] = process.argv,
  TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
fs.mkdirSync(out, { recursive: true });
const srv = http
  .createServer((q, r) => {
    const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(f));
  })
  .listen(0);
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: true });
let errors = 0;
p.setDefaultTimeout(8000);
p.on('console', m => m.type() !== 'log' && !/GPU stall|GL Driver/.test(m.text()) && (errors++, console.log(m.type(), m.text().slice(0, 300))));
p.on('pageerror', e => (errors++, console.log('ERR', e.message, e.stack?.slice(0, 500))));
await p.addInitScript(() => (window.requestAnimationFrame = () => 1));
await p.goto(`http://localhost:${srv.address().port}/`);
await p.waitForFunction(() => window.GAME && !document.querySelector('#boot'), null, { polling: 200, timeout: 60000 });
await p.waitForTimeout(300);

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
    if (process.env.TIME) console.log(l, ((Date.now() - T0) / 1000).toFixed(1));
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
const flat = () => p.evaluate(() => { const s = document.querySelector('#sheet'); return s.scrollWidth - s.clientWidth; });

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
await tap('#next');
await run(6);
await shot('deck');
console.log(await desk());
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
console.log(errors ? errors + ' errors' : 'No errors');
await b.close();
srv.close();
