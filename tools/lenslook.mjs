// The water on the lens, close up: in the rain, just after a sea breaks near the camera, and a moment later.
// node tools/lenslook.mjs <out folder> [look: grand or full] [width] [height]      needs Playwright
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/lens', look = 'grand', w = 900, h = 600] = process.argv,
  { p, close } = await openGame(w, h, { ask: '?look=' + look });
fs.mkdirSync(out, { recursive: true });
await p.evaluate(async () => {
  const [W, C, L, { shoot }] = await Promise.all(['world/index.js', 'camera.js', 'world/lens.js', 'film.js'].map(f => import('/src/' + f))),
    at = { x: -900, z: 0, heading: 1.3 };
  GAME.hold = true;
  W.leave();
  await W.seaReady;
  W.build([]);
  W.setWeather({ light: 'storm', sea: 'heavy' });
  window.LENS = (s, k) => {
    for (let t = 0; t < s; t += 1 / 30) {
      at.x += Math.cos(at.heading) * 0.4, at.z += Math.sin(at.heading) * 0.4;
      W.tick(1 / 30, at, [], C.cam, null, C.R.domElement.height);
      C.aroundShip(Math.PI + 0.45, 62, 17);
      C.cam.updateMatrixWorld();
    }
    if (k) L.spray(C.cam.position.x + 3, C.cam.position.z + 2, k, 60), W.tick(0.1, at, [], C.cam, null, C.R.domElement.height);
    W.prepare(C.R);
    shoot(C.R, W.scene, C.cam);
    return C.R.domElement.toDataURL('image/jpeg', 0.92);
  };
});
for (const [name, s, k] of [['rain', 6], ['spray', 0.1, 1], ['after', 1.5], ['later', 4]])
  fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from((await p.evaluate(([s, k]) => LENS(s, k), [s, k])).split(',')[1], 'base64'));
await close();
