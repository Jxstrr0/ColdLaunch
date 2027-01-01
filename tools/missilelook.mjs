// Pictures of the missiles as the game paints them, in the light of its own sky but with the sea out of the way.
// node tools/missilelook.mjs <out folder> [kolun|verstak|zhernov|drover|tollgate|kingbolt|all] [view]
//   builds   four builds side by side, the last one packed for its hatch (this is what you get if you say nothing)
//   close    the first two, from the front, the side, behind and below, near enough to read the small print
//   moves    one missile in the air, second by second: the booster goes, the wings and the intake open
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , out = '/tmp/look', who = 'all', view = 'builds'] = process.argv; fs.mkdirSync(out, { recursive: true });
const type = { js: 'text/javascript', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js"}}</script><body style="margin:0"><canvas id=c></canvas>'); const f = path.join(root, q.url); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(f)); }).listen(0);
const BUILDS = {
  kolun: [{ motor: 'std', head: 'light', fins: 'small', eye: 'old' }, { motor: 'long', head: 'heavy', fins: 'big', eye: 'sharp', gadget: 'kick', brain: 'auto' }, { motor: 'std', head: 'burst', fins: 'vane', eye: 'heat', gadget: 'link' }, { motor: 'std', head: 'light', fins: 'big', eye: 'match', gadget: 'decoy', fold: 1 }],
  verstak: [{ motor: 'std', head: 'light', fins: 'small', eye: 'sharp', gadget: 'link', brain: 'route' }, { motor: 'long', head: 'deep', fins: 'big', eye: 'heat', gadget: 'kick', brain: 'auto' }, { motor: 'std', head: 'burst', fins: 'vane', eye: 'match', gadget: 'hug', brain: 'pack' }, { motor: 'std', head: 'heavy', fins: 'big', eye: 'old', gadget: 'decoy', fold: 1 }],
  zhernov: [{ motor: 'std', head: 'light', fins: 'small', eye: 'match', gadget: 'link', brain: 'pack' }, { motor: 'long', head: 'heavy', fins: 'big', eye: 'heat', gadget: 'kick', brain: 'route' }, { motor: 'ram', head: 'deep', fins: 'vane', eye: 'sharp', gadget: 'hug', brain: 'route' }, { motor: 'std', head: 'burst', fins: 'big', eye: 'old', gadget: 'decoy', fold: 1 }],
  drover: [{ motor: 'rocket', head: 'plain', fins: 'trim', eye: 'tube' }, { motor: 'jet', head: 'hard', fins: 'broad', eye: 'zoom', gadget: 'jink', brain: 'pilot' }, { motor: 'rocket', head: 'scatter', fins: 'tabs', eye: 'ear', gadget: 'wire' }, { motor: 'jet', head: 'plain', fins: 'broad', eye: 'ear', gadget: 'noise', fold: 1 }],
  tollgate: [{ motor: 'rocket', head: 'plain', fins: 'trim', eye: 'scene', gadget: 'keeper', brain: 'maps' }, { motor: 'jet', head: 'double', fins: 'broad', eye: 'zoom', gadget: 'noise', brain: 'net' }, { motor: 'jet', head: 'scatter', fins: 'tabs', eye: 'ear', gadget: 'jink', brain: 'maps' }, { motor: 'jet', head: 'hard', fins: 'broad', eye: 'tube', fold: 1 }],
  kingbolt: [{ motor: 'cool', head: 'plain', fins: 'trim', eye: 'scene', brain: 'net' }, { motor: 'jet', head: 'double', fins: 'broad', eye: 'zoom', gadget: 'noise', brain: 'maps' }, { motor: 'rocket', head: 'hard', fins: 'tabs', eye: 'ear', gadget: 'jink', brain: 'net' }, { motor: 'cool', head: 'scatter', fins: 'broad', eye: 'tube', gadget: 'keeper', fold: 1 }],
}, FRAME = { kolun: 'rubanok', verstak: 'topolka', zhernov: 'kochan', drover: 'drover', tollgate: 'tollgate', kingbolt: 'kingbolt' };
const SIZE = { kolun: 1.1, verstak: 1.35, zhernov: 1.75, drover: 1.05, tollgate: 1.4, kingbolt: 1.4 },
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error|warn/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.text().slice(0, 300)));
await p.goto(`http://localhost:${srv.address().port}/`);
await p.evaluate(async () => {
  const T = (window.T = await import('three')), W = (window.W = await import('/src/world/index.js')), { scene } = await import('/src/world/kit.js');
  const r = (window.r = new T.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: true })); r.setSize(1400, 1000); r.shadowMap.enabled = true; r.toneMapping = T.ACESFilmicToneMapping; r.setScissorTest(true);
  W.setWeather({ light: 'dawn', sea: 'calm' }, 0); W.tick(0.01, { x: 0, z: 0, heading: 0 }, [], new T.PerspectiveCamera(), null, 1000); W.prepare(r);
  const S = (window.S = new T.Scene()); S.environment = scene.environment; S.environmentIntensity = 0.7; S.background = new T.Color('#7f9196'); S.add(new T.HemisphereLight('#dfeaf0', '#4d5a58', 1.1));
  const s = new T.DirectionalLight('#ffe2b8', 3.4); s.position.set(7, 22, 16); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8 }); s.shadow.bias = -.0004; s.shadow.normalBias = .03; S.add(s);
});
for (const n of who === 'all' ? Object.keys(BUILDS) : [who]) {
  console.log(n, await p.evaluate(async ([frame, builds, size, view]) => {
    const { makeMissile } = await import('/src/world/missile.js'), { loadMissile } = await import('/src/world/missile-model.js'), { kit, sideOf } = await import('/src/data/weapons.js'), c = new T.PerspectiveCamera(30, 1.4, .1, 200);
    await loadMissile(frame); let calls = 0, tris = 0;
    const flight = t => ({ t, v: 120, yaw: 0, pitch: 0, kick: 0 }),
      shots = {
        builds: builds.map((q, i) => ({ q, eye: [-4, 5, 19], at: [0, 0, 0], turn: 0 })),
        close: [[builds[0], [9, 2, 6], [2.6, 0, 0]], [builds[0], [-2, 3, 9.5], [.2, 0, 0]], [builds[0], [-12, 2.4, 6], [-3.6, 0, 0], 2], [builds[1], [3, -5, 8], [-.5, 0, 0]], [builds[1], [-13, 3.5, 5], [-4, 0, 0]], [builds[1], [8, 2.5, 4], [3, 0, 0]]].map(([q, eye, at, t]) => ({ q, eye, at, t })),
        moves: [0.5, 1.05, 1.15, 1.3, 1.45, 1.8].map(t => ({ q: { ...builds[0], fold: 0 }, eye: [-7, 3.5, 17], at: [-1, 0, 0], t })),
      }[view];
    const wide = shots.length > 4 ? 3 : 2, w = Math.floor(1400 / wide), h = 500; c.aspect = w / h; c.fov = view === 'close' ? 34 : 32; c.updateProjectionMatrix();
    shots.forEach(({ q: { fold, ...b }, eye, at, t }, i) => {
      const m = makeMissile({ frame, ...b }); S.add(m.group); if (fold) m.fold(1); if (t) m.fly(flight(t), 0);
      m.group.position.x = view === 'close' ? 0 : -(m.nose + m.foot) / 2;
      c.position.set(...eye.map(v => v * size)); c.lookAt(...at.map(v => v * size)); const v = [i % wide * w, 500 - Math.floor(i / wide) * 500, w, h];
      r.setViewport(...v); r.setScissor(...v); r.render(S, c); calls = Math.max(calls, r.info.render.calls); tris = Math.max(tris, r.info.render.triangles); m.remove(); S.remove(m.group);
    });
    const wide2 = {}; const at3 = new T.Vector3(), every = k => [...new Set(Object.values(builds).map(b => b[k]))];   // folded up, how wide is the widest build? A hatch must let it through
    for (const motor of every('motor')) for (const fins of every('fins')) for (const gadget of kit(sideOf({ frame })).gadget.filter(g => g.fits?.includes(frame) ?? true).map(g => g.id)) {
      const m = makeMissile({ ...builds[0], frame, motor, fins, gadget }); m.fold(1); m.group.updateMatrixWorld(true);
      m.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || (!o.visible && !o.userData.fold_x) || o.parent.visible === false || !o.geometry.attributes.position || o.material.blending === T.AdditiveBlending) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { at3.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); const r = Math.hypot(at3.y, at3.z); if (!(r < wide2[gadget]?.[0])) wide2[gadget] = [r, motor, fins, at3.x.toFixed(1), o.parent.name + "/" + o.name]; } }); m.remove();
    }
    return `folded, metres from the centre line: ${Object.entries(wide2).map(([g, [r, ...q]]) => `${g} ${r.toFixed(2)} (${q.join(' ')})`).join(', ')}, ${calls} draws and ${tris} triangles at most, with shadows`;
  }, [FRAME[n], BUILDS[n], SIZE[n], view])); await p.screenshot({ path: `${out}/${n}${view === 'builds' ? '' : '-' + view}.png` });
}
await b.close(); srv.close();
