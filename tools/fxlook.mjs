// Pictures of the effects, in the real game's sea and light, as strips of frames.
// node tools/fxlook.mjs <folder> [scene,scene] [light] [ship]     scenes: launch side hit miss splash flak fly      needs Playwright
// W, H, DPR: screen. TIMES=1,2: only these moments. WIDE: widest a frame may be.
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/fx', which = 'launch,hit,splash,flak,fly', light = '', ship = 'boat'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const { p, close } = await openGame(+process.env.W || 390, +process.env.H || 760);
await p.evaluate(async ([light, ship, dpr, wide]) => {
  const [W, C, M, D, P, S] = await Promise.all(['world/index.js', 'camera.js', 'sim/mission.js', 'data/ships.js', 'data/places.js', 'show.js'].map(f => import('/src/' + f)));
  const { load } = await import('/src/world/fx.js'), { spot, floorAt } = await import('/src/sim/land.js'), { BASIC } = await import('/src/data/weapons.js'), story = await import('/campaign/campaign.js'), { heightAt } = W;
  Object.assign(window, { W, C, M, load });
  GAME.hold = true;
  await W.setShip(ship);
  C.R.setPixelRatio(dpr); window.dispatchEvent(new Event('resize'));
  const R = C.R, cam = C.cam, sheet = document.createElement('canvas'), g = sheet.getContext('2d');
  window.FX = {
    only: null,
    // Runs a scene. each(dt) moves it on, look() places the camera, times are when to take a picture.
    film({ each, look, times: t0, cols = 4, flights = [], at, run }) {
      const times = FX.only || t0;
      cols = Math.min(cols, times.length);
      const c = R.domElement, k = Math.min(1, (+FX.wide || 520) / c.width), w = c.width * k, h = c.height * k, log = [];
      sheet.width = w * cols; sheet.height = h * Math.ceil(times.length / cols);
      let t = 0, n = 0;
      for (const stop of times) {
        for (; t < stop; t += 1 / 60) { each(1 / 60, t); W.tick(1 / 60, at(), flights, cam, run, c.height); look(t); C.settle(1 / 60); cam.updateMatrixWorld(); }
        W.shine(...(FX.sun || [at().x, 0, at().z]));
        W.tick(0.0001, at(), flights, cam, run, c.height);
        R.render(W.scene, cam);
        g.drawImage(c, (n % cols) * w, ((n / cols) | 0) * h, w, h);
        log.push(`${stop}s ${JSON.stringify(load(cam))} ${R.info.render.triangles} tris ${R.info.render.calls} draws`); n++;
      }
      return { log, url: sheet.toDataURL('image/jpeg', 0.9) };
    },
    start() {
      const m = { ...P.placed(story.open(story.fresh())), ship, kit: D.SHIPS[ship], threats: [] }, run = M.startRun(m, D.SHIPS[ship].hatches.map(() => BASIC));
      GAME.game.mission = m;
      GAME.game.run = run; S.open(run); if (light) W.setWeather({ light });
      return run;
    },
    S, heightAt, spot, floorAt,
  };
  FX.wide = wide;
}, [light, ship, +process.env.DPR || 1, +process.env.WIDE || 520]);
const TIMES = process.env.TIMES?.split(',').map(Number);
const save = async (n, fn, arg) => {
  const r = await p.evaluate(fn, arg);
  fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(n, '\n  ' + r.log.join('\n  '));
};
const SCENES = {
  launch: () => {
    const run = FX.start(); for (let i = 0; i < 100; i++) M.stepRun(run, 1 / 60), run.ev.length = 0;
    M.fire(run, 1, run.sites[0]); M.fire(run, 2, run.sites[0]);
    return FX.film({ run, at: () => run.ship, times: [0.6, 0.85, 1.05, 1.4, 1.75, 2.05, 2.2, 2.35, 2.6, 2.9, 3.2, 3.8], each: dt => { M.stepRun(run, dt); FX.S.frame(run, dt); }, look: t => C.offTheBow(t), flights: run.flights });
  },
  side: () => {
    const run = FX.start(); M.fire(run, 1, run.sites[0]);
    return FX.film({ run, at: () => run.ship, times: [0.9, 1.6, 2.25, 2.6, 3, 4], cols: 3, each: dt => { M.stepRun(run, dt); FX.S.frame(run, dt); }, look: () => { W.from(20, 14, 75, C.cam.position); C.cam.lookAt(W.from(18, 20, 0)); }, flights: run.flights });
  },
  hit: () => {
    const run = FX.start(), m = run.sites[0], [x, , z] = FX.spot(m); let y = 6, on = false; FX.sun = [x, 6, z];
    return FX.film({ run, at: () => run.ship, times: [0.05, 0.12, 0.25, 0.45, 0.7, 1, 1.4, 1.9, 2.6, 3.5, 5, 8], each: () => { if (!on) on = true, m.dead = true, W.wreck(m), W.blast(x, y + 6, z, 1.9); }, look: t => { C.cam.fov = 55; C.cam.updateProjectionMatrix(); C.cam.position.set(x - 84, 46, z + 63); C.cam.lookAt(x, 14, z); } });
  },
  miss: () => {
    const run = FX.start(), m = run.sites[0], x = m.L - 350, z = FX.spot(m)[2] + 90, y = FX.floorAt(m, x, z); let on = false; FX.sun = [x, y, z];
    return FX.film({ run, at: () => run.ship, times: [0.05, 0.15, 0.3, 0.6, 1, 1.6, 2.4, 3.6], each: () => { if (!on) on = true, W.blast(x, y + 1, z, 0.7, ['#e4e3d6', '#b8321f', '#2b3130']); }, look: t => { C.cam.position.set(x - 48, y + 14, z + 36); C.cam.lookAt(x, y + 6, z); } });
  },
  splash: () => {
    const run = FX.start(), s = run.ship; let on = false; FX.sun = null;
    return FX.film({ run, at: () => s, times: [0.2, 0.4, 0.7, 1, 1.4, 1.8, 2.4, 4], each: (dt, t) => { if (!on && t > 0.1) on = true, [[14, -30, 1.5], [-6, 26, 2]].forEach(([a, b, k]) => { const q = W.from(a, 0, b); W.splash(q.x, q.z, k); }); M.stepRun(run, dt); FX.S.frame(run, dt); }, look: t => C.offTheBow(t) });
  },
  flak: () => {
    const run = FX.start(), s = run.ship; FX.sun = null; let n = 0;
    return FX.film({ run, at: () => s, times: [0.1, 0.3, 0.7, 1.2], each: (dt, t) => { if (t * 6 > n) n++, W.flak(s.x + 40 * Math.random() - 20, 30 + 15 * Math.random(), s.z + 40 * Math.random() + 20, 1); if (n % 3 === 0) W.sparks(s.x, 25, s.z + 40); }, look: t => { W.from(20, 14, 75, C.cam.position); C.cam.lookAt(W.from(18, 24, 0)); } });
  },
  fly: () => {
    const run = FX.start(); M.fire(run, 1, run.sites[0]); FX.sun = null; const f = () => run.flights[0];
    let was = null;
    return FX.film({ run, at: () => run.ship, flights: run.flights, times: [3.3, 3.6, 4.2, 5, 6, 8], cols: 3, each: dt => { M.stepRun(run, dt, f(), { x: 0, y: -0.25, held: true }); GAME.game.f = f() || null; FX.S.frame(run, dt); if (f() && !was) C.behind(was = f()); }, look: t => { if (f()) C.chase(f(), 0, 1 / 60), FX.sun = [f().x, f().y, f().z]; else C.offTheBow(t); } });
  },
};
if (TIMES) await p.evaluate(t => (FX.only = t), TIMES);
for (const n of which.split(',')) await save(n, SCENES[n]);
await close();
