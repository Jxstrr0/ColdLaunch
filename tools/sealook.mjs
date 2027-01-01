// Pictures of the water and the sky: from the ship, from low over the waves, from high up, and towards the sun.
// node tools/sealook.mjs <out folder> [light:sea,light:sea...] [views] [width] [height]     LOOK=grand: as a computer draws it
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , out = '/tmp/sea', skies = 'overcast:rough', views = 'title,low,high,sun', w = 760, h = 430] = process.argv; fs.mkdirSync(out, { recursive: true });
const VIEWS = {
  title: { eye: [46, 7, 38], look: [0, 7, 0] }, // the ship from a small boat
  astern: { eye: [-70, 22, 18], look: [20, 6, 0] }, // over her shoulder
  low: { eye: [300, 9, 40], look: [500, 0, 60], fov: 72 }, // a missile skimming the waves
  high: { eye: [300, 60, 40], look: [620, 0, 60], fov: 66 }, // and higher up
  top: { eye: [300, 230, 40], look: [800, 0, 60], fov: 66 },
  road: { eye: [-200, 70, 90], look: [-60, 0, 0], fov: 60 }, // the wake, from a helicopter
  sky: { eye: [300, 420, 40], look: [1500, 0, 60], fov: 66 }, // cloud shadows
  sun: { eye: [-20, 8, -60], look: [150, 14, -40.8], fov: 66, sun: true },
  down: { eye: [120, 14, 60], look: [130, 0, 66], fov: 60 }, // straight down at it
};
const type = { html: 'text/html', js: 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1500))); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:${srv.address().port}/tools/sealook.html?look=${process.env.LOOK || 'full'}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 40000 });
for (const s of skies.split(',')) for (const v of views.split(',')) {
  const [light, sea] = s.split(':');
  console.log(light, sea, v, JSON.stringify(await p.evaluate(o => SEA(o), { light, sea, times: 3, ...VIEWS[v] }))); await p.screenshot({ path: `${out}/${light}-${v}.jpg`, type: 'jpeg', quality: 90 });
}
await b.close(); srv.close();
