// Takes the app icon's picture from the game itself: a Kolun with its motor just lit, over a dark sea. Writes assets/icon/.
// The smoke is different each time, so look at the result. Keep a take you like, and only run it again if the missile changes.
// node tools/icon.mjs
// Another moment or exposure, into another folder: node tools/icon.mjs "?t=2.317&x=1.9" [folder]
import fs from 'fs';
import path from 'path';
import { openGame } from './page.mjs';
const out = path.resolve(import.meta.dirname, process.argv[3] || '../assets/icon'),
  { p, close } = await openGame(1280, 720, { ask: process.argv[2] || '' }); // as a computer, for the finish in src/film.js
const files = await p.evaluate(async () => {
  const [W, C, M, show, F, { SHIPS }, { basic }] = await Promise.all(
    ['world/index', 'camera', 'sim/mission', 'show', 'film', 'data/ships', 'data/weapons'].map(f => import(`/src/${f}.js`)),
  );
  GAME.hold = GAME.blind = true;
  const { R, cam } = C;
  await W.setShip('boat');
  const sea = { light: 'night', sea: 'rough' },
    run = M.startRun(
      { id: 'icon', side: 'red', ship: 'boat', ...sea, open: true, route: [[0, 0], [300, 9000]], radio: [], threats: [], targets: [{ id: 'far', name: '', kind: 'hut', L: 3900, z: 300, seed: 1 }] },
      SHIPS.boat.hatches.map(() => basic('red')),
    );
  run.demo = true;
  Object.assign(GAME.game, { run, f: null });
  W.leave();
  show.open(run);
  W.setWeather(sea, 0);
  for (const h of run.hatches) await W.loadMissile(h.b.frame);
  const go = (s, dt) => {
    for (let t = 0; t < s; t += dt) M.stepRun(run, dt), show.frame(run, dt), W.tick(dt, run.ship, run.flights, cam, run, 1024);
  };
  go(3.5, 1 / 30);
  M.fire(run, 1, run.sites[0]);
  go(+new URLSearchParams(location.search).get("t") || 2.317, 1 / 60);
  const at = show.meshOf(run.launches[0] || run.flights[0]).group.position;
  W.ship.visible = false; // her mast gets in the way
  R.toneMappingExposure = +new URLSearchParams(location.search).get("x") || 1.9;
  R.setPixelRatio(1);
  R.setSize(1024, 1024, false);
  const files = {};
  // wide: for phones that cut the icon to a circle, so the missile keeps clear of the edge
  for (const [wide, fov, sizes] of [[false, 20, [512, 192, 180, 48]], [true, 26, [512]]]) {
    Object.assign(cam, { fov, aspect: 1 });
    cam.up.set(0, 1, 0);
    cam.updateProjectionMatrix();
    cam.position.set(at.x + 22, at.y - 12, at.z - 12);
    cam.lookAt(at.x - 0.7, at.y - 1, at.z + 0.2);
    cam.updateMatrixWorld();
    W.shine(run.ship.x, 0, run.ship.z);
    W.tick(0.002, run.ship, run.flights, cam, run, 1024);
    W.prepare(R);
    F.shoot(R, W.scene, cam);
    const shot = await createImageBitmap(R.domElement);
    for (const n of sizes) {
      const c = Object.assign(document.createElement('canvas'), { width: n, height: n }),
        g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(shot, 0, 0, n, n);
      // The fire burns out to plain white. Warm it towards the corner, so it still says fire when it is small.
      const warm = g.createLinearGradient(n * 0.62, n * 0.56, n, n);
      warm.addColorStop(0, '#fff');
      warm.addColorStop(0.45, '#ffd27a');
      warm.addColorStop(1, '#f0702a');
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = warm;
      g.fillRect(0, 0, n, n);
      files[`${wide ? 'round' : 'icon'}-${n}.png`] = c.toDataURL('image/png').split(',')[1];
    }
  }
  return files;
});
await close();
fs.mkdirSync(out, { recursive: true });
for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join(out, name), Buffer.from(data, 'base64'));
console.log(Object.keys(files).join(', '));
