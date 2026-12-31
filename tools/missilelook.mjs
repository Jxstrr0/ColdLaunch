// Pictures of the missiles as the game draws them.  node tools/missilelook.mjs <out folder> [kolun|verstak|zhernov|all] [eye x,y,z]
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , out = '/tmp/look', who = 'all', eye = '-3,5,17'] = process.argv; fs.mkdirSync(out, { recursive: true });
const type = { js: 'text/javascript', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js"}}</script><body style="margin:0"><canvas id=c></canvas>'); const f = path.join(root, q.url); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(f)); }).listen(0);
const BUILDS = {
  kolun: [{ motor: 'std', head: 'light', fins: 'small', eye: 'old' }, { motor: 'long', head: 'heavy', fins: 'big', eye: 'sharp', gadget: 'kick', brain: 'auto' }, { motor: 'std', head: 'burst', fins: 'vane', eye: 'heat', gadget: 'link' }, { motor: 'std', head: 'light', fins: 'big', eye: 'match', gadget: 'decoy', fold: 1 }],
  verstak: [{ motor: 'std', head: 'light', fins: 'small', eye: 'sharp', gadget: 'link', brain: 'route' }, { motor: 'long', head: 'deep', fins: 'big', eye: 'heat', gadget: 'kick', brain: 'auto' }, { motor: 'std', head: 'burst', fins: 'vane', eye: 'match', gadget: 'hug', brain: 'pack' }, { motor: 'std', head: 'heavy', fins: 'big', eye: 'old', gadget: 'decoy', fold: 1 }],
  zhernov: [{ motor: 'std', head: 'light', fins: 'small', eye: 'match', gadget: 'link', brain: 'pack' }, { motor: 'long', head: 'heavy', fins: 'big', eye: 'heat', gadget: 'kick', brain: 'route' }, { motor: 'ram', head: 'deep', fins: 'vane', eye: 'sharp', gadget: 'hug', brain: 'route' }, { motor: 'std', head: 'burst', fins: 'big', eye: 'old', gadget: 'decoy', fold: 1 }],
}, FRAME = { kolun: 'rubanok', verstak: 'topolka', zhernov: 'kochan' };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error|warn/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.text().slice(0, 300)));
await p.goto(`http://localhost:${srv.address().port}/`);
for (const n of who === 'all' ? Object.keys(BUILDS) : [who]) {
  console.log(n, await p.evaluate(async ([frame, builds, eye]) => {
    const T = await import('three'), K = await import('/src/world/kit.js'), { makeMissile } = await import('/src/world/missile.js'), { loadMissile } = await import('/src/world/missile-model.js');
    if (!window.r) { window.r = new T.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: true }); r.setSize(1400, 1000); r.shadowMap.enabled = true; r.toneMapping = T.ACESFilmicToneMapping; r.setScissorTest(true); K.scene.background = new T.Color('#93a7ab'); K.scene.add(new T.HemisphereLight('#dfeaf0', '#4d5a58', 1.7)); const s = new T.DirectionalLight('#ffe2b8', 3.2); s.position.set(12, 22, 16); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8 }); s.shadow.bias = -.0004; s.shadow.normalBias = .03; K.scene.add(s); }
    await loadMissile(frame); const c = new T.PerspectiveCamera(36, 1.4, .1, 200), size = { rubanok: 1, topolka: 1.25, kochan: 1.55 }[frame]; let calls = 0;
    builds.forEach(({ fold = 0, ...b }, i) => { const m = makeMissile({ frame, ...b }); m.fold(fold); m.group.position.x = b.motor === 'long' ? 1.2 : .3; c.position.set(...eye.map(v => v * size)); c.lookAt(0, 0, 0); const v = [i % 2 * 700, 500 - (i >> 1) * 500, 700, 500]; r.setViewport(...v); r.setScissor(...v); r.render(K.scene, c); calls = Math.max(calls, r.info.render.calls); m.remove(); });
    return `${calls} draws at most, with shadows`;
  }, [FRAME[n], BUILDS[n], eye.split(',').map(Number)])); await p.screenshot({ path: `${out}/${n}.png` });
}
await b.close(); srv.close();
