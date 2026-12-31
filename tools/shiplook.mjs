// Pictures of the ship in the game's own sea and light.  node tools/shiplook.mjs <out folder> [scale]
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , out = '/tmp/look', scale = 1] = process.argv; fs.mkdirSync(out, { recursive: true });
const type = { html: 'text/html', js: 'text/javascript', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const VIEWS = {
  launch: [390, 760, { eye: [74, 7, 34], at: [14, 16, 0], fov: 62, lids: [.6, 1] }],
  bow: [1000, 560, { eye: [66, 11, 40], at: [4, 7, 0], fov: 40 }],
  hatches: [1000, 560, { eye: [33, 19, 13], at: [13, 5, 0], fov: 38, lids: [0, 1, 0, .5, 0, 1] }],
  stern: [1000, 560, { eye: [-58, 17, 34], at: [-6, 7, 0], fov: 40, aim: [Math.PI - .6, .5], weather: 'overcast' }],
};
for (const [n, [w, h, o]] of Object.entries(VIEWS)) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +scale }); p.on('console', m => !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300))); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/tools/shiplook.html`); await p.waitForFunction(() => document.title === 'ready' && window.LOOK, null, { timeout: 30000 });
  console.log(n, JSON.stringify(await p.evaluate(o => LOOK(o), o))); await p.screenshot({ path: `${out}/${n}.png` }); await p.close();
}
await b.close(); srv.close();
