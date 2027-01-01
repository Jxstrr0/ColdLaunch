// Pictures of the effects, in the real game's sea and light, as strips of frames.
// node tools/fxlook.mjs <folder> [scene,scene] [light] [ship]     scenes: launch side hit miss splash flak fly bow hills trails beside, and late on (ship: cruiser) tube salvo rails cell cold stop raid sail. sight is along the gun, on either      needs Playwright
// W, H, DPR: screen. TIMES=1,2: only these moments. WIDE: widest a frame may be.
import fs from 'fs';
import { openGame } from './page.mjs';
const [, , out = '/tmp/fx', which = 'launch,hit,splash,flak,fly', light = '', ship = 'boat'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const { p, close } = await openGame(+process.env.W || 390, +process.env.H || 760);
await p.evaluate(async ([light, ship, dpr, wide]) => {
  const [W, C, M, D, P, S] = await Promise.all(['world/index.js', 'camera.js', 'sim/mission.js', 'data/ships.js', 'data/places.js', 'show.js'].map(f => import('/src/' + f)));
  const fx = await import('/src/world/fx.js'), trails = await import('/src/world/trail.js'), load = c => ({ ...fx.load(c), ...trails.load() }), { spot, floorAt } = await import('/src/sim/land.js'), { BASIC } = await import('/src/data/weapons.js'), { commission } = await import('/src/sim/ships.js'), story = await import('/campaign/campaign.js'), { heightAt } = W;
  const { shoot } = await import('/src/film.js');
  Object.assign(window, { W, C, M, D, load });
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
        W.tick(0.003, at(), flights, cam, run, c.height);
        W.prepare(R);
        shoot(R, W.scene, cam);
        g.drawImage(c, (n % cols) * w, ((n / cols) | 0) * h, w, h);
        log.push(`${stop}s ${JSON.stringify(load(cam))} ${R.info.render.triangles} tris ${R.info.render.calls} draws`); n++;
      }
      return { log, url: sheet.toDataURL('image/jpeg', 0.9) };
    },
    start() {
      const m = { ...P.placed(story.open(story.fresh())), ship, kit: D.SHIPS[ship], threats: [] }, run = M.startRun(m, D.SHIPS[ship].hatches.map(() => BASIC));
      W.leave(); // out of the home port
      GAME.game.mission = m;
      GAME.game.run = run; S.open(run); if (light) W.setWeather({ light });
      return run;
    },
    // Late in the game: ships as targets, any missile in any hatch, and things coming at you.
    late({ build = BASIC, targets, threats = [], fit = [], sea = 'rough', route = [[0, 0], [300, 9000]] } = {}) {
      const kit = D.SHIPS[ship], t = targets || [{ id: 'blueship', kind: 'ship', name: 'Ship', L: 1900, z: 300, heading: 1.2, moves: true, tough: 2 }];
      const m = { id: 'look', side: 'red', ship, kit, sea, light, open: t.every(q => q.kind === 'ship'), route, targets: t.map(commission), threats, radio: [] };
      W.leave();
      const run = M.startRun(m, kit.hatches.map(() => ({ ...BASIC, ...build })), { fit });
      GAME.game.mission = m; GAME.game.run = run; S.open(run); W.setWeather({ light: light || 'overcast', sea });
      for (let i = 0; i < 90; i++) M.stepRun(run, 1 / 60), (run.ev.length = 0);
      return run;
    },
    step(run, dt) { M.stepRun(run, dt); FX.S.frame(run, dt); },
    S, heightAt, spot, floorAt, BASIC,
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
    return FX.film({ run, at: () => run.ship, times: [0.2, 0.6, 0.85, 1, 1.2, 1.6, 2, 2.35, 2.55, 2.7, 3, 3.4, 3.9, 4.4, 5, 5.8], each: dt => { M.stepRun(run, dt); FX.S.frame(run, dt); }, look: t => C.offTheBow(t, undefined, FX.S.thrown()), flights: run.flights });
  },
  side: () => {
    const run = FX.start(); M.fire(run, 1, run.sites[0]);
    return FX.film({ run, at: () => run.ship, times: [0.85, 1.05, 1.5, 2, 2.4, 2.6, 3, 3.5, 4.2], cols: 3, each: dt => { M.stepRun(run, dt); FX.S.frame(run, dt); }, look: () => { W.from(20, 14, 75, C.cam.position); C.cam.lookAt(W.from(18, 20, 0)); }, flights: run.flights });
  },
  // Every kind of trail at once, one above the other, from beside them. TIMES picks how old.
  trails: () => {
    const run = FX.start(), s = run.ship, all = Object.keys(W.LIKE).map(k => [k, {}]); FX.sun = null;
    return FX.film({ run, at: () => s, times: [0.6, 1.5, 4, 8], cols: 2, each: (dt, t) => { if (t < 2) all.forEach(([k, o], i) => W.plume(o, k, s.x - 130 + t * 130, 16 + i * 9, s.z + 150, [-12, 0, 0])); }, look: () => { C.cam.fov = 50; C.cam.updateProjectionMatrix(); C.cam.position.set(s.x + 20, 30, s.z + 20); C.cam.lookAt(s.x + 20, 55, s.z + 150); } });
  },
  // Looking down at one launch cell from just ahead of it, as its missile goes. BUILD and HATCH as for beside.
  cell: () => {
    const run = FX.late({ build: FX.build }); FX.sun = null; M.fire(run, FX.hatch, run.sites[0]);
    const h = D.SHIPS[GAME.game.mission.ship].hatches[FX.hatch];
    return FX.film({ run, at: () => run.ship, flights: run.flights, times: [0.3, 0.6, 0.8, 0.9, 1, 1.1, 1.3, 2.5, 6], cols: 3, each: dt => FX.step(run, dt), look: () => { const q = W.hatchAt(FX.hatch); C.cam.fov = 50; C.cam.updateProjectionMatrix(); C.cam.position.set(q.x, q.y, q.z); const o = W.from(h.x + 11, 0, h.z + 6).sub(W.from(h.x, 0, h.z)); C.cam.position.x += o.x; C.cam.position.y += h.tube ? 3.5 : 8; C.cam.position.z += o.z; C.cam.lookAt(q.x, q.y + 0.5, q.z); } });
  },
  // Close beside one in flight, as the replay sees it. BUILD='{"frame":"kochan","motor":"ram"}' and HATCH pick which.
  beside: () => {
    const run = FX.late({ build: FX.build }); FX.sun = null; M.fire(run, FX.hatch, run.sites[0]); let was;
    return FX.film({ run, at: () => run.ship, flights: run.flights, times: [3.9, 4.4, 5.5, 8], cols: 3, each: dt => FX.step(run, dt), look: () => { const l = run.launches[0], f = run.flights[0] || l && { yaw: l.bear || 0 }, d = FX.S.thrown()[0]?.p; if (f) was = d ? { yaw: f.yaw, x: d.x, y: d.y, z: d.z } : f; if (!was) return; const q = was; FX.sun = [q.x, q.y, q.z]; const c = Math.cos(q.yaw), s = Math.sin(q.yaw); C.cam.fov = 48; C.cam.updateProjectionMatrix(); C.cam.position.set(q.x - c * 12 - s * 22, q.y + 3, q.z - s * 12 + c * 22); C.cam.lookAt(q.x - c * 9, q.y, q.z - s * 9); } });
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
    return FX.film({ run, at: () => s, times: [0.2, 0.4, 0.7, 1, 1.4, 1.8, 2.4, 4], each: (dt, t) => { if (!on && t > 0.1) on = true, [[14, -30, 1.5], [-6, 26, 2]].forEach(([a, b, k]) => { const q = W.from(a, 0, b); W.splash(q.x, q.z, k); }); M.stepRun(run, dt); FX.S.frame(run, dt); }, look: t => C.offTheBow(t, undefined, FX.S.thrown()) });
  },
  flak: () => {
    const run = FX.start(), s = run.ship; FX.sun = null; let n = 0;
    return FX.film({ run, at: () => s, times: [0.1, 0.3, 0.7, 1.2], each: (dt, t) => { if (t * 6 > n) n++, W.flak(s.x + 40 * Math.random() - 20, 30 + 15 * Math.random(), s.z + 40 * Math.random() + 20, 1); if (n % 3 === 0) W.sparks(s.x, 25, s.z + 40); }, look: t => { W.from(20, 14, 75, C.cam.position); C.cam.lookAt(W.from(18, 24, 0)); } });
  },
  fly: () => {
    const run = FX.start(); M.fire(run, 1, run.sites[0]); FX.sun = null; const f = () => run.flights[0];
    let was = null;
    return FX.film({ run, at: () => run.ship, flights: run.flights, times: [3.3, 3.6, 4.2, 5, 6, 8], cols: 3, each: dt => { M.stepRun(run, dt, f(), { x: 0, y: -0.25, held: true }); GAME.game.f = f() || null; FX.S.frame(run, dt); if (f() && !was) C.behind(was = f()); }, look: t => { if (f()) C.chase(f(), 0, 1 / 60), FX.sun = [f().x, f().y, f().z]; else C.offTheBow(t, undefined, FX.S.thrown()); } });
  },
  // The big missile out of a side tube.
  tube: () => {
    const run = FX.late({ build: { frame: 'kochan', motor: 'long', head: 'heavy' } });
    M.fire(run, 10, run.sites[0]);
    return FX.film({ run, at: () => run.ship, flights: run.flights, times: [0.6, 0.85, 1.1, 1.5, 1.95, 2.25, 2.6, 3.1], each: dt => FX.step(run, dt), look: t => C.offTheBow(t, undefined, FX.S.thrown()) });
  },
  salvo: () => {
    const run = FX.late({ build: { frame: 'topolka', motor: 'long' } });
    for (const i of [4, 5, 6, 7]) M.fire(run, i, run.sites[0]);
    return FX.film({ run, at: () => run.ship, flights: run.flights, times: [1.2, 2.3, 3.2, 4.1, 5, 5.9, 7, 9], each: dt => FX.step(run, dt), look: t => C.offTheBow(t, undefined, FX.S.thrown()) });
  },
  // Air defence: off the two-armed launchers, then the cold one out of the deck. Seen from off the side.
  rails: () => FX.sam('sam1', [0.05, 0.15, 0.35, 0.7, 1.2, 2]),
  cold: () => FX.sam('sam2', [0.1, 0.4, 0.9, 1.1, 1.5, 2.4]),
  // One of theirs stopped in the air near the ship.
  stop: () => {
    const run = FX.late(), s = run.ship; let on = false; FX.sun = null;
    const q = { k: { hurt: 1 }, kind: 'skimmer', x: 0, y: 14, z: 0, vx: -190, vy: 0, vz: -30, pitch: 0, yaw: 3 };
    return FX.film({ run, at: () => s, times: [0.16, 0.25, 0.45, 0.8, 1.3, 2, 3, 4.5], each: (dt, t) => { FX.step(run, dt); if (!on && t > 0.1) on = true, W.from(100, 0, 60, C.cam.position), Object.assign(q, { x: C.cam.position.x, z: C.cam.position.z }), W.gunEvent({ on: 'stopped', q }); }, look: () => { W.from(0, 24, 0, C.cam.position); C.cam.fov = 50; C.cam.updateProjectionMatrix(); C.cam.lookAt(W.from(80, 14, 56)); } });
  },
  // Nothing but the ship and the sea.
  sail: () => {
    const run = FX.late(); FX.sun = null;
    return FX.film({ run, at: () => run.ship, times: [2, 2.6, 3.2, 3.8, 4.4, 5, 5.6, 6.2], each: dt => FX.step(run, dt), look: t => C.offTheBow(t, undefined, FX.S.thrown()) });
  },
  // The bow, from the side, for the spray.
  bow: () => {
    const run = FX.late({ sea: 'heavy' }); FX.sun = null;
    return FX.film({ run, at: () => run.ship, times: [...Array(12)].map((_, i) => 2 + i * 0.45), each: dt => FX.step(run, dt), look: () => { W.from(30, 9, 58, C.cam.position); C.cam.fov = 50; C.cam.updateProjectionMatrix(); C.cam.lookAt(W.from(24, 5, 0)); } });
  },
  // The hills behind the first target, from a missile's height: across the valley, up a slope, and right by it.
  hills: () => {
    const run = FX.start(), m = run.sites[0], [x, , z] = FX.spot(m), y = (a, b) => FX.floorAt(m, a, b), eyes = [[-500, 60, 120, 260, 60, -260], [-160, 45, -60, 120, 75, -420], [60, 50, -200, 190, 90, -420], [-700, 130, -500, 300, 60, -200]];
    FX.sun = [x, 0, z];
    return FX.film({ run, at: () => run.ship, times: [1, 2, 3, 4], cols: 2, each: () => {}, look: t => { const [a, b, c, d, e, f] = eyes[Math.max(0, Math.min(3, Math.ceil(t - 0.01) - 1))]; C.cam.fov = 55; C.cam.updateProjectionMatrix(); C.cam.position.set(x + a, Math.max(b, y(x + a, z + c) + 12), z + c); C.cam.lookAt(x + d, e, z + f); } });
  },
  // Along the barrels.
  sight: async () => {
    const late = kitOf() === 'cruiser', run = late ? FX.late() : FX.start(); FX.sun = null; run.gun.sighting = true;
    W.tick(1 / 60, run.ship, [], C.cam, run, 700); await new Promise(r => setTimeout(r, 4000));
    return FX.film({ run, at: () => run.ship, times: [0.5], each: dt => (FX.step(run, dt), (run.gun.sighting = true)), look: () => { const { G, m } = { G: run.gun, m: W.ship.getObjectByName('gun_bow_barrels') }, q = m.getWorldPosition(C.cam.position.clone()), y = G.yaw, c = Math.cos(G.pitch), u = Math.sin(G.pitch), b = 0.7 * c + u; C.cam.position.set(q.x - Math.cos(y) * b, q.y + c - 0.7 * u, q.z - Math.sin(y) * b); C.cam.fov = 55; C.cam.updateProjectionMatrix(); C.cam.lookAt(C.cam.position.x + c * Math.cos(y), C.cam.position.y + u, C.cam.position.z + c * Math.sin(y)); } });
  },
  // Theirs, hit, then burning.
  raid: async () => {
    const run = FX.late(), m = run.sites[0]; let on = false; FX.sun = [m.L, 0, m.z]; await new Promise(r => setTimeout(r, 2500));
    return FX.film({ run, at: () => run.ship, times: [0.06, 0.2, 0.45, 0.9, 1.6, 3, 8, 20], each: (dt, t) => { FX.step(run, dt); if (!on && t > 0) on = true, m.dead = true, W.strike(m.L - 7, 8, m.z, 0.1, 2); }, look: t => { const a = 2.5 + t * 0.03; C.cam.fov = 55; C.cam.updateProjectionMatrix(); C.cam.position.set(m.L + 150 * Math.cos(a), 34, m.z + 150 * Math.sin(a)); C.cam.lookAt(m.L, 12, m.z); } });
  },
};
await p.evaluate(() => {
  FX.sam = (fit, times) => {
    const run = FX.late({ fit: [fit], threats: [{ on: 'start', from: 'blueship', kind: 'diver', delay: 0, count: 2, gap: 0.5 }] });
    run.ev.push({ on: 'start' }); FX.sun = null;
    for (let i = 0; i < 1200 && !run.cover.flights.length; i++) FX.step(run, 1 / 60), W.tick(1 / 60, run.ship, [], C.cam, run, 700);
    const c = run.cover.flights[0], side = 1;
    return FX.film({ run, at: () => run.ship, times, cols: 3, each: dt => FX.step(run, dt), look: () => { const a = c?.from.x || 0; W.from(a + 55, 24, 62 * side, C.cam.position); C.cam.fov = 55; C.cam.updateProjectionMatrix(); C.cam.lookAt(W.from(a, 26, 0)); } });
  };
});
if (TIMES) await p.evaluate(t => (FX.only = t), TIMES);
await p.evaluate(([b, h]) => ((FX.build = b), (FX.hatch = h), void (b.frame && W.makeMissile({ ...FX.BASIC, ...b }))), [JSON.parse(process.env.BUILD || '{}'), +process.env.HATCH || 1]);
await p.waitForFunction(() => !W.ship.getObjectByName('lids'), null, { timeout: 20000, polling: 200 }); // the launch cells come a moment after the ship
if (process.env.BUILD) await p.waitForTimeout(3000); // and so does a missile nobody has used yet
await p.evaluate(ship => (window.kitOf = () => ship), ship);
for (const n of which.split(',')) await save(n, SCENES[n]);
await close();
