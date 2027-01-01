// Pictures of the cruiser and the target ships in the game's own sea and light.  node tools/fleetlook.mjs <out folder> [scale] [view,view] [weather]
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , out = '/tmp/look', scale = 1, only, light] = process.argv; fs.mkdirSync(out, { recursive: true });
const type = { html: 'text/html', js: 'text/javascript', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const group = [{ id: 'lead', model: 'flagship', L: 300, z: 0, heading: 1.57, moves: true }, { id: 'left', model: 'frigate', L: 380, z: -230, heading: 1.57, moves: true }, { id: 'right', model: 'destroyer', L: 640, z: 190, heading: 1.57, moves: true }];
const VIEWS = {
  launch: [390, 760, { own: 'cruiser', eye: [100, 12, 39], at: [40, 23, 0], fov: 62, lids: [0, 0, 0, 0, 0, .6, 1] }],
  launchescort: [390, 760, { own: 'escort', eye: [80, 8.5, 35.5], at: [18, 18, 0], fov: 49, lids: [0, .6, 1, 0, 0, 1] }],
  lidsaft: [1000, 560, { own: 'escort', eye: [7, 19, 3], at: [19, 8, 0], fov: 45, lids: [0, 0, 0, 1] }],
  lids: [1000, 560, { own: 'escort', eye: [36, 17, 12], at: [16, 8, 0], fov: 45, lids: [0, 0, 0, 1] }],
  launchthorn: [390, 760, { own: 'thornhaven', eye: [108, 13, 40], at: [46, 24, 0], fov: 49, lids: [0, .6, 1, 0, 0, 1, 0, 0, 0, 0, 1] }],
  lidsthorn: [1000, 560, { own: 'thornhaven', eye: [76, 26, 14], at: [51, 12, 0], fov: 48, lids: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1] }],
  aftthorn: [1000, 560, { own: 'thornhaven', eye: [-92, 26, -22], at: [-40, 11, 0], fov: 50 }],
  lidsboat: [1000, 560, { own: 'boat', eye: [27, 14, 9], at: [14, 5.5, 0], fov: 45, lids: [0, 1, 0, 0, 1] }],
  lidscruiser: [1000, 560, { own: 'cruiser', eye: [60, 24, 13], at: [41, 9, 0], fov: 45, lids: [0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }],
  // the launch cells from close by: one ready, one that has fired
  cellboat: [1000, 560, { own: 'boat', eye: [23.5, 10.6, 5.2], at: [14.6, 5.6, 0], fov: 50, lids: [0, 0, 0, 1, 1], spent: [0, 0, 0, 0, 1] }],
  cellcruiser: [1000, 560, { own: 'cruiser', eye: [55, 15.4, 5.5], at: [44.6, 9.6, 0], fov: 50, lids: [0, 0, 0, 0, 0, 1, 0, 0, 1], spent: [0, 0, 0, 0, 0, 1] }],
  celltube: [1000, 560, { own: 'cruiser', eye: [49.5, 13.8, 2.6], at: [37, 11.6, 7.4], fov: 50, lids: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] }],
  cellescort: [1000, 560, { own: 'escort', eye: [27, 12.6, 5.2], at: [18, 7.6, 0], fov: 50, lids: [0, 0, 0, 1, 1], spent: [0, 0, 0, 0, 1] }],
  cellthorn: [1000, 560, { own: 'thornhaven', eye: [54.5, 17.5, 5.4], at: [46, 11.6, 0], fov: 50, lids: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1], spent: [0, 1] }],
  cruiser: [1000, 560, { own: 'cruiser', eye: [150, 26, 95], at: [6, 9, 0], fov: 44 }],
  group: [1000, 560, { ships: group, of: 'lead', eye: [-170, 34, 190], at: [50, 4, 0], fov: 50, t: 5 }],
  hit: [1000, 560, { ships: [{ id: 'd', model: 'destroyer', L: 300, z: 0, heading: 1.2 }], dead: ['d'], of: 'd', eye: [-120, 32, 60], at: [0, 10, 0], fov: 55, t: 22 }],
  hitpatrol: [1000, 560, { ships: [{ id: 'd', model: 'patrol', side: 'red', L: 300, z: 0, heading: 1.2 }], dead: ['d'], of: 'd', eye: [-85, 22, 45], at: [0, 8, 0], fov: 50, t: 22 }],
  redcruiser: [1000, 560, { own: 'thornhaven', ships: [{ id: 'd', model: 'cruiser', side: 'red', L: 300, z: 0, heading: 1.2, moves: true }, { id: 'e', model: 'boat', side: 'red', L: 380, z: 90, heading: 1.2 }], of: 'd', eye: [-130, 30, 70], at: [10, 10, 0], fov: 55, t: 5 }],
  disguise: [1000, 560, { ships: [{ id: 'b', model: 'barge', dummy: true, L: 300, z: 0, heading: 1.3 }], of: 'b', eye: [-110, 22, 50], at: [0, 6, 0], fov: 50, t: 3 }],
  hurt: [1000, 560, { eye: [44, 15, 40], at: [0, 5, 0], fov: 50, t: 9, hits: [{ x: 14, z: 6, y: 4, big: true, at: 1 }, { x: -12, z: 2, at: 5 }, { x: -24, z: 4, at: 7.5 }] }],
  hurtlate: [1000, 560, { eye: [38, 13, 34], at: [2, 5, 0], fov: 50, t: 50, hits: [{ x: 14, z: 6, y: 4, big: true, at: 1 }, { x: -12, z: 2, at: 5 }, { x: 4, z: 4, at: 7.5 }] }],
  hurtcruiser: [1000, 560, { own: 'cruiser', eye: [110, 24, 90], at: [6, 9, 0], fov: 50, t: 9, hits: [{ x: 40, z: 10, y: 6, big: true, at: 1 }, { x: -12, z: 3, at: 4 }, { x: 0, z: 10, y: 5, big: true, at: 6 }, { x: 24, z: 4, at: 7 }] }],
  hurtescort: [1000, 560, { own: 'escort', eye: [58, 17, 50], at: [0, 6, 0], fov: 50, t: 9, hits: [{ x: 14, z: 6, y: 4, big: true, at: 1 }, { x: -12, z: 2, at: 5 }, { x: 4, z: 4, at: 7.5 }] }],
  lostescort: [1000, 560, { own: 'escort', eye: [80, 20, 72], at: [0, 5, 0], fov: 50, t: 16, hull: 2, hits: [{ x: 6, z: 6, y: 4, big: true, at: 1 }] }],
  scar: [900, 560, { eye: [22, 9, 24], at: [6, 4, 0], fov: 45, t: 60, hits: [{ x: 14, z: 6, y: 4, big: true, at: 1 }, { x: 2, z: 2, at: 5 }, { x: 24, z: 2, at: 7.5 }] }],
  lost: [1000, 560, { eye: [60, 18, 66], at: [0, 4, 0], fov: 50, t: 16, hull: 2, hits: [{ x: 6, z: 6, y: 4, big: true, at: 1 }] }],
  lostcruiser: [1000, 560, { own: 'cruiser', eye: [150, 34, 130], at: [0, 8, 0], fov: 50, t: 26, hull: 4, hits: [{ x: 30, z: 10, y: 6, big: true, at: 1 }, { x: -30, z: 10, y: 6, big: true, at: 2 }] }],
  bared: [1000, 560, { ships: [{ id: 'b', model: 'barge', dummy: true, L: 300, z: 0, heading: 1.3 }], dead: ['b'], of: 'b', eye: [-110, 22, 50], at: [0, 6, 0], fov: 50, t: 4 }],
};
// Every ship from close by: near-boat, far-boat (outside view) and so on, for judging the models themselves.
const near = { boat: 72, cruiser: 186, escort: 96, thornhaven: 174, destroyer: 168, frigate: 134, flagship: 174, hunter: 55, barge: 150, salvage: 80, sweeper: 56, patrol: 104, raider: 56, tender: 92, launchbarge: 68 },
  RED = ['patrol', 'raider', 'tender', 'launchbarge'];
