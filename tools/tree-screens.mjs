// Opens the research, chart and guidance screens at phone size with made-up progress and saves pictures.
//   node tools/tree-screens.mjs <folder>
import { createRequire } from 'module';
import fs from 'fs';
import http from 'http';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'),
  root = path.resolve(import.meta.dirname, '..'),
  out = process.argv[2] || '/tmp/shots';
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.html': 'text/html' };
const style = fs.readFileSync(root + '/index.html', 'utf8').match(/<style>[\s\S]*?<\/style>/)?.[0] || '';
const page = `<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="css/fonts.css">${style}<link rel="stylesheet" href="css/console.css"><link rel="stylesheet" href="css/tree.css"><body style="background:#6f8f92"><div id="app"></div>`;
const srv = http
  .createServer((q, r) => {
    const u = q.url.split('?')[0],
      f = path.join(root, u);
    if (u === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end(page);
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }).end(fs.readFileSync(f));
  })
  .listen(0);
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 390, height: 760 }, hasTouch: true });
let bad = 0;
p.on('pageerror', e => (bad++, console.log('ERR', e.message)));
await p.goto(`http://localhost:${srv.address().port}/`);
const shot = n => p.screenshot({ path: `${out}/${n}.png` }),
  check = (name, yes) => (yes || bad++, console.log((yes ? 'ok    ' : 'WRONG ') + name));

// Research, part way through stage 2.
await p.evaluate(async () => {
  const R = await import('/src/sim/research.js'),
    S = await import('/src/screens/research.js');
  (await import('/src/ui/console.js')).paint();
  window.lab = R.newLab();
  lab.data = 7;
  for (const i of ['big', 'heavy', 'sharp', 'decoy']) lab.own.push(i);
  R.grant(lab, 'stage2');
  lab.hints.push('kick', 'link');
  S.openResearch(document.querySelector('#app'), lab, () => (window.closed = true));
});
await shot('research-1');
await p.tap('[data-id=kick]');
await shot('research-2');
await p.tap('#rs-learn');
check('research spends data and teaches the part', await p.evaluate(() => lab.own.includes('kick') && lab.data === 4));
await p.locator('[data-id=pack]').scrollIntoViewIfNeeded();
await p.tap('[data-id=pack]');
await shot('research-3');
check('what the story brings is not for sale', !(await p.locator('#rs-learn').count()));
await p.tap('[data-id=vane]');
check('a part you cannot afford cannot be bought', await p.isDisabled('#rs-learn'));
check('nothing sticks out sideways', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.rs-list').scrollWidth <= document.querySelector('.rs-list').clientWidth));
await p.locator('.rs-ship').scrollIntoViewIfNeeded();
await p.tap('[data-id=fuses]');
await shot('research-4');
await p.tap('#rs-close');

// The chart, for the far station.
await p.evaluate(async () => {
  const { PROVING, provingMission } = await import('/src/data/proving.js'),
    M = await import('/src/sim/mission.js'),
    C = await import('/src/screens/chart.js');
  window.go = (id, build, most) => {
    const t = PROVING.find(q => q.id === id);
    window.run = M.startRun(provingMission(t), Array(6).fill(build));
    window.sent = undefined;
    C.openChart(document.querySelector('#app'), { run, site: run.sites.find(s => !s.dummy), build, most }, (plan, n) => (window.sent = { plan, n }));
  };
  go('station', { frame: 'topolka', motor: 'long', brain: 'route', eye: 'match' }, 3);
});
await shot('chart-1');
const box = await p.locator('.ch-map').boundingBox();
await p.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height * 0.5);
await p.touchscreen.tap(box.x + box.width * 0.75, box.y + box.height * 0.25);
await p.tap('[data-way=top]');
await p.touchscreen.tap(box.x + box.width * 0.2, box.y + box.height * 0.6);
await p.tap('#ch-undo'); // takes back the turn put down last, wherever it is on the route
await shot('chart-2');
await p.tap('#ch-zoom');
await shot('chart-4');
await p.tap('#ch-go');
// the first draft already turns in at the mouth of the inlet
check('the chart hands back a route with your two turns added, in order', await p.evaluate(() => sent.plan.points.length === 3 && sent.plan.points[0].x < Math.min(sent.plan.points[1].x, sent.plan.points[2].x) && sent.plan.way === 'top' && sent.n === 1));
await p.evaluate(() => go('runner', { frame: 'topolka', motor: 'long', brain: 'route' }, 2));
await shot('chart-3');

// In flight: two autopilots, then a pack that asks.
await p.evaluate(async () => {
  const { PROVING, provingMission } = await import('/src/data/proving.js'),
    M = await import('/src/sim/mission.js'),
    G = await import('/src/sim/guidance.js'),
    U = await import('/src/screens/guide.js');
  window.fly = (id, build, until) => {
    const el = document.querySelector('#app');
    el.innerHTML = '<div style="position:fixed;inset:0;pointer-events:none" id="g"></div>';
    window.run = M.startRun(provingMission(PROVING.find(q => q.id === id)), Array(6).fill(build));
    const site = run.sites.find(s => !s.dummy),
      plan = G.planFor(site);
    M.fire(run, 0, site, plan);
    M.fire(run, 1, site, plan);
    window.guide = U.makeGuide(el.firstChild, { run, watch: f => (window.seen = f), screen: () => ({ x: 250, y: 330, front: true }) });
    let asked = 0;
    while (run.t < 200 && !(until === 'ask' ? asked && ++asked > 60 : run.t > until)) {
      M.stepRun(run, 1 / 30);
      for (const e of run.ev.splice(0)) guide.hear(e), (asked ||= +(e.on === 'ask'));
    }
    window.seen = run.flights[0];
    guide.tick(seen);
  };
  fly('radar', { motor: 'long', brain: 'auto' }, 11);
});
await shot('guide-1');
await p.tap('.gd-take');
check('take over works', await p.evaluate(() => (guide.tick(seen), seen.taken === true)));
await p.tap('.gd-chips button:nth-child(2)');
check('tapping a chip changes missile', await p.evaluate(() => seen === run.flights[1]));
await p.evaluate(() => fly('fort', { frame: 'kochan', motor: 'long', head: 'heavy', brain: 'pack' }, 'ask'));
await shot('guide-2');
await p.tap('.gd-ask button:last-of-type');
check('the pack takes your answer', await p.evaluate(() => !!run.flights[0].pack.pick));
await b.close();
srv.close();
console.log(bad ? bad + ' wrong' : 'All good');
process.exit(bad ? 1 : 0);
