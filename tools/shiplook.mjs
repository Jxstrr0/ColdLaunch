// Pictures of the ship, or of the shore targets, in the game's own sea and light.
// node tools/shiplook.mjs <out folder> [scale] [ship | shore | names of shore targets]
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , out = '/tmp/look', scale = 1, ...want] = process.argv; fs.mkdirSync(out, { recursive: true });
const type = { html: 'text/html', js: 'text/javascript', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const VIEWS = {
  launch: [390, 760, { eye: [74, 7, 34], at: [14, 16, 0], fov: 62, lids: [.6, 1] }],
  bow: [1000, 560, { eye: [66, 11, 40], at: [4, 7, 0], fov: 40 }],
  hatches: [1000, 560, { eye: [33, 19, 13], at: [13, 5, 0], fov: 38, lids: [0, 1, 0, .5, 0, 1] }],
  stern: [1000, 560, { eye: [-58, 17, 34], at: [-6, 7, 0], fov: 40, aim: [Math.PI - .6, .5], weather: 'overcast' }],
};
// Each shore target: from outside, then through the crude camera on the way in, then hit.
const SITES = {
  radar_post: { kind: 'radar', radar: { r: 1700 } }, jammer: { kind: 'radar', jams: true, radar: { r: 1700 } }, mast: { kind: 'radar', look: 'mast' },
  bunker: { kind: 'bunker', guns: 1 }, vault: { kind: 'bunker', armour: 2, guns: 1 }, battery: { kind: 'nest', guns: 1, twin: true, radar: { r: 2100 } },
  coastgun: { kind: 'nest', look: 'coastgun', guns: 1, radar: { r: 2100 } }, decoy: { kind: 'nest', dummy: true, guns: 1 }, cabin: { kind: 'hut' }, shed: { kind: 'hut', look: 'shed' },
  barn: { kind: 'bunker', look: 'barn', guns: 1 }, jetty: { kind: 'bunker', look: 'jetty', guns: 1, L: 1100, seed: 2.4 }, launchpost: { kind: 'bunker', look: 'launchpost', armour: 2, guns: 1 },
  weather: { kind: 'hut', look: 'weather' }, relay: { kind: 'radar', look: 'relay', radar: { r: 1500 }, guns: 0.4 }, records: { kind: 'hut', look: 'records' },
};
const shore = want[0] && want[0] !== 'ship' ? Object.keys(SITES).filter(n => want[0] === 'shore' || want.includes(n)) : [];
for (const n of shore) {
  const target = SITES[n];
  VIEWS[n + '-1out'] = [800, 500, { target, eye: [-85, 34, 52], foe: [-600, 60, 200] }];
  VIEWS[n + '-2far'] = [390, 600, { target, eye: [-420, 90, 20], fov: 58, crude: true }];
  VIEWS[n + '-3near'] = [390, 600, { target, eye: [-150, 40, 10], fov: 58, crude: true }];
  VIEWS[n + '-4hit'] = [800, 500, { target, eye: [-84, 40, 63], hit: true, t: 4 }];
}
for (const [n, [w, h, o]] of Object.entries(VIEWS)) {
  if (shore.length && !o.target) continue;
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +scale }); p.on('console', m => !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300))); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/tools/shiplook.html`); await p.waitForFunction(() => document.title === 'ready' && window.LOOK, null, { timeout: 30000 });
  console.log(n, JSON.stringify(await p.evaluate(o => (o.target ? SHORE(o) : LOOK(o)), o))); await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.close();
}
await b.close(); srv.close();