for (const [n, long] of Object.entries(near)) {
  const own = ['boat', 'cruiser', 'escort', 'thornhaven'].includes(n), who = own ? { own: n } : { ships: [{ id: 'x', model: n, dummy: n === 'barge', friendly: n === 'salvage' || n === 'sweeper', side: RED.includes(n) ? 'red' : undefined, L: 300, z: 0, heading: 0 }], of: 'x' }, k = long / 72;
  VIEWS['near-' + n] = [1200, 640, { ...who, eye: [long * .36, 5 + 6 * k, 14 + 15 * k], at: [long * .06, 4 + 3 * k, 0], fov: 50, t: 4 }];
  VIEWS['bow-' + n] = [1200, 640, { ...who, eye: [long * .72, 5 + 3 * k, 10 + 14 * k], at: [long * .12, 3 + 3.5 * k, 0], fov: 42, t: 4 }];
  VIEWS['stern-' + n] = [1200, 640, { ...who, eye: [long * -.62, 6 + 8 * k, -10 - 18 * k], at: [long * -.05, 3 + 3.5 * k, 0], fov: 45, t: 4 }];
}
for (const [n, [w, h, o]] of Object.entries(VIEWS)) {
  if (only && !only.split(',').includes(n)) continue;
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +scale }); p.on('console', m => !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300))); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/tools/fleetlook.html`); await p.waitForFunction(() => document.title === 'ready' && window.LOOK, null, { timeout: 30000 });
  console.log(n, JSON.stringify(await p.evaluate(o => LOOK(o), light ? { ...o, weather: light } : o))); await p.screenshot({ path: `${out}/${n}.png` }); await p.close();
}
await b.close(); srv.close();
